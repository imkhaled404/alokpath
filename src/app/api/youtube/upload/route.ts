import { NextResponse } from "next/server";
import { getCurrentUser, getPlatformSettings } from "@/lib/auth";
import { queryOne } from "@/lib/db";
import {
  checkRateLimit,
  decryptSecret,
  getClientIp,
  logSecurityEvent,
  sanitizeText,
  verifyCsrfOrigin,
} from "@/lib/security";

/**
 * Direct Teacher Video Upload -> Site's Own YouTube Channel (Unlisted) via YouTube Data API v3!
 * Credentials (client_id, encrypted client_secret, encrypted refresh_token) are managed in /admin.
 */
export async function POST(request: Request) {
  if (!verifyCsrfOrigin(request)) {
    return NextResponse.json({ error: "অবৈধ অনুরোধ (CSRF ব্লক)।" }, { status: 403 });
  }

  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json(
      { error: "ভিডিও আপলোড করতে আগে শিক্ষক বা অ্যাডমিন অ্যাকাউন্টে লগইন করুন।" },
      { status: 401 }
    );
  }

  const ip = getClientIp(request);
  const rl = await checkRateLimit(`yt-upload:${user.id}:${ip}`, 6, 30, 15);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: "অতিরিক্ত আপলোড চেষ্টা হয়েছে। কিছুক্ষণ পর আবার চেষ্টা করুন।" },
      { status: 429 }
    );
  }

  try {
    const formData = await request.formData();
    const file = formData.get("video") as File | null;
    const lessonIdRaw = formData.get("lessonId");
    const lessonId = lessonIdRaw ? Number(lessonIdRaw) : null;
    const authorName = sanitizeText(formData.get("authorName") || user.name, 80);
    const authorRole = sanitizeText(formData.get("authorRole") || "সহকারী শিক্ষক", 50);
    const teacherInstitution = sanitizeText(formData.get("teacherInstitution"), 120) || null;
    const authorDistrict = sanitizeText(formData.get("authorDistrict") || "ঢাকা", 50);
    const seriesNameBn =
      sanitizeText(formData.get("seriesNameBn"), 150) || "শিক্ষকের লেকচার সিরিজ";
    const episodeNumber = Math.max(1, Math.min(500, Number(formData.get("episodeNumber") || 1)));
    const titleBn = sanitizeText(formData.get("titleBn"), 150);
    const durationLabel = sanitizeText(formData.get("durationLabel") || "১৫:০০", 15);
    const scriptSummaryBn = sanitizeText(formData.get("scriptSummaryBn"), 500);

    if (!file || file.size === 0) {
      return NextResponse.json(
        { error: "অনুগ্রহ করে আপনার রেকর্ড করা ভিডিও ফাইল (.mp4 / .webm) নির্বাচন করুন।" },
        { status: 400 }
      );
    }

    if (!file.type.startsWith("video/")) {
      return NextResponse.json(
        { error: "শুধুমাত্র ভিডিও ফাইল (MP4, WebM, MOV) আপলোড করা যাবে।" },
        { status: 400 }
      );
    }

    if (titleBn.length < 4 || scriptSummaryBn.length < 10) {
      return NextResponse.json(
        { error: "লেকচারের শিরোনাম ও সংক্ষিপ্ত বিবরণ সঠিকভাবে লিখুন।" },
        { status: 400 }
      );
    }

    // Fetch Site YouTube Channel OAuth config from Admin settings
    const settings = await getPlatformSettings();
    const clientId = settings.youtube_client_id || "";
    const clientSecret = decryptSecret(settings.youtube_client_secret_enc);
    const refreshToken = decryptSecret(settings.youtube_refresh_token_enc);
    const privacyStatus =
      settings.youtube_privacy_status === "private" ? "private" : "unlisted";

    if (!clientId || !clientSecret || !refreshToken) {
      return NextResponse.json(
        {
          error:
            "সাইটের নিজস্ব YouTube চ্যানেলের API ক্রেডেনশিয়াল (Client ID, Secret, Refresh Token) এখনো অ্যাডমিন প্যানেলে যুক্ত করা হয়নি। অ্যাডমিন প্যানেল → 'YouTube চ্যানেল' ট্যাবে গিয়ে কানেক্ট করুন, অথবা এখনই আপনার ইউটিউব Unlisted লিংক দিয়ে জমা দিন।",
          needsYoutubeConfig: true,
        },
        { status: 400 }
      );
    }

    // Step 1: Exchange Refresh Token for Google OAuth2 Access Token
    const tokenRes = await fetch("https://oauth2.googleapis.com/token", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        client_id: clientId,
        client_secret: clientSecret,
        refresh_token: refreshToken,
        grant_type: "refresh_token",
      }).toString(),
    });

    const tokenJson = await tokenRes.json();
    if (!tokenRes.ok || !tokenJson.access_token) {
      await logSecurityEvent({
        eventType: "YOUTUBE_AUTH_FAILED",
        severity: "warning",
        actorUserId: user.id,
        actorLabel: `${user.name} (${user.user_uid})`,
        request,
        detailsBn: "সাইটের YouTube চ্যানেল OAuth টোকেন রিফ্রেশ ব্যর্থ হয়েছে।",
      });
      return NextResponse.json(
        { error: "YouTube চ্যানেলের অনুমোদন (Refresh Token) মেয়াদোত্তীর্ণ বা ভুল। অ্যাডমিন প্যানেল থেকে আপডেট করুন।" },
        { status: 502 }
      );
    }

    const accessToken = tokenJson.access_token as string;
    const videoBytes = Buffer.from(await file.arrayBuffer());

    // Step 2: Initiate YouTube Data API v3 Resumable Upload (Unlisted + Embeddable)
    const metadata = {
      snippet: {
        title: `${seriesNameBn} — পর্ব ${episodeNumber}: ${titleBn}`.slice(0, 100),
        description: `${scriptSummaryBn}\n\nশিক্ষক: ${authorName} (${authorRole}${teacherInstitution ? `, ${teacherInstitution}` : ""})\nআলোকপাঠ অফিসিয়াল লেকচার সিরিজ (শুধুমাত্র নিবন্ধিত শিক্ষার্থীদের জন্য)।`,
        categoryId: "27", // Education
        defaultLanguage: "bn",
      },
      status: {
        privacyStatus, // 'unlisted' -> hidden from YouTube search & channel feed!
        embeddable: true,
        publicStatsViewable: false,
        selfDeclaredMadeForKids: false,
      },
    };

    const initRes = await fetch(
      "https://www.googleapis.com/upload/youtube/v3/videos?uploadType=resumable&part=snippet,status",
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${accessToken}`,
          "Content-Type": "application/json; charset=UTF-8",
          "X-Upload-Content-Length": String(videoBytes.byteLength),
          "X-Upload-Content-Type": file.type || "video/mp4",
        },
        body: JSON.stringify(metadata),
      }
    );

    const uploadUrl = initRes.headers.get("location");
    if (!initRes.ok || !uploadUrl) {
      const errText = await initRes.text();
      console.error("YouTube resumable init error:", errText);
      return NextResponse.json(
        { error: "YouTube চ্যানেলে আপলোড সেশন শুরু করা যায়নি। API কোটা ও পারমিশন যাচাই করুন।" },
        { status: 502 }
      );
    }

    // Step 3: Upload Video Binary to YouTube
    const putRes = await fetch(uploadUrl, {
      method: "PUT",
      headers: {
        Authorization: `Bearer ${accessToken}`,
        "Content-Type": file.type || "video/mp4",
        "Content-Length": String(videoBytes.byteLength),
      },
      body: videoBytes,
    });

    const ytVideo = await putRes.json();
    if (!putRes.ok || !ytVideo?.id) {
      console.error("YouTube binary upload error:", ytVideo);
      return NextResponse.json(
        { error: "YouTube-এ ভিডিও ফাইল আপলোড সম্পূর্ণ হয়নি।" },
        { status: 502 }
      );
    }

    const youtubeWatchUrl = `https://www.youtube.com/watch?v=${ytVideo.id}`;
    const initialStatus = user.role === "admin" ? "approved" : "pending";

    const inserted = await queryOne<{ id: number }>(
      `INSERT INTO community_videos
        (lesson_id, author_name, author_district, author_role, teacher_institution, series_name_bn, episode_number, video_source, title_bn, video_url, script_summary_bn, duration_label, tool_used, status)
       VALUES ($1, $2, $3, $4, $5, $6, $7, 'upload', $8, $9, $10, $11, 'সাইট YouTube চ্যানেল (Unlisted)', $12)
       RETURNING id`,
      [
        lessonId,
        authorName,
        authorDistrict,
        authorRole,
        teacherInstitution,
        seriesNameBn,
        episodeNumber,
        titleBn,
        youtubeWatchUrl,
        scriptSummaryBn,
        durationLabel,
        initialStatus,
      ]
    );

    await logSecurityEvent({
      eventType: "YOUTUBE_CHANNEL_UPLOADED",
      severity: "info",
      actorUserId: user.id,
      actorLabel: `${user.name} (${user.user_uid})`,
      request,
      detailsBn: `সরাসরি সাইটের YouTube চ্যানেলে (Unlisted) ভিডিও আপলোড সম্পন্ন: '${titleBn}' (YT ID: ${ytVideo.id})।`,
    });

    return NextResponse.json(
      {
        ok: true,
        id: inserted?.id,
        youtubeId: ytVideo.id,
        message:
          user.role === "admin"
            ? "দারুণ! ভিডিওটি আপনার সাইটের YouTube চ্যানেলে Unlisted হিসেবে আপলোড ও প্রকাশিত হয়েছে।"
            : "ভিডিওটি সাইটের YouTube চ্যানেলে Unlisted হিসেবে আপলোড হয়েছে! অ্যাডমিন অনুমোদন দিলেই শিক্ষার্থীরা দেখতে পারবে।",
      },
      { status: 201 }
    );
  } catch (err) {
    console.error("YouTube upload error:", err);
    return NextResponse.json(
      { error: "ভিডিও আপলোডে সমস্যা হয়েছে।" },
      { status: 500 }
    );
  }
}
