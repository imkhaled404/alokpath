import { NextResponse } from "next/server";
import { queryOne } from "@/lib/db";
import { createSession, getPlatformSettings, verifyPassword } from "@/lib/auth";
import {
  checkRateLimit,
  getClientIp,
  logSecurityEvent,
  resetRateLimit,
  sanitizeText,
  verifyCsrfOrigin,
} from "@/lib/security";

export async function POST(request: Request) {
  if (!verifyCsrfOrigin(request)) {
    return NextResponse.json({ error: "অবৈধ অনুরোধ (CSRF ব্লক)।" }, { status: 403 });
  }

  try {
    const body = await request.json();
    const identifier = sanitizeText(body.phone, 40).replace(/\s+/g, "");
    const password = String(body.password ?? "");

    if (!identifier || !password) {
      return NextResponse.json(
        { error: "মোবাইল নম্বর অথবা ইউজার আইডি (AP-2026-...) এবং পাসওয়ার্ড দিন।" },
        { status: 400 }
      );
    }

    const ip = getClientIp(request);
    const settings = await getPlatformSettings();
    const rateKey = `login:${ip}:${identifier.toLowerCase()}`;

    if (settings.owasp_rate_limit_enabled !== "false") {
      const rl = await checkRateLimit(rateKey, 6, 15, 15);
      if (!rl.allowed) {
        await logSecurityEvent({
          eventType: "LOGIN_RATE_LIMITED",
          severity: "warning",
          actorLabel: identifier,
          request,
          detailsBn: `একাধিক ব্যর্থ লগইন চেষ্টার কারণে ১৫ মিনিটের জন্য ব্লক করা হয়েছে (${identifier})।`,
        });
        return NextResponse.json(
          { error: "অতিরিক্ত ব্যর্থ চেষ্টার কারণে সাময়িকভাবে ব্লক করা হয়েছে। ১৫ মিনিট পর আবার চেষ্টা করুন।" },
          { status: 429 }
        );
      }
    }

    const user = await queryOne<{
      id: number;
      user_uid: string;
      name: string;
      phone: string;
      role: string;
      password_hash: string;
      plan: string;
    }>(
      `SELECT id, COALESCE(user_uid, 'AP-2026-' || LPAD((1000 + id)::text, 4, '0')) AS user_uid,
              name, phone, role, password_hash, plan
       FROM users
       WHERE phone = $1 OR UPPER(user_uid) = UPPER($1)`,
      [identifier]
    );

    if (!user || !verifyPassword(password, user.password_hash)) {
      await logSecurityEvent({
        eventType: "LOGIN_FAILED",
        severity: "warning",
        actorLabel: identifier,
        request,
        detailsBn: `ব্যর্থ লগইন চেষ্টা (${identifier})।`,
      });
      return NextResponse.json(
        { error: "মোবাইল নম্বর / ইউজার আইডি অথবা পাসওয়ার্ড সঠিক নয়।" },
        { status: 401 }
      );
    }

    await resetRateLimit(rateKey);
    await createSession(user.id);

    await logSecurityEvent({
      eventType: "LOGIN_SUCCESS",
      severity: "info",
      actorUserId: user.id,
      actorLabel: `${user.name} (${user.user_uid})`,
      request,
      detailsBn: `সফলভাবে লগইন করেছেন (${user.role})।`,
    });

    return NextResponse.json({
      ok: true,
      user: {
        id: user.id,
        user_uid: user.user_uid,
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
