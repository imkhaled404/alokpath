import { NextResponse } from "next/server";
import { query, queryOne } from "@/lib/db";
import { logSecurityEvent } from "@/lib/security";

export async function POST(request: Request) {
  return handleCallback(request);
}

export async function GET(request: Request) {
  return handleCallback(request);
}

async function handleCallback(request: Request) {
  const url = new URL(request.url);
  const status = url.searchParams.get("status");
  const invoice = url.searchParams.get("invoice") || "";

  if (status === "success" && invoice) {
    const payment = await queryOne<{
      id: number;
      user_id: number;
      plan_code: string;
      status: string;
    }>(`SELECT id, user_id, plan_code, status FROM payments WHERE invoice_no = $1`, [
      invoice,
    ]);

    if (payment && payment.status === "pending") {
      const plan = await queryOne<{ duration_days: number }>(
        `SELECT duration_days FROM subscription_plans WHERE code = $1`,
        [payment.plan_code]
      );
      const days = plan?.duration_days ?? 30;
      await query(`UPDATE payments SET status = 'verified' WHERE id = $1`, [payment.id]);
      await query(
        `UPDATE users
         SET plan = $1,
             subscription_expires_at = GREATEST(COALESCE(subscription_expires_at, NOW()), NOW()) + ($2 || ' days')::interval
         WHERE id = $3`,
        [payment.plan_code, days, payment.user_id]
      );
      await logSecurityEvent({
        eventType: "GATEWAY_CALLBACK_VERIFIED",
        severity: "info",
        actorUserId: payment.user_id,
        request,
        detailsBn: `গেটওয়ে কলব্যাকের মাধ্যমে ইনভয়েস ${invoice} সফলভাবে ভেরিফাই হয়েছে।`,
      });
    }
    return NextResponse.redirect(new URL(`/dashboard?billing=success&invoice=${encodeURIComponent(invoice)}`, url.origin));
  }

  return NextResponse.redirect(new URL(`/pricing?billing=${encodeURIComponent(status || "cancelled")}`, url.origin));
}
