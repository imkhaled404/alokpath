import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { query, queryOne } from "@/lib/db";
import {
  encryptSecret,
  logSecurityEvent,
  sanitizeText,
  verifyCsrfOrigin,
} from "@/lib/security";

function slugify(prefix: string): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
}

export async function POST(request: Request) {
  if (!verifyCsrfOrigin(request)) {
    return NextResponse.json({ error: "অবৈধ অনুরোধ (CSRF ব্লক)।" }, { status: 403 });
  }

  const user = await getCurrentUser();
  if (!user || user.role !== "admin") {
    return NextResponse.json(
      { error: "শুধুমাত্র অ্যাডমিন এই কাজটি করতে পারবেন।" },
      { status: 403 }
    );
  }

  const actorLabel = `${user.name} (${user.user_uid})`;

  try {
    const body = await request.json();
    const action = String(body.action ?? "");

    if (action === "moderate_video") {
      const videoId = Number(body.videoId);
      const status = body.status === "approved" ? "approved" : "rejected";
      const note = sanitizeText(body.note, 250) || null;
      await query(
        `UPDATE community_videos SET status = $1, reviewer_note = $2 WHERE id = $3`,
        [status, note, videoId]
      );
      await logSecurityEvent({
        eventType: "ADMIN_VIDEO_MODERATED",
        actorUserId: user.id,
        actorLabel,
        request,
        detailsBn: `ভিডিও #${videoId} স্ট্যাটাস '${status}' করা হয়েছে।`,
      });
      return NextResponse.json({ ok: true });
    }

    if (action === "delete_video") {
      const videoId = Number(body.videoId);
      await query(`DELETE FROM community_videos WHERE id = $1`, [videoId]);
      return NextResponse.json({ ok: true });
    }

    if (action === "verify_payment") {
      const paymentId = Number(body.paymentId);
      const status = body.status === "verified" ? "verified" : "rejected";
      const payment = await queryOne<{
        id: number;
        user_id: number;
        plan_code: string;
        invoice_no: string;
        status: string;
      }>(`SELECT id, user_id, plan_code, invoice_no, status FROM payments WHERE id = $1`, [paymentId]);

      if (!payment) {
        return NextResponse.json({ error: "পেমেন্ট পাওয়া যায়নি।" }, { status: 404 });
      }

      await query(`UPDATE payments SET status = $1 WHERE id = $2`, [status, paymentId]);

      if (status === "verified") {
        const plan = await queryOne<{ duration_days: number }>(
          `SELECT duration_days FROM subscription_plans WHERE code = $1`,
          [payment.plan_code]
        );
        const days = plan?.duration_days ?? 30;
        await query(
          `UPDATE users
           SET plan = $1,
               subscription_expires_at = GREATEST(COALESCE(subscription_expires_at, NOW()), NOW()) + ($2 || ' days')::interval
           WHERE id = $3`,
          [payment.plan_code, days, payment.user_id]
        );
      }

      await logSecurityEvent({
        eventType: "ADMIN_PAYMENT_VERIFIED",
        severity: status === "verified" ? "info" : "warning",
        actorUserId: user.id,
        actorLabel,
        request,
        detailsBn: `ইনভয়েস ${payment.invoice_no || paymentId} স্ট্যাটাস '${status}' করা হয়েছে।`,
      });
      return NextResponse.json({ ok: true });
    }

    if (action === "update_setting") {
      const key = sanitizeText(body.key, 50);
      const value = sanitizeText(body.value, 300);
      const allowed = new Set([
        "paywall_enabled",
        "require_login_to_read",
        "sandbox_instant_enabled",
        "owasp_rate_limit_enabled",
        "free_lessons_per_book",
        "bkash_merchant_number",
        "nagad_merchant_number",
        "announcement_bn",
      ]);
      if (!allowed.has(key)) {
        return NextResponse.json({ error: "অবৈধ সেটিং।" }, { status: 400 });
      }
      await query(
        `INSERT INTO platform_settings (key, value, updated_at)
         VALUES ($1, $2, NOW())
         ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value, updated_at = NOW()`,
        [key, value]
      );
      await logSecurityEvent({
        eventType: "ADMIN_SETTING_UPDATED",
        actorUserId: user.id,
        actorLabel,
        request,
        detailsBn: `প্ল্যাটফর্ম সেটিং '${key}' পরিবর্তন করে '${value}' করা হয়েছে।`,
      });
      return NextResponse.json({ ok: true });
    }

    if (action === "update_gateway") {
      const code = sanitizeText(body.code, 20).toLowerCase();
      if (!["bkash", "nagad", "sslcommerz", "rocket"].includes(code)) {
        return NextResponse.json({ error: "অবৈধ পেমেন্ট গেটওয়ে।" }, { status: 400 });
      }
      const enabled = Boolean(body.enabled);
      const mode = body.mode === "live" ? "live" : "sandbox";
      const merchantNumber = sanitizeText(body.merchantNumber, 40);
      const storeId = sanitizeText(body.storeId, 80);
      const appKey = sanitizeText(body.appKey, 120);
      const instructionsBn = sanitizeText(body.instructionsBn, 300);
      const rawSecret = String(body.apiSecret ?? "").trim();

      if (rawSecret) {
        const encrypted = encryptSecret(rawSecret);
        await query(
          `UPDATE payment_gateways
           SET enabled = $1, mode = $2, merchant_number = $3, store_id = $4, app_key = $5,
               secret_encrypted = $6, secret_configured = TRUE, instructions_bn = $7, updated_at = NOW()
           WHERE code = $8`,
          [enabled, mode, merchantNumber, storeId, appKey, encrypted, instructionsBn, code]
        );
      } else {
        await query(
          `UPDATE payment_gateways
           SET enabled = $1, mode = $2, merchant_number = $3, store_id = $4, app_key = $5,
               instructions_bn = $6, updated_at = NOW()
           WHERE code = $7`,
          [enabled, mode, merchantNumber, storeId, appKey, instructionsBn, code]
        );
      }

      await logSecurityEvent({
        eventType: "ADMIN_GATEWAY_UPDATED",
        severity: "warning",
        actorUserId: user.id,
        actorLabel,
        request,
        detailsBn: `পেমেন্ট গেটওয়ে '${code.toUpperCase()}' আপডেট (চালু: ${enabled ? "হ্যাঁ" : "না"}, মোড: ${mode}${rawSecret ? ", নতুন সিক্রেট AES-256 এনক্রিপ্টেড" : ""})।`,
      });
      return NextResponse.json({ ok: true });
    }

    if (action === "update_plan_price") {
      const code = sanitizeText(body.code, 30);
      const priceBdt = Math.max(0, Math.min(5000, Number(body.priceBdt)));
      if (!code || Number.isNaN(priceBdt)) {
        return NextResponse.json({ error: "সঠিক মূল্য দিন।" }, { status: 400 });
      }
      await query(`UPDATE subscription_plans SET price_bdt = $1 WHERE code = $2`, [
        priceBdt,
        code,
      ]);
      await logSecurityEvent({
        eventType: "ADMIN_PLAN_PRICE_UPDATED",
        actorUserId: user.id,
        actorLabel,
        request,
        detailsBn: `প্ল্যান '${code}'-এর মূল্য ৳${priceBdt} করা হয়েছে।`,
      });
      return NextResponse.json({ ok: true });
    }

    if (action === "toggle_lesson_free") {
      const lessonId = Number(body.lessonId);
      const isFree = Boolean(body.isFree);
      await query(`UPDATE lessons SET is_free = $1 WHERE id = $2`, [isFree, lessonId]);
      return NextResponse.json({ ok: true });
    }

    if (action === "delete_lesson") {
      const lessonId = Number(body.lessonId);
      await query(`DELETE FROM lessons WHERE id = $1`, [lessonId]);
      return NextResponse.json({ ok: true });
    }

    if (action === "create_book") {
      const gradeId = Number(body.gradeId);
      const titleBn = String(body.titleBn ?? "").trim();
      const subjectBn = String(body.subjectBn ?? "").trim();
      const stream = ["general", "technical", "english_version"].includes(body.stream)
        ? body.stream
        : "general";
      const coverBg = String(body.coverBg ?? "#0F6E56").trim();
      const descriptionBn = String(body.descriptionBn ?? "").trim();

      if (!gradeId || titleBn.length < 2 || subjectBn.length < 2) {
        return NextResponse.json({ error: "শ্রেণি, বইয়ের নাম ও বিষয় সঠিকভাবে দিন।" }, { status: 400 });
      }

      const slug = slugify("book");
      const created = await queryOne<{ id: number; slug: string }>(
        `INSERT INTO books (grade_id, slug, title_bn, subject_bn, stream, cover_bg, cover_accent, cover_pattern, description_bn, is_featured)
         VALUES ($1, $2, $3, $4, $5, $6, '#E6F4EF', 'leaf', $7, TRUE)
         RETURNING id, slug`,
        [
          gradeId,
          slug,
          titleBn,
          subjectBn,
          stream,
          coverBg,
          descriptionBn || `${titleBn} — অধ্যায়ভিত্তিক অ্যানিমেশন, ৩ডি মডেল ও কুইজ।`,
        ]
      );
      return NextResponse.json({ ok: true, book: created });
    }

    if (action === "create_lesson") {
      const bookId = Number(body.bookId);
      const chapterNumber = Math.max(1, Number(body.chapterNumber ?? 1));
      const chapterTitleBn = String(body.chapterTitleBn ?? "").trim();
      const titleBn = String(body.titleBn ?? "").trim();
      const summaryBn = String(body.summaryBn ?? "").trim();
      const modelType = String(body.modelType ?? "plant_cell");
      const sceneType = String(body.sceneType ?? "plant_cell");
      const isFree = body.isFree !== false;
      const mcqQuestion = String(body.mcqQuestion ?? "").trim() || `${titleBn} সম্পর্কে সঠিক তথ্য কোনটি?`;
      const mcqOpt1 = String(body.mcqOpt1 ?? "").trim() || "পাঠ্যবইয়ের মূল সংজ্ঞা অনুযায়ী সঠিক";
      const mcqOpt2 = String(body.mcqOpt2 ?? "").trim() || "অপ্রাসঙ্গিক বিকল্প";

      if (!bookId || titleBn.length < 3 || chapterTitleBn.length < 2) {
        return NextResponse.json({ error: "বই, অধ্যায় ও পাঠের শিরোনাম সঠিকভাবে দিন।" }, { status: 400 });
      }

      const ch = await queryOne<{ id: number }>(
        `INSERT INTO chapters (book_id, chapter_number, title_bn, summary_bn)
         VALUES ($1, $2, $3, $4)
         ON CONFLICT (book_id, chapter_number) DO UPDATE SET title_bn = EXCLUDED.title_bn
         RETURNING id`,
        [bookId, chapterNumber, chapterTitleBn, summaryBn || titleBn]
      );

      if (!ch) throw new Error("Chapter upsert failed");

      const countRow = await queryOne<{ cnt: number }>(
        `SELECT COUNT(*)::int AS cnt FROM lessons WHERE chapter_id = $1`,
        [ch.id]
      );
      const lessonNumber = (countRow?.cnt ?? 0) + 1;
      const slug = slugify("lesson");

      const content = {
        summary_bn: summaryBn || `${titleBn} — সহজ বাংলায় অ্যানিমেশন, ৩ডি মডেল ও কুইজসহ সম্পূর্ণ পাঠ।`,
        textbook_alignment_bn: `${chapterTitleBn} · অধ্যায় ${chapterNumber}`,
        key_points_bn: [
          `${titleBn}-এর মূল ধারণা পাঠ্যবইয়ের ভাষায় অনুশীলন করো।`,
          "অ্যানিমেশন ও ৩ডি মডেল দেখে বাস্তব উদাহরণের সাথে মিলিয়ে নাও।",
          "পরীক্ষায় ভালো নম্বরের জন্য সৃজনশীল প্রশ্ন খাতায় লিখে চর্চা করো।",
        ],
        video_scene: {
          title_bn: titleBn,
          total_duration_label: "৩:৩০",
          scene_type: sceneType,
          steps: [
            {
              title_bn: "১. মূল ধারণার সূচনা",
              duration_sec: 5,
              subtitle_bn: summaryBn || `${titleBn} কী এবং দৈনন্দিন জীবনে এর ভূমিকা কী — চলো দেখি।`,
              narration_bn: "সহজ বাংলায় ধাপে ধাপে পুরো অধ্যায়টি বুঝে নেওয়া যাক।",
              visual_focus: "intro",
              highlight_fact: `${titleBn} বোর্ড ও স্কুল পরীক্ষার জন্য অত্যন্ত গুরুত্বপূর্ণ।`,
            },
            {
              title_bn: "২. গভীর বিশ্লেষণ ও উদাহরণ",
              duration_sec: 5,
              subtitle_bn: "পাঠ্যবইয়ের চিত্র ও উদাহরণগুলো চোখের সামনে জীবন্ত হয়ে উঠছে।",
              narration_bn: "প্রতিটি ধাপ মনোযোগ দিয়ে দেখলে মুখস্থ ছাড়াই মনে থাকবে।",
              visual_focus: "detail",
              highlight_fact: "পরীক্ষায় চিত্রসহ ব্যাখ্যা করলে পূর্ণ নম্বর পাওয়া সহজ হয়।",
            },
          ],
        },
        model_3d: {
          title_bn: `${titleBn} — ৩ডি মডেল`,
          instruction_bn: "মাউস বা আঙুল দিয়ে ৩৬০° ঘুরিয়ে ভেতরটা দেখো।",
          model_type: modelType,
          hotspots: [
            { id: "part1", name_bn: "প্রধান গঠন অংশ", role_bn: `${titleBn}-এর মূল কেন্দ্র ও কার্যকরী অংশ।`, color: "#0F6E56" },
            { id: "part2", name_bn: "সহায়ক অংশ", role_bn: "পুরো প্রক্রিয়াটি সচল ও ভারসাম্যপূর্ণ রাখে।", color: "#C85A24" },
          ],
        },
        chart: {
          title_bn: `${titleBn} — তুলনামূলক চিত্র`,
          subtitle_bn: "মূল উপাদানগুলোর আপেক্ষিক গুরুত্ব (%)",
          chart_type: "bar",
          unit_bn: "%",
          points: [
            { label: "মূল ধারণা", value: 90, color: "#0F6E56", note_bn: "পাঠের কেন্দ্রীয় অংশ" },
            { label: "বাস্তব প্রয়োগ", value: 78, color: "#C85A24", note_bn: "দৈনন্দিন জীবনে ব্যবহার" },
            { label: "পরীক্ষায় গুরুত্ব", value: 95, color: "#1E466E", note_bn: "সৃজনশীল ও বহুনির্বাচনিতে নিয়মিত আসে" },
          ],
          takeaway_bn: "ধারণা পরিষ্কার করে উদাহরণসহ লিখলে এই অধ্যায় থেকে পূর্ণ নম্বর পাওয়া সম্ভব।",
        },
        activity: {
          title_bn: `খেলা: ${titleBn} যাচাই করো`,
          instruction_bn: "বাম দিকের ধারণার সাথে ডান দিকের সঠিক ব্যাখ্যা মেলাও।",
          kind: "match_pairs",
          pairs: [
            { left: titleBn, right: chapterTitleBn },
            { left: "মূল পাঠ্যবই", right: "এনসিটিবি অনুমোদিত ভাষা" },
            { left: "৩ডি মডেল", right: "চোখে দেখে স্পষ্ট ধারণা" },
          ],
        },
        quizzes: {
          mcq: [
            {
              id: "q1",
              question_bn: mcqQuestion,
              options: [mcqOpt1, mcqOpt2, "কোনোটিই নয়", "সবগুলো ভুল"],
              correct_index: 0,
              hint_bn: "পাঠের মূল সারাংশটি আবার পড়ে দেখো।",
              explanation_bn: `সঠিক উত্তর: ${mcqOpt1}।`,
            },
          ],
          short: [
            {
              id: "sq1",
              question_bn: `${titleBn} কাকে বলে? সংক্ষেপে ব্যাখ্যা করো।`,
              hint_bn: "পাঠের শুরুতে দেওয়া মূল সংজ্ঞাটি লেখো।",
              answer_bn: summaryBn || `${titleBn} পাঠ্যবইয়ের একটি গুরুত্বপূর্ণ ধারণা যা অ্যানিমেশন ও উদাহরণের মাধ্যমে ব্যাখ্যা করা হয়েছে।`,
            },
          ],
          creative: {
            stem_bn: `শ্রেণিকক্ষে শিক্ষক '${titleBn}' বিষয়টি ৩ডি মডেল ও হাতে-কলমে পরীক্ষার মাধ্যমে শিক্ষার্থীদের বুঝিয়ে দিলেন।`,
            parts: [
              { label: "ক", marks: 1, question_bn: `${titleBn} কী?`, hint_bn: "এক বাক্যে সংজ্ঞা।", answer_bn: summaryBn || titleBn },
              { label: "খ", marks: 2, question_bn: "এই বিষয়টি বোঝা কেন জরুরি?", hint_bn: "বাস্তব জীবনের গুরুত্ব।", answer_bn: "দৈনন্দিন বিজ্ঞান ও উচ্চতর শ্রেণির ভিত্তি মজবুত করতে এই ধারণা অত্যন্ত জরুরি।" },
              { label: "গ", marks: 3, question_bn: "উদ্দীপকের আলোকে মূল প্রক্রিয়াটি ব্যাখ্যা করো।", hint_bn: "ধাপে ধাপে বর্ণনা।", answer_bn: "পাঠ্যবইয়ের নিয়ম অনুসারে ধাপে ধাপে প্রক্রিয়া ও উদাহরণ লিখতে হবে।" },
              { label: "ঘ", marks: 4, question_bn: "আমাদের দৈনন্দিন জীবনে এর প্রয়োগ বিশ্লেষণ করো।", hint_bn: "দুটি বাস্তব উদাহরণ দাও।", answer_bn: "বাস্তব জীবনের সমস্যা সমাধানে ও বিজ্ঞানমনস্ক চিন্তা গড়ে তুলতে এই পাঠের প্রয়োগ অপরিসীম।" },
            ],
          },
        },
      };

      const created = await queryOne<{ id: number; slug: string }>(
        `INSERT INTO lessons (chapter_id, lesson_number, slug, title_bn, duration_minutes, is_free, content)
         VALUES ($1, $2, $3, $4, 8, $5, $6::jsonb)
         RETURNING id, slug`,
        [ch.id, lessonNumber, slug, titleBn, isFree, JSON.stringify(content)]
      );
      return NextResponse.json({ ok: true, lesson: created });
    }

    if (action === "update_user") {
      const targetUserId = Number(body.userId);
      const role = ["student", "teacher", "admin"].includes(body.role) ? body.role : "student";
      const plan = ["free", "monthly", "quarterly", "yearly"].includes(body.plan) ? body.plan : "free";

      if (!targetUserId) {
        return NextResponse.json({ error: "সঠিক ব্যবহারকারী নির্বাচন করুন।" }, { status: 400 });
      }

      if (plan === "free") {
        await query(
          `UPDATE users SET role = $1, plan = 'free', subscription_expires_at = NULL WHERE id = $2`,
          [role, targetUserId]
        );
      } else {
        const planRow = await queryOne<{ duration_days: number }>(
          `SELECT duration_days FROM subscription_plans WHERE code = $1`,
          [plan]
        );
        const days = planRow?.duration_days ?? 30;
        await query(
          `UPDATE users
           SET role = $1,
               plan = $2,
               subscription_expires_at = NOW() + ($3 || ' days')::interval
           WHERE id = $4`,
          [role, plan, days, targetUserId]
        );
      }
      return NextResponse.json({ ok: true });
    }

    if (action === "update_youtube_channel") {
      const channelName = sanitizeText(body.channelName || "আলোকপাঠ অফিসিয়াল চ্যানেল", 100);
      const clientId = sanitizeText(body.clientId, 200);
      const privacyStatus = body.privacyStatus === "private" ? "private" : "unlisted";
      const clientSecret = String(body.clientSecret ?? "").trim();
      const refreshToken = String(body.refreshToken ?? "").trim();

      const pairs: [string, string][] = [
        ["youtube_channel_name", channelName],
        ["youtube_client_id", clientId],
        ["youtube_privacy_status", privacyStatus],
      ];
      if (clientSecret) {
        pairs.push(["youtube_client_secret_enc", encryptSecret(clientSecret)]);
        pairs.push(["youtube_secret_configured", "true"]);
      }
      if (refreshToken) {
        pairs.push(["youtube_refresh_token_enc", encryptSecret(refreshToken)]);
        pairs.push(["youtube_token_configured", "true"]);
      }

      for (const [k, v] of pairs) {
        await query(
          `INSERT INTO platform_settings (key, value, updated_at)
           VALUES ($1, $2, NOW())
           ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value, updated_at = NOW()`,
          [k, v]
        );
      }

      await logSecurityEvent({
        eventType: "ADMIN_YOUTUBE_CHANNEL_UPDATED",
        severity: "warning",
        actorUserId: user.id,
        actorLabel,
        request,
        detailsBn: `সাইটের YouTube চ্যানেল সেটিংস ('${channelName}', প্রাইভেসি: ${privacyStatus}) আপডেট করা হয়েছে।`,
      });
      return NextResponse.json({ ok: true });
    }

    if (action === "create_teacher_lecture") {
      const lessonId = body.lessonId ? Number(body.lessonId) : null;
      const authorName = sanitizeText(body.authorName, 80);
      const authorRole = sanitizeText(body.authorRole || "সহকারী শিক্ষক", 50);
      const teacherInstitution = sanitizeText(body.teacherInstitution, 120) || null;
      const authorDistrict = sanitizeText(body.authorDistrict || "ঢাকা", 50);
      const seriesNameBn = sanitizeText(body.seriesNameBn, 150) || "শিক্ষকের লেকচার সিরিজ";
      const episodeNumber = Math.max(1, Math.min(500, Number(body.episodeNumber ?? 1)));
      const titleBn = sanitizeText(body.titleBn, 160);
      const videoUrl = sanitizeText(body.videoUrl, 300);
      const durationLabel = sanitizeText(body.durationLabel || "১৫:০০", 15);
      const scriptSummaryBn = sanitizeText(body.scriptSummaryBn, 500) || `${seriesNameBn} — পর্ব ${episodeNumber}`;

      if (!authorName || titleBn.length < 3 || !videoUrl.startsWith("https://")) {
        return NextResponse.json(
          { error: "শিক্ষকের নাম, শিরোনাম ও সঠিক HTTPS YouTube লিংক দিন।" },
          { status: 400 }
        );
      }

      await query(
        `INSERT INTO community_videos
          (lesson_id, author_name, author_district, author_role, teacher_institution, series_name_bn, episode_number, video_source, title_bn, video_url, script_summary_bn, duration_label, tool_used, status)
         VALUES ($1, $2, $3, $4, $5, $6, $7, 'youtube', $8, $9, $10, $11, 'YouTube লেকচার (অ্যাডমিন)', 'approved')`,
        [
          lessonId,
          authorName,
          authorDistrict,
          authorRole,
          teacherInstitution,
          seriesNameBn,
          episodeNumber,
          titleBn,
          videoUrl,
          scriptSummaryBn,
          durationLabel,
        ]
      );

      await logSecurityEvent({
        eventType: "ADMIN_LECTURE_PUBLISHED",
        actorUserId: user.id,
        actorLabel,
        request,
        detailsBn: `অ্যাডমিন সরাসরি শিক্ষকের লেকচার প্রকাশ করেছেন: '${titleBn}' (${seriesNameBn}, পর্ব ${episodeNumber})।`,
      });
      return NextResponse.json({ ok: true });
    }

    return NextResponse.json({ error: "অজানা অ্যাকশন।" }, { status: 400 });
  } catch (err) {
    console.error("Admin moderate error:", err);
    return NextResponse.json(
      { error: "অ্যাডমিন আপডেটে সমস্যা হয়েছে।" },
      { status: 500 }
    );
  }
}
