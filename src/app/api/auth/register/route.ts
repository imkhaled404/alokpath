import { NextResponse } from "next/server";
import { query, queryOne } from "@/lib/db";
import { createSession, hashPassword } from "@/lib/auth";
import {
  checkRateLimit,
  getClientIp,
  logSecurityEvent,
  sanitizeText,
  verifyCsrfOrigin,
} from "@/lib/security";

export async function POST(request: Request) {
  if (!verifyCsrfOrigin(request)) {
    return NextResponse.json({ error: "অবৈধ অনুরোধ (CSRF ব্লক)।" }, { status: 403 });
  }

  try {
    const ip = getClientIp(request);
    const rl = await checkRateLimit(`register:${ip}`, 10, 30, 15);
    if (!rl.allowed) {
      return NextResponse.json(
        { error: "অনেকগুলো অ্যাকাউন্ট তৈরির চেষ্টা হয়েছে। কিছুক্ষণ পর আবার চেষ্টা করুন।" },
        { status: 429 }
      );
    }

    const body = await request.json();
    const name = sanitizeText(body.name, 80);
    const phone = sanitizeText(body.phone, 20).replace(/\s+/g, "");
    const email = body.email ? sanitizeText(body.email, 100) : null;
    const password = String(body.password ?? "");
    const gradeSlug = sanitizeText(body.grade_slug || "class-9-10", 30);
    const guardianName = body.guardian_name ? sanitizeText(body.guardian_name, 80) : null;
    const institutionName = body.institution_name ? sanitizeText(body.institution_name, 100) : null;
    const role = ["student", "parent", "teacher"].includes(body.role)
      ? body.role
      : "student";

    if (name.length < 2) {
      return NextResponse.json({ error: "সঠিক পূর্ণ নাম লিখুন।" }, { status: 400 });
    }
    if (!/^01[3-9]\d{8}$/.test(phone)) {
      return NextResponse.json(
        { error: "সঠিক ১১ সংখ্যার বাংলাদেশি মোবাইল নম্বর দিন (যেমন: 017XXXXXXXX)।" },
        { status: 400 }
      );
    }
    if (password.length < 6 || password.length > 128) {
      return NextResponse.json(
        { error: "পাসওয়ার্ড কমপক্ষে ৬ অক্ষরের হতে হবে।" },
        { status: 400 }
      );
    }

    const existing = await queryOne(`SELECT id FROM users WHERE phone = $1`, [phone]);
    if (existing) {
      return NextResponse.json(
        { error: "এই মোবাইল নম্বর দিয়ে ইতিমধ্যেই ইউজার আইডি তৈরি করা আছে। অনুগ্রহ করে লগইন করুন।" },
        { status: 409 }
      );
    }

    const hash = hashPassword(password);
    const created = await queryOne<{ id: number; name: string; phone: string; role: string }>(
      `INSERT INTO users (name, phone, email, password_hash, role, grade_slug, guardian_name, institution_name, plan)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, 'free')
       RETURNING id, name, phone, role`,
      [name, phone, email, hash, role, gradeSlug, guardianName, institutionName]
    );

    if (!created) {
      throw new Error("Failed to insert user");
    }

    const userUid = `AP-2026-${String(1000 + created.id).padStart(4, "0")}`;
    await query(`UPDATE users SET user_uid = $1 WHERE id = $2`, [userUid, created.id]);

    await createSession(created.id);

    await logSecurityEvent({
      eventType: "USER_REGISTERED",
      severity: "info",
      actorUserId: created.id,
      actorLabel: `${created.name} (${userUid})`,
      request,
      detailsBn: `নতুন ${role === "parent" ? "অভিভাবক" : role === "teacher" ? "শিক্ষক" : "শিক্ষার্থী"} ইউজার আইডি (${userUid}) তৈরি হয়েছে।`,
    });

    return NextResponse.json(
      { ok: true, user: { ...created, user_uid: userUid } },
      { status: 201 }
    );
  } catch (err) {
    console.error("Register error:", err);
    return NextResponse.json(
      { error: "ইউজার আইডি তৈরি করতে সমস্যা হয়েছে।" },
      { status: 500 }
    );
  }
}
