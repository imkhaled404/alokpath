import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { query, queryOne } from "@/lib/db";

export async function POST(request: Request) {
  const user = await getCurrentUser();
  if (!user || user.role !== "admin") {
    return NextResponse.json({ error: "শুধুমাত্র অ্যাডমিন এই কাজটি করতে পারবেন।" }, { status: 403 });
  }

  try {
    const body = await request.json();
    const action = String(body.action ?? "");

    if (action === "moderate_video") {
      const videoId = Number(body.videoId);
      const status = body.status === "approved" ? "approved" : "rejected";
      const note = String(body.note ?? "").trim() || null;
      await query(
        `UPDATE community_videos SET status = $1, reviewer_note = $2 WHERE id = $3`,
        [status, note, videoId]
      );
      return NextResponse.json({ ok: true });
    }

    if (action === "verify_payment") {
      const paymentId = Number(body.paymentId);
      const status = body.status === "verified" ? "verified" : "rejected";
      const payment = await queryOne<{
        id: number;
        user_id: number;
        plan_code: string;
        status: string;
      }>(`SELECT id, user_id, plan_code, status FROM payments WHERE id = $1`, [paymentId]);

      if (!payment) {
        return NextResponse.json({ error: "পেমেন্ট পাওয়া যায়নি।" }, { status: 404 });
      }

      await query(`UPDATE payments SET status = $1 WHERE id = $2`, [status, paymentId]);

      if (status === "verified") {
        const plan = await queryOne<{ duration_days: number }>(
          `SELECT duration_days FROM subscription_plans WHERE code = $1`,
          [payment.plan_code]
        );
        const days = plan?.duration_days ?? 30;
        await query(
          `UPDATE users
           SET plan = $1,
               subscription_expires_at = GREATEST(COALESCE(subscription_expires_at, NOW()), NOW()) + ($2 || ' days')::interval
           WHERE id = $3`,
          [payment.plan_code, days, payment.user_id]
        );
      }
      return NextResponse.json({ ok: true });
    }

    if (action === "update_setting") {
      const key = String(body.key ?? "").trim();
      const value = String(body.value ?? "").trim();
      const allowed = new Set([
        "paywall_enabled",
        "free_lessons_per_book",
        "bkash_merchant_number",
        "nagad_merchant_number",
        "announcement_bn",
      ]);
      if (!allowed.has(key)) {
        return NextResponse.json({ error: "অবৈধ সেটিং।" }, { status: 400 });
      }
      await query(
        `INSERT INTO platform_settings (key, value, updated_at)
         VALUES ($1, $2, NOW())
         ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value, updated_at = NOW()`,
        [key, value]
      );
      return NextResponse.json({ ok: true });
    }

    if (action === "update_plan_price") {
      const code = String(body.code ?? "").trim();
      const priceBdt = Math.max(0, Math.min(5000, Number(body.priceBdt)));
      if (!code || Number.isNaN(priceBdt)) {
        return NextResponse.json({ error: "সঠিক মূল্য দিন।" }, { status: 400 });
      }
      await query(`UPDATE subscription_plans SET price_bdt = $1 WHERE code = $2`, [
        priceBdt,
        code,
      ]);
      return NextResponse.json({ ok: true });
    }

    return NextResponse.json({ error: "অজানা অ্যাকশন।" }, { status: 400 });
  } catch (err) {
    console.error("Admin moderate error:", err);
    return NextResponse.json({ error: "অ্যাডমিন আপডেটে সমস্যা হয়েছে।" }, { status: 500 });
  }
}
