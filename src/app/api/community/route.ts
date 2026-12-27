import { NextResponse } from "next/server";
import { query, queryOne } from "@/lib/db";
import { getCommunityVideos } from "@/lib/queries";

export async function GET() {
  const videos = await getCommunityVideos({ status: "approved" });
  return NextResponse.json({ videos });
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const lessonId = body.lessonId ? Number(body.lessonId) : null;
    const authorName = String(body.authorName ?? "").trim();
    const authorDistrict = String(body.authorDistrict ?? "ঢাকা").trim();
    const authorRole = String(body.authorRole ?? "শিক্ষার্থী").trim();
    const titleBn = String(body.titleBn ?? "").trim();
    const videoUrl = String(body.videoUrl ?? "").trim();
    const scriptSummaryBn = String(body.scriptSummaryBn ?? "").trim();
    const durationLabel = String(body.durationLabel ?? "৩:৩০").trim();
    const toolUsed = String(body.toolUsed ?? "Claude Code + Remotion").trim();

    if (authorName.length < 2 || titleBn.length < 4 || scriptSummaryBn.length < 10) {
      return NextResponse.json(
        { error: "আপনার নাম, ভিডিওর শিরোনাম এবং সংক্ষিপ্ত বিবরণ সঠিকভাবে পূরণ করুন।" },
        { status: 400 }
      );
    }

    const safeUrl =
      videoUrl.startsWith("http://") || videoUrl.startsWith("https://")
        ? videoUrl
        : "https://alokpath.bd/community-preview";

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
