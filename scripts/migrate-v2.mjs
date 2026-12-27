import fs from "fs";
import path from "path";
import { neon } from "@neondatabase/serverless";

if (!process.env.DATABASE_URL) {
  const envPath = path.join(process.cwd(), ".env.local");
  if (fs.existsSync(envPath)) {
    const content = fs.readFileSync(envPath, "utf-8");
    for (const line of content.split("\n")) {
      const m = line.match(/^DATABASE_URL=(.+)$/);
      if (m) process.env.DATABASE_URL = m[1].trim();
    }
  }
}

if (!process.env.DATABASE_URL) {
  console.error("DATABASE_URL missing");
  process.exit(1);
}

const sql = neon(process.env.DATABASE_URL);

async function migrate() {
  const statements = [
    // 1. Add unique student/parent User ID & guardian metadata to users
    `ALTER TABLE users ADD COLUMN IF NOT EXISTS user_uid TEXT UNIQUE`,
    `ALTER TABLE users ADD COLUMN IF NOT EXISTS guardian_name TEXT`,
    `ALTER TABLE users ADD COLUMN IF NOT EXISTS institution_name TEXT`,

    // Backfill existing users with clean human-readable User IDs
    `UPDATE users SET user_uid = 'AP-2026-' || LPAD((1000 + id)::text, 4, '0') WHERE user_uid IS NULL`,

    // 2. Expand payments table for full billing & invoice records
    `ALTER TABLE payments ADD COLUMN IF NOT EXISTS invoice_no TEXT UNIQUE`,
    `ALTER TABLE payments ADD COLUMN IF NOT EXISTS gateway_mode TEXT NOT NULL DEFAULT 'manual'`,
    `ALTER TABLE payments ADD COLUMN IF NOT EXISTS billing_period_start TIMESTAMPTZ`,
    `ALTER TABLE payments ADD COLUMN IF NOT EXISTS billing_period_end TIMESTAMPTZ`,
    `ALTER TABLE payments ADD COLUMN IF NOT EXISTS gateway_ref TEXT`,

    `UPDATE payments SET invoice_no = 'INV-2026-' || LPAD((1000 + id)::text, 4, '0') WHERE invoice_no IS NULL`,

    // 3. Payment Gateways configuration table (Admin controlled!)
    `CREATE TABLE IF NOT EXISTS payment_gateways (
      code TEXT PRIMARY KEY,
      display_name_bn TEXT NOT NULL,
      enabled BOOLEAN NOT NULL DEFAULT TRUE,
      mode TEXT NOT NULL DEFAULT 'sandbox',
      merchant_number TEXT,
      store_id TEXT,
      app_key TEXT,
      secret_configured BOOLEAN NOT NULL DEFAULT FALSE,
      secret_encrypted TEXT,
      webhook_secret TEXT,
      instructions_bn TEXT NOT NULL,
      sort_order INT NOT NULL DEFAULT 1,
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )`,

    // 4. OWASP A07 Rate Limiting & Brute-force protection table
    `CREATE TABLE IF NOT EXISTS rate_limits (
      key TEXT PRIMARY KEY,
      attempts INT NOT NULL DEFAULT 0,
      window_started_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      blocked_until TIMESTAMPTZ
    )`,

    // 5. OWASP A09 Security Audit Logs table
    `CREATE TABLE IF NOT EXISTS security_audit_logs (
      id SERIAL PRIMARY KEY,
      event_type TEXT NOT NULL,
      severity TEXT NOT NULL DEFAULT 'info',
      actor_user_id INT REFERENCES users(id) ON DELETE SET NULL,
      actor_label TEXT,
      ip_address TEXT,
      user_agent TEXT,
      details_bn TEXT NOT NULL,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )`,
    `CREATE INDEX IF NOT EXISTS idx_audit_created ON security_audit_logs(created_at DESC)`,
  ];

  for (const stmt of statements) {
    await sql.query(stmt);
  }

  // Seed default Admin-controllable Platform Settings (Login gate ON as requested, sandbox ON for easy testing)
  const defaultSettings = [
    ["require_login_to_read", "true"],
    ["sandbox_instant_enabled", "true"],
    ["owasp_rate_limit_enabled", "true"],
  ];
  for (const [k, v] of defaultSettings) {
    await sql.query(
      `INSERT INTO platform_settings (key, value) VALUES ($1, $2) ON CONFLICT (key) DO NOTHING`,
      [k, v]
    );
  }

  // Seed 4 Bangladeshi Payment Gateways controllable from /admin
  const gateways = [
    {
      code: "bkash",
      display_name_bn: "bKash (বিকাশ পেমেন্ট / টোকেনাইজড)",
      enabled: true,
      mode: "sandbox",
      merchant_number: "01700-123456",
      store_id: "ALOKPATH_BKASH_SANDBOX",
      instructions_bn: "বিকাশ অ্যাপ থেকে সেন্ড মানি / পেমেন্ট করে TrxID দিন, অথবা লাইভ API কী যুক্ত থাকলে সরাসরি বিকাশ চেকআউটে পেমেন্ট করুন।",
      sort_order: 1,
    },
    {
      code: "nagad",
      display_name_bn: "Nagad (নগদ)",
      enabled: true,
      mode: "sandbox",
      merchant_number: "01800-123456",
      store_id: "ALOKPATH_NAGAD",
      instructions_bn: "নগদ অ্যাপ থেকে পেমেন্ট করে Transaction ID (TrxID) সাবমিট করুন।",
      sort_order: 2,
    },
    {
      code: "sslcommerz",
      display_name_bn: "SSLCommerz (কার্ড / ব্যাংক / মোবাইল ব্যাংকিং)",
      enabled: true,
      mode: "sandbox",
      merchant_number: "",
      store_id: "alokp_sandbox",
      instructions_bn: "ভিসা, মাস্টারকার্ড, অ্যামেক্স, ডাচ-বাংলা ও সব মোবাইল ব্যাংকিংয়ে নিরাপদ গেটওয়ে পেমেন্ট।",
      sort_order: 3,
    },
    {
      code: "rocket",
      display_name_bn: "Rocket (ডাচ-বাংলা রকেট)",
      enabled: true,
      mode: "sandbox",
      merchant_number: "01700-123456-7",
      store_id: "ALOKPATH_ROCKET",
      instructions_bn: "রকেট অ্যাকাউন্ট থেকে পেমেন্ট করে TrxID জমা দিন।",
      sort_order: 4,
    },
  ];

  for (const gw of gateways) {
    await sql.query(
      `INSERT INTO payment_gateways (code, display_name_bn, enabled, mode, merchant_number, store_id, instructions_bn, sort_order)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
       ON CONFLICT (code) DO NOTHING`,
      [
        gw.code,
        gw.display_name_bn,
        gw.enabled,
        gw.mode,
        gw.merchant_number,
        gw.store_id,
        gw.instructions_bn,
        gw.sort_order,
      ]
    );
  }

  // Seed 1 sample verified invoice for demo student Maya so user immediately sees Billing & Printable Invoice in /dashboard!
  const existingPay = await sql.query(`SELECT COUNT(*)::int AS cnt FROM payments`);
  if (existingPay[0].cnt === 0) {
    const maya = await sql.query(`SELECT id, phone FROM users WHERE phone = '01711111111' LIMIT 1`);
    if (maya[0]) {
      await sql.query(
        `INSERT INTO payments (user_id, plan_code, amount_bdt, provider, sender_phone, trx_id, status, invoice_no, gateway_mode, billing_period_start, billing_period_end)
         VALUES ($1, 'monthly', 30, 'bkash', $2, 'BKA26ALOK01', 'verified', 'INV-2026-1001', 'sandbox', NOW(), NOW() + INTERVAL '30 days')`,
        [maya[0].id, maya[0].phone]
      );
      await sql.query(
        `UPDATE users SET plan = 'monthly', subscription_expires_at = NOW() + INTERVAL '30 days' WHERE id = $1`,
        [maya[0].id]
      );
    }
  }

  // Seed initial security audit log entry
  const existingLogs = await sql.query(`SELECT COUNT(*)::int AS cnt FROM security_audit_logs`);
  if (existingLogs[0].cnt === 0) {
    await sql.query(
      `INSERT INTO security_audit_logs (event_type, severity, actor_label, ip_address, details_bn)
       VALUES ('SYSTEM_SECURITY_INIT', 'info', 'System', '127.0.0.1', 'OWASP Top 10 নিরাপত্তা স্তর, রেট লিমিটিং, CSRF/SSRF সুরক্ষা এবং পেমেন্ট গেটওয়ে মডিউল সক্রিয় করা হয়েছে।')`
    );
  }

  console.log("✓ Migration v2 complete: User IDs, Invoices, Payment Gateways, Rate Limits & OWASP Audit Logs ready!");
}

migrate().catch((e) => {
  console.error("Migration error:", e);
  process.exit(1);
});
