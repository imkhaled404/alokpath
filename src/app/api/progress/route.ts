import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { query } from "@/lib/db";

export async function POST(request: Request) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json(
      { error: "অগ্রগতি সংরক্ষণ করতে অনুগ্রহ করে লগইন করুন।" },
      { status: 401 }
    );
  }
  try {
    const body = await request.json();
    const lessonId = Number(body.lessonId);
    const completed = Boolean(body.completed ?? true);
    const quizScore = Math.max(0, Math.min(100, Number(body.quizScore ?? 0)));

    if (!lessonId) {
      return NextResponse.json({ error: "পাঠ সঠিক নয়।" }, { status: 400 });
    }

    await query(
      `INSERT INTO user_progress (user_id, lesson_id, completed, quiz_score, updated_at)
       VALUES ($1, $2, $3, $4, NOW())
       ON CONFLICT (user_id, lesson_id)
       DO UPDATE SET completed = EXCLUDED.completed,
                     quiz_score = GREATEST(user_progress.quiz_score, EXCLUDED.quiz_score),
                     updated_at = NOW()`,
      [user.id, lessonId, completed, quizScore]
    );
    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("Progress error:", err);
    return NextResponse.json({ error: "সংরক্ষণে সমস্যা হয়েছে।" }, { status: 500 });
  }
}
