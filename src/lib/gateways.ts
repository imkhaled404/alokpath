import { query, queryOne } from "./db";
import { decryptSecret } from "./security";
import type { PaymentGateway } from "./types";

interface GatewayRow extends PaymentGateway {
  secret_encrypted: string | null;
}

export async function getPaymentGateways(onlyEnabled = false): Promise<PaymentGateway[]> {
  const where = onlyEnabled ? `WHERE enabled = TRUE` : "";
  return query<PaymentGateway>(
    `SELECT code, display_name_bn, enabled, mode, merchant_number, store_id, app_key,
            secret_configured, instructions_bn, sort_order, updated_at
     FROM payment_gateways
     ${where}
     ORDER BY sort_order ASC`
  );
}

export async function getGatewayWithSecret(code: string): Promise<(PaymentGateway & { secret: string | null }) | null> {
  const row = await queryOne<GatewayRow>(
    `SELECT code, display_name_bn, enabled, mode, merchant_number, store_id, app_key,
            secret_configured, secret_encrypted, instructions_bn, sort_order, updated_at
     FROM payment_gateways
     WHERE code = $1`,
    [code]
  );
  if (!row) return null;
  const secret = decryptSecret(row.secret_encrypted);
  const { secret_encrypted: _ignored, ...safe } = row;
  void _ignored;
  return { ...safe, secret };
}

/**
 * Initiates a live/sandbox SSLCommerz checkout session when Store ID + Store Password
 * are configured by Admin. Returns redirect URL if SSLCommerz responds with SUCCESS.
 */
export async function initiateSslCommerzSession(params: {
  storeId: string;
  storePassword: string;
  mode: "sandbox" | "live";
  invoiceNo: string;
  amountBdt: number;
  customerName: string;
  customerPhone: string;
  customerEmail: string;
  productName: string;
  originUrl: string;
}): Promise<{ ok: boolean; gatewayUrl?: string; error?: string }> {
  const endpoint =
    params.mode === "live"
      ? "https://securepay.sslcommerz.com/gwprocess/v4/api.php"
      : "https://sandbox.sslcommerz.com/gwprocess/v4/api.php";

  const form = new URLSearchParams({
    store_id: params.storeId,
    store_passwd: params.storePassword,
    total_amount: String(params.amountBdt),
    currency: "BDT",
    tran_id: params.invoiceNo,
    success_url: `${params.originUrl}/api/payments/callback?status=success&invoice=${encodeURIComponent(params.invoiceNo)}`,
    fail_url: `${params.originUrl}/api/payments/callback?status=fail&invoice=${encodeURIComponent(params.invoiceNo)}`,
    cancel_url: `${params.originUrl}/api/payments/callback?status=cancel&invoice=${encodeURIComponent(params.invoiceNo)}`,
    cus_name: params.customerName,
    cus_email: params.customerEmail || "student@alokpath.bd",
    cus_add1: "Dhaka, Bangladesh",
    cus_city: "Dhaka",
    cus_country: "Bangladesh",
    cus_phone: params.customerPhone,
    shipping_method: "NO",
    product_name: params.productName,
    product_category: "Education",
    product_profile: "non-physical-goods",
  });

  try {
    const res = await fetch(endpoint, {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: form.toString(),
    });
    const data = await res.json();
    if (data?.status === "SUCCESS" && data?.GatewayPageURL) {
      return { ok: true, gatewayUrl: data.GatewayPageURL };
    }
    return {
      ok: false,
      error: data?.failedreason || "SSLCommerz সেশন শুরু করা যায়নি। ক্রেডেনশিয়াল যাচাই করুন।",
    };
  } catch {
    return { ok: false, error: "SSLCommerz গেটওয়েতে সংযোগ করা যায়নি।" };
  }
}
