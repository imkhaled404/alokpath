import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { query, queryOne } from "@/lib/db";

export async function POST(request: Request) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json(
      { error: "সাবস্ক্রিপশন নিতে অনুগ্রহ করে আগে লগইন বা অ্যাকাউন্ট তৈরি করুন।" },
      { status: 401 }
    );
  }

  try {
    const body = await request.json();
    const planCode = String(body.planCode ?? "").trim();
    const provider = ["bkash", "nagad", "rocket"].includes(body.provider)
      ? body.provider
      : "bkash";
    const senderPhone = String(body.senderPhone ?? "").trim();
    const trxId = String(body.trxId ?? "").trim();
    const isDemoInstant = Boolean(body.demoInstant);

    const plan = await queryOne<{
      code: string;
      name_bn: string;
      price_bdt: number;
      duration_days: number;
    }>(
      `SELECT code, name_bn, price_bdt, duration_days FROM subscription_plans WHERE code = $1 AND is_active = TRUE`,
      [planCode]
    );

    if (!plan || plan.price_bdt <= 0) {
      return NextResponse.json({ error: "সঠিক প্ল্যান বাছাই করুন।" }, { status: 400 });
    }

    if (!isDemoInstant && (!/^01[3-9]\d{8}$/.test(senderPhone) || trxId.length < 4)) {
      return NextResponse.json(
        { error: "সঠিক মোবাইল নম্বর এবং পেমেন্ট TrxID দিন।" },
        { status: 400 }
      );
    }

    const finalPhone = senderPhone || user.phone;
    const finalTrx = isDemoInstant
      ? `DEMO-${provider.toUpperCase()}-${Date.now().toString().slice(-6)}`
      : trxId.toUpperCase();
    const status = isDemoInstant ? "verified" : "pending";

    await query(
      `INSERT INTO payments (user_id, plan_code, amount_bdt, provider, sender_phone, trx_id, status)
       VALUES ($1, $2, $3, $4, $5, $6, $7)`,
      [user.id, plan.code, plan.price_bdt, provider, finalPhone, finalTrx, status]
    );

    if (isDemoInstant) {
      await query(
        `UPDATE users
         SET plan = $1,
             subscription_expires_at = GREATEST(COALESCE(subscription_expires_at, NOW()), NOW()) + ($2 || ' days')::interval
         WHERE id = $3`,
        [plan.code, plan.duration_days, user.id]
      );
      return NextResponse.json({
        ok: true,
        status: "verified",
        message: `অভিনন্দন! ডেমো ${provider.toUpperCase()} পেমেন্ট সফল হয়েছে। আপনার '${plan.name_bn}' সক্রিয় করা হয়েছে।`,
      });
    }

    return NextResponse.json({
      ok: true,
      status: "pending",
      message:
        "আপনার পেমেন্ট তথ্য (TrxID) জমা হয়েছে! অ্যাডমিন যাচাই করার সাথে সাথে আপনার প্রিপেইড পাস চালু হয়ে যাবে।",
    });
  } catch (err) {
    console.error("Payment error:", err);
    return NextResponse.json(
      { error: "পেমেন্ট প্রক্রিয়ায় সমস্যা হয়েছে।" },
      { status: 500 }
    );
  }
}
