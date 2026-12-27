import { NextResponse } from "next/server";
import { getCurrentUser, getPlatformSettings } from "@/lib/auth";
import { query, queryOne } from "@/lib/db";
import { getGatewayWithSecret, initiateSslCommerzSession } from "@/lib/gateways";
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

  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json(
      { error: "পেমেন্ট ও বিল জেনারেট করতে আগে আপনার শিক্ষার্থী বা অভিভাবক ইউজার আইডি দিয়ে লগইন করুন।" },
      { status: 401 }
    );
  }

  try {
    const ip = getClientIp(request);
    const rl = await checkRateLimit(`payment:${user.id}:${ip}`, 15, 15, 15);
    if (!rl.allowed) {
      return NextResponse.json(
        { error: "অতিরিক্ত পেমেন্ট অনুরোধ হয়েছে। কিছুক্ষণ পর চেষ্টা করুন।" },
        { status: 429 }
      );
    }

    const body = await request.json();
    const planCode = sanitizeText(body.planCode, 30);
    const provider = sanitizeText(body.provider, 20).toLowerCase();
    const senderPhone = sanitizeText(body.senderPhone, 20).replace(/\s+/g, "");
    const trxId = sanitizeText(body.trxId, 40).toUpperCase();
    const isDemoInstant = Boolean(body.demoInstant);
    const useGatewayCheckout = Boolean(body.gatewayCheckout);

    // OWASP A04: Always fetch price from database, never trust client amount
    const [plan, gateway, settings] = await Promise.all([
      queryOne<{
        code: string;
        name_bn: string;
        price_bdt: number;
        duration_days: number;
      }>(
        `SELECT code, name_bn, price_bdt, duration_days FROM subscription_plans WHERE code = $1 AND is_active = TRUE`,
        [planCode]
      ),
      getGatewayWithSecret(provider),
      getPlatformSettings(),
    ]);

    if (!plan || plan.price_bdt <= 0) {
      return NextResponse.json({ error: "সঠিক প্ল্যান বাছাই করুন।" }, { status: 400 });
    }

    if (!gateway || !gateway.enabled) {
      return NextResponse.json(
        { error: "এই পেমেন্ট গেটওয়েটি বর্তমানে অ্যাডমিন কর্তৃক বন্ধ রাখা হয়েছে।" },
        { status: 400 }
      );
    }

    if (isDemoInstant && settings.sandbox_instant_enabled === "false") {
      return NextResponse.json(
        { error: "ডেমো স্যান্ডবক্স পেমেন্ট বর্তমানে অ্যাডমিন কর্তৃক বন্ধ করা আছে।" },
        { status: 403 }
      );
    }

    const invoiceNo = `INV-${new Date().getFullYear()}-${Date.now().toString().slice(-6)}`;
    const nowIso = new Date().toISOString();
    const endIso = new Date(Date.now() + plan.duration_days * 86400 * 1000).toISOString();

    // Real SSLCommerz Gateway Redirect Checkout when store_id & secret configured by Admin
    if (useGatewayCheckout && provider === "sslcommerz") {
      if (!gateway.store_id || !gateway.secret) {
        return NextResponse.json(
          {
            error:
              "SSLCommerz লাইভ/স্যান্ডবক্স Store Password অ্যাডমিন প্যানেলে এখনো সেট করা হয়নি। অ্যাডমিন → পেমেন্ট গেটওয়ে থেকে Store ID ও Password দিন, অথবা ডেমো চেকআউট টেস্ট করুন।",
          },
          { status: 400 }
        );
      }

      const originUrl = new URL(request.url).origin;
      const session = await initiateSslCommerzSession({
        storeId: gateway.store_id,
        storePassword: gateway.secret,
        mode: gateway.mode,
        invoiceNo,
        amountBdt: plan.price_bdt,
        customerName: user.name,
        customerPhone: user.phone,
        customerEmail: user.email || "student@alokpath.bd",
        productName: `Alokpath ${plan.name_bn}`,
        originUrl,
      });

      if (!session.ok || !session.gatewayUrl) {
        return NextResponse.json({ error: session.error }, { status: 502 });
      }

      await query(
        `INSERT INTO payments (user_id, plan_code, amount_bdt, provider, sender_phone, trx_id, status, invoice_no, gateway_mode, billing_period_start, billing_period_end)
         VALUES ($1, $2, $3, 'sslcommerz', $4, $5, 'pending', $6, $7, $8, $9)`,
        [user.id, plan.code, plan.price_bdt, user.phone, invoiceNo, invoiceNo, gateway.mode, nowIso, endIso]
      );

      return NextResponse.json({
        ok: true,
        redirectUrl: session.gatewayUrl,
        invoiceNo,
      });
    }

    if (!isDemoInstant && (!/^01[3-9]\d{8}$/.test(senderPhone) || trxId.length < 4)) {
      return NextResponse.json(
        { error: "সঠিক ১১ সংখ্যার মোবাইল নম্বর এবং পেমেন্ট TrxID দিন।" },
        { status: 400 }
      );
    }

    const finalPhone = senderPhone || user.phone;
    const finalTrx = isDemoInstant
      ? `DEMO-${provider.toUpperCase()}-${Date.now().toString().slice(-6)}`
      : trxId;
    const status = isDemoInstant ? "verified" : "pending";
    const gwMode = isDemoInstant ? "sandbox" : gateway.mode;

    await query(
      `INSERT INTO payments (user_id, plan_code, amount_bdt, provider, sender_phone, trx_id, status, invoice_no, gateway_mode, billing_period_start, billing_period_end)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)`,
      [
        user.id,
        plan.code,
        plan.price_bdt,
        provider,
        finalPhone,
        finalTrx,
        status,
        invoiceNo,
        gwMode,
        nowIso,
        endIso,
      ]
    );

    if (isDemoInstant) {
      await query(
        `UPDATE users
         SET plan = $1,
             subscription_expires_at = GREATEST(COALESCE(subscription_expires_at, NOW()), NOW()) + ($2 || ' days')::interval
         WHERE id = $3`,
        [plan.code, plan.duration_days, user.id]
      );
    }

    await logSecurityEvent({
      eventType: isDemoInstant ? "PAYMENT_SANDBOX_VERIFIED" : "PAYMENT_SUBMITTED",
      severity: "info",
      actorUserId: user.id,
      actorLabel: `${user.name} (${user.user_uid})`,
      request,
      detailsBn: `ইনভয়েস ${invoiceNo} · ${provider.toUpperCase()} · ৳${plan.price_bdt} (${status})।`,
    });

    return NextResponse.json({
      ok: true,
      status,
      invoiceNo,
      message: isDemoInstant
        ? `অভিনন্দন! ইনভয়েস ${invoiceNo} সফলভাবে সক্রিয় হয়েছে। ড্যাশবোর্ডে আপনার বিলের রসিদ দেখতে পারবেন।`
        : `আপনার বিল ইনভয়েস (${invoiceNo}) ও TrxID জমা হয়েছে! অ্যাডমিন যাচাই করলেই পাস চালু হয়ে যাবে।`,
    });
  } catch (err) {
    console.error("Payment error:", err);
    return NextResponse.json(
      { error: "পেমেন্ট প্রক্রিয়ায় সমস্যা হয়েছে।" },
      { status: 500 }
    );
  }
}
