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
  const videos = await getCommunityVideos({ status: "approved" });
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
    const authorRole = sanitizeText(body.authorRole || "শিক্ষার্থী", 40);
    const titleBn = sanitizeText(body.titleBn, 150);
    const rawVideoUrl = sanitizeText(body.videoUrl, 300);
    const scriptSummaryBn = sanitizeText(body.scriptSummaryBn, 500);
    const durationLabel = sanitizeText(body.durationLabel || "৩:৩০", 15);
    const toolUsed = sanitizeText(body.toolUsed || "Claude Code + Remotion", 60);

    if (authorName.length < 2 || titleBn.length < 4 || scriptSummaryBn.length < 10) {
      return NextResponse.json(
        { error: "আপনার নাম, ভিডিওর শিরোনাম এবং সংক্ষিপ্ত বিবরণ সঠিকভাবে পূরণ করুন।" },
        { status: 400 }
      );
    }

    // OWASP A10: Block unsafe/private/non-HTTPS URLs
    if (rawVideoUrl && !isSafeExternalUrl(rawVideoUrl)) {
      await logSecurityEvent({
        eventType: "SSRF_URL_BLOCKED",
        severity: "warning",
        actorLabel: authorName,
        request,
        detailsBn: `অনিরাপদ ভিডিও URL ব্লক করা হয়েছে: ${rawVideoUrl.slice(0, 80)}`,
      });
      return NextResponse.json(
        { error: "শুধুমাত্র নিরাপদ পাবলিক HTTPS ভিডিও লিংক (যেমন YouTube / Drive) গ্রহণযোগ্য।" },
        { status: 400 }
      );
    }

    const safeUrl = rawVideoUrl || "https://alokpath.vercel.app/videos";

    const inserted = await queryOne<{ id: number }>(
      `INSERT INTO community_videos
        (lesson_id, author_name, author_district, author_role, title_bn, video_url, script_summary_bn, duration_label, tool_used, status)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, 'pending')
       RETURNING id`,
      [
        lessonId,
        authorName,
        authorDistrict,
        authorRole,
        titleBn,
        safeUrl,
        scriptSummaryBn,
        durationLabel,
        toolUsed,
      ]
    );

    return NextResponse.json(
      {
        ok: true,
        id: inserted?.id,
        message: "ধন্যবাদ! আপনার ভিডিওটি জমা হয়েছে। শিক্ষক রিভিউ করে অনুমোদন দিলেই সবাই দেখতে পারবে।",
      },
      { status: 201 }
    );
  } catch (err) {
    console.error("Community submit error:", err);
    return NextResponse.json(
      { error: "ভিডিও জমা দিতে সমস্যা হয়েছে।" },
      { status: 500 }
    );
  }
}
