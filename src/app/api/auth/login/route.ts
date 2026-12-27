import { NextResponse } from "next/server";
import { queryOne } from "@/lib/db";
import { createSession, verifyPassword } from "@/lib/auth";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const phone = String(body.phone ?? "").trim().replace(/\s+/g, "");
    const password = String(body.password ?? "");

    if (!phone || !password) {
      return NextResponse.json(
        { error: "ফোন নম্বর এবং পাসওয়ার্ড দিন।" },
        { status: 400 }
      );
    }

    const user = await queryOne<{
      id: number;
      name: string;
      phone: string;
      role: string;
      password_hash: string;
      plan: string;
    }>(
      `SELECT id, name, phone, role, password_hash, plan FROM users WHERE phone = $1`,
      [phone]
    );

    if (!user || !verifyPassword(password, user.password_hash)) {
      return NextResponse.json(
        { error: "ফোন নম্বর অথবা পাসওয়ার্ড সঠিক নয়।" },
        { status: 401 }
      );
    }

    await createSession(user.id);

    return NextResponse.json({
      ok: true,
      user: {
        id: user.id,
        name: user.name,
        phone: user.phone,
        role: user.role,
        plan: user.plan,
      },
    });
  } catch (err) {
    console.error("Login error:", err);
    return NextResponse.json(
      { error: "লগইন করতে সমস্যা হয়েছে।" },
      { status: 500 }
    );
  }
}
