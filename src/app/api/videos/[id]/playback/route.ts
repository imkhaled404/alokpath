import { NextResponse } from "next/server";
import { getCurrentUser, getPlatformSettings, hasActivePaidPlan } from "@/lib/auth";
import { query, queryOne } from "@/lib/db";
import { getYouTubeEmbedUrl, isDirectVideoUrl } from "@/lib/video";

/**
 * Auth-gated protected video playback endpoint.
 * Raw YouTube video IDs / URLs are NEVER exposed to unauthenticated guests.
 */
export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json(
      {
        error: "এই লেকচার ভিডিওটি শুধুমাত্র আলোকপাঠের নিবন্ধিত শিক্ষার্থী ও অভিভাবকদের জন্য। দেখতে লগইন করুন।",
        requiresAuth: true,
      },
      { status: 401 }
    );
  }

  const { id } = await context.params;
  const videoId = Number(id);
  if (!videoId || Number.isNaN(videoId)) {
    return NextResponse.json({ error: "অবৈধ ভিডিও আইডি।" }, { status: 400 });
  }

  const video = await queryOne<{
    id: number;
    lesson_id: number | null;
    video_url: string;
    video_source: string;
    status: string;
    is_free: boolean | null;
  }>(
    `SELECT cv.id, cv.lesson_id, cv.video_url, cv.video_source, cv.status, l.is_free
     FROM community_videos cv
     LEFT JOIN lessons l ON l.id = cv.lesson_id
     WHERE cv.id = $1`,
    [videoId]
  );

  if (!video || (video.status !== "approved" && user.role !== "admin")) {
    return NextResponse.json({ error: "ভিডিওটি পাওয়া যায়নি।" }, { status: 404 });
  }

  const settings = await getPlatformSettings();
  const paywallEnabled = settings.paywall_enabled === "true";
  const lessonIsFree = video.is_free ?? true;

  if (paywallEnabled && !lessonIsFree && !hasActivePaidPlan(user)) {
    return NextResponse.json(
      {
        error: "এই প্রিমিয়াম লেকচারটি দেখতে প্রিপেইড পাস (৳৩০/মাস থেকে) সক্রিয় করুন।",
        requiresPlan: true,
      },
      { status: 402 }
    );
  }

  // Increment view counter cleanly
  await query(`UPDATE community_videos SET views_count = views_count + 1 WHERE id = $1`, [
    video.id,
  ]);

  const ytEmbed = getYouTubeEmbedUrl(video.video_url);
  if (ytEmbed) {
    return NextResponse.json({
      ok: true,
      kind: "youtube",
      embedUrl: ytEmbed,
      watermark: `${user.user_uid} · ${user.phone}`,
    });
  }

  if (isDirectVideoUrl(video.video_url)) {
    return NextResponse.json({
      ok: true,
      kind: "direct",
      mediaUrl: video.video_url,
      watermark: `${user.user_uid} · ${user.phone}`,
    });
  }

  return NextResponse.json({
    ok: true,
    kind: "external",
    mediaUrl: video.video_url,
    watermark: `${user.user_uid} · ${user.phone}`,
  });
}
