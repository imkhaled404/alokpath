import { NextResponse } from "next/server";
import { queryOne } from "@/lib/db";
import { getCommunityVideos } from "@/lib/queries";
import {
  checkRateLimit,
  getClientIp,
  isSafeExternalUrl,
  logSecurityEvent,
  sanitizeText,
  verifyCsrfOrigin,
} from "@/lib/security";

export async function GET() {
  const videos = await getCommunityVideos({ status: "approved", maskUrl: true });
  return NextResponse.json({ videos });
}

export async function POST(request: Request) {
  if (!verifyCsrfOrigin(request)) {
    return NextResponse.json({ error: "অবৈধ অনুরোধ (CSRF ব্লক)।" }, { status: 403 });
  }

  try {
    const ip = getClientIp(request);
    const rl = await checkRateLimit(`community:${ip}`, 10, 30, 15);
    if (!rl.allowed) {
      return NextResponse.json(
        { error: "অতিরিক্ত সাবমিশন হয়েছে। কিছুক্ষণ পর আবার চেষ্টা করুন।" },
        { status: 429 }
      );
    }

    const body = await request.json();
    const lessonId = body.lessonId ? Number(body.lessonId) : null;
    const authorName = sanitizeText(body.authorName, 80);
    const authorDistrict = sanitizeText(body.authorDistrict || "ঢাকা", 50);
    const authorRole = sanitizeText(body.authorRole || "সহকারী শিক্ষক", 50);
    const teacherInstitution = sanitizeText(body.teacherInstitution, 120) || null;
    const seriesNameBn = sanitizeText(body.seriesNameBn, 150) || "শিক্ষকের অধ্যায়ভিত্তিক লেকচার সিরিজ";
    const episodeNumber = Math.max(1, Math.min(500, Number(body.episodeNumber ?? 1)));
    const videoSource = body.videoSource === "upload" ? "upload" : "youtube";
    const titleBn = sanitizeText(body.titleBn, 160);
    const rawVideoUrl = String(body.videoUrl ?? "").trim();
    const scriptSummaryBn = sanitizeText(body.scriptSummaryBn, 500);
    const durationLabel = sanitizeText(body.durationLabel || "১২:০০", 15);
    const sourceLabel = videoSource === "upload" ? "সরাসরি আপলোড" : "YouTube লেকচার";

    if (authorName.length < 2 || titleBn.length < 4 || scriptSummaryBn.length < 10) {
      return NextResponse.json(
        { error: "শিক্ষকের নাম, লেকচারের শিরোনাম এবং সংক্ষিপ্ত বিবরণ সঠিকভাবে পূরণ করুন।" },
        { status: 400 }
      );
    }

    if (!rawVideoUrl) {
      return NextResponse.json(
        { error: "অনুগ্রহ করে আপনার ইউটিউব ভিডিও লিংক অথবা রেকর্ড করা ভিডিও ফাইল দিন।" },
        { status: 400 }
      );
    }

    // Allow either safe public HTTPS URL (OWASP A10) or small base64 MP4/WebM data URI upload (< 5.5MB)
    const isDataVideo = rawVideoUrl.startsWith("data:video/") && rawVideoUrl.length < 5_800_000;
    if (!isDataVideo && !isSafeExternalUrl(rawVideoUrl)) {
      await logSecurityEvent({
        eventType: "SSRF_URL_BLOCKED",
        severity: "warning",
        actorLabel: authorName,
        request,
        detailsBn: `অনিরাপদ ভিডিও URL ব্লক করা হয়েছে: ${rawVideoUrl.slice(0, 80)}`,
      });
      return NextResponse.json(
        { error: "শুধুমাত্র নিরাপদ YouTube / Google Drive / পাবলিক HTTPS ভিডিও লিংক অথবা ৪ MB-এর কম MP4/WebM ফাইল গ্রহণযোগ্য।" },
        { status: 400 }
      );
    }

    const inserted = await queryOne<{ id: number }>(
      `INSERT INTO community_videos
        (lesson_id, author_name, author_district, author_role, teacher_institution, series_name_bn, episode_number, video_source, title_bn, video_url, script_summary_bn, duration_label, tool_used, status)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, 'pending')
       RETURNING id`,
      [
        lessonId,
        authorName,
        authorDistrict,
        authorRole,
        teacherInstitution,
        seriesNameBn,
        episodeNumber,
        videoSource,
        titleBn,
        rawVideoUrl,
        scriptSummaryBn,
        durationLabel,
        sourceLabel,
      ]
    );

    await logSecurityEvent({
      eventType: "TEACHER_LECTURE_SUBMITTED",
      severity: "info",
      actorLabel: authorName,
      request,
      detailsBn: `নতুন শিক্ষক লেকচার জমা হয়েছে: '${titleBn}' (${seriesNameBn}, পর্ব ${episodeNumber}, ${sourceLabel})।`,
    });

    return NextResponse.json(
      {
        ok: true,
        id: inserted?.id,
        message: "ধন্যবাদ স্যার/ম্যাডাম! আপনার লেকচার ভিডিওটি জমা হয়েছে। অ্যাডমিন অনুমোদন দিলেই লেকচার সিরিজে প্রকাশিত হবে।",
      },
      { status: 201 }
    );
  } catch (err) {
    console.error("Teacher lecture submit error:", err);
    return NextResponse.json(
      { error: "লেকচার ভিডিও জমা দিতে সমস্যা হয়েছে।" },
      { status: 500 }
    );
  }
}
