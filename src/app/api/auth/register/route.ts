import { NextResponse } from "next/server";
import { queryOne } from "@/lib/db";
import { createSession, hashPassword } from "@/lib/auth";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const name = String(body.name ?? "").trim();
    const phone = String(body.phone ?? "").trim().replace(/\s+/g, "");
    const email = body.email ? String(body.email).trim() : null;
    const password = String(body.password ?? "");
    const gradeSlug = String(body.grade_slug ?? "class-9-10");
    const role = body.role === "teacher" ? "teacher" : "student";

    if (name.length < 2) {
      return NextResponse.json({ error: "সঠিক নাম লিখুন।" }, { status: 400 });
    }
    if (!/^01[3-9]\d{8}$/.test(phone)) {
      return NextResponse.json(
        { error: "সঠিক ১১ সংখ্যার বাংলাদেশি মোবাইল নম্বর দিন (যেমন: 017XXXXXXXX)।" },
        { status: 400 }
      );
    }
    if (password.length < 6) {
      return NextResponse.json(
        { error: "পাসওয়ার্ড কমপক্ষে ৬ অক্ষরের হতে হবে।" },
        { status: 400 }
      );
    }

    const existing = await queryOne(`SELECT id FROM users WHERE phone = $1`, [phone]);
    if (existing) {
      return NextResponse.json(
        { error: "এই মোবাইল নম্বর দিয়ে ইতিমধ্যেই অ্যাকাউন্ট খোলা আছে।" },
        { status: 409 }
      );
    }

    const hash = hashPassword(password);
    const created = await queryOne<{ id: number; name: string; phone: string; role: string }>(
      `INSERT INTO users (name, phone, email, password_hash, role, grade_slug, plan)
       VALUES ($1, $2, $3, $4, $5, $6, 'free')
       RETURNING id, name, phone, role`,
      [name, phone, email, hash, role, gradeSlug]
    );

    if (!created) {
      throw new Error("Failed to insert user");
    }

    await createSession(created.id);
    return NextResponse.json({ ok: true, user: created }, { status: 201 });
  } catch (err) {
    console.error("Register error:", err);
    return NextResponse.json(
      { error: "অ্যাকাউন্ট তৈরি করতে সমস্যা হয়েছে।" },
      { status: 500 }
    );
  }
}
