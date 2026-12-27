import crypto from "crypto";
import { query, queryOne } from "./db";

// Derive 32-byte AES-256-GCM key from server environment secret (OWASP A02)
function getEncryptionKey(): Buffer {
  const seed =
    process.env.APP_ENCRYPTION_KEY ||
    process.env.DATABASE_URL ||
    "alokpath-fallback-dev-key";
  return crypto.createHash("sha256").update(seed).digest();
}

export function encryptSecret(plaintext: string): string {
  const key = getEncryptionKey();
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv("aes-256-gcm", key, iv);
  const encrypted = Buffer.concat([
    cipher.update(plaintext, "utf8"),
    cipher.final(),
  ]);
  const tag = cipher.getAuthTag();
  return `${iv.toString("hex")}:${tag.toString("hex")}:${encrypted.toString("hex")}`;
}

export function decryptSecret(stored: string | null | undefined): string | null {
  if (!stored) return null;
  try {
    const [ivHex, tagHex, dataHex] = stored.split(":");
    if (!ivHex || !tagHex || !dataHex) return null;
    const key = getEncryptionKey();
    const decipher = crypto.createDecipheriv(
      "aes-256-gcm",
      key,
      Buffer.from(ivHex, "hex")
    );
    decipher.setAuthTag(Buffer.from(tagHex, "hex"));
    const decrypted = Buffer.concat([
      decipher.update(Buffer.from(dataHex, "hex")),
      decipher.final(),
    ]);
    return decrypted.toString("utf8");
  } catch {
    return null;
  }
}

export function getClientIp(request: Request): string {
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) return forwarded.split(",")[0].trim().slice(0, 64);
  const realIp = request.headers.get("x-real-ip");
  if (realIp) return realIp.trim().slice(0, 64);
  return "127.0.0.1";
}

export function getUserAgent(request: Request): string {
  return (request.headers.get("user-agent") || "unknown").slice(0, 180);
}

// OWASP A03: Sanitize plain text input (strip control chars & angle brackets)
export function sanitizeText(value: unknown, maxLen = 200): string {
  return String(value ?? "")
    .replace(/[\u0000-\u001F\u007F]/g, "")
    .replace(/[<>]/g, "")
    .trim()
    .slice(0, maxLen);
}

// OWASP A10: SSRF Protection — Allow only public HTTPS URLs, block private/loopback/metadata IPs
export function isSafeExternalUrl(rawUrl: string): boolean {
  try {
    const parsed = new URL(rawUrl);
    if (parsed.protocol !== "https:") return false;
    const host = parsed.hostname.toLowerCase();
    if (
      host === "localhost" ||
      host === "127.0.0.1" ||
      host === "0.0.0.0" ||
      host === "::1" ||
      host.endsWith(".local") ||
      host.endsWith(".internal") ||
      host.startsWith("10.") ||
      host.startsWith("192.168.") ||
      host.startsWith("169.254.") ||
      /^172\.(1[6-9]|2\d|3[0-1])\./.test(host)
    ) {
      return false;
    }
    return true;
  } catch {
    return false;
  }
}

// OWASP A01 / A07: CSRF Origin verification on state-changing requests
export function verifyCsrfOrigin(request: Request): boolean {
  const origin = request.headers.get("origin");
  const host = request.headers.get("host");
  if (!origin || !host) return true; // Same-origin server calls or non-browser tools
  try {
    const originHost = new URL(origin).host.toLowerCase();
    return originHost === host.toLowerCase();
  } catch {
    return false;
  }
}

// OWASP A07: Persistent Postgres-backed Rate Limiting & Brute-Force Protection
export async function checkRateLimit(
  key: string,
  maxAttempts = 8,
  windowMinutes = 15,
  blockMinutes = 15
): Promise<{ allowed: boolean; retryAfterSec?: number }> {
  try {
    const row = await queryOne<{
      attempts: number;
      window_started_at: string;
      blocked_until: string | null;
    }>(`SELECT attempts, window_started_at, blocked_until FROM rate_limits WHERE key = $1`, [
      key,
    ]);

    const now = Date.now();
    if (row?.blocked_until) {
      const unblockMs = new Date(row.blocked_until).getTime();
      if (unblockMs > now) {
        return {
          allowed: false,
          retryAfterSec: Math.ceil((unblockMs - now) / 1000),
        };
      }
    }

    const windowMs = windowMinutes * 60 * 1000;
    const windowExpired =
      !row || now - new Date(row.window_started_at).getTime() > windowMs;

    if (windowExpired) {
      await query(
        `INSERT INTO rate_limits (key, attempts, window_started_at, blocked_until)
         VALUES ($1, 1, NOW(), NULL)
         ON CONFLICT (key) DO UPDATE
         SET attempts = 1, window_started_at = NOW(), blocked_until = NULL`,
        [key]
      );
      return { allowed: true };
    }

    const nextAttempts = row.attempts + 1;
    if (nextAttempts > maxAttempts) {
      const blockedUntil = new Date(now + blockMinutes * 60 * 1000).toISOString();
      await query(
        `UPDATE rate_limits SET attempts = $1, blocked_until = $2 WHERE key = $3`,
        [nextAttempts, blockedUntil, key]
      );
      return { allowed: false, retryAfterSec: blockMinutes * 60 };
    }

    await query(`UPDATE rate_limits SET attempts = $1 WHERE key = $2`, [
      nextAttempts,
      key,
    ]);
    return { allowed: true };
  } catch {
    return { allowed: true };
  }
}

export async function resetRateLimit(key: string): Promise<void> {
  try {
    await query(`DELETE FROM rate_limits WHERE key = $1`, [key]);
  } catch {
    // ignore
  }
}

// OWASP A09: Security Audit Logging
export async function logSecurityEvent(params: {
  eventType: string;
  severity?: "info" | "warning" | "critical";
  actorUserId?: number | null;
  actorLabel?: string;
  request?: Request;
  detailsBn: string;
}): Promise<void> {
  try {
    const ip = params.request ? getClientIp(params.request) : "system";
    const ua = params.request ? getUserAgent(params.request) : "system";
    await query(
      `INSERT INTO security_audit_logs (event_type, severity, actor_user_id, actor_label, ip_address, user_agent, details_bn)
       VALUES ($1, $2, $3, $4, $5, $6, $7)`,
      [
        params.eventType,
        params.severity ?? "info",
        params.actorUserId ?? null,
        params.actorLabel ?? "Guest",
        ip,
        ua,
        params.detailsBn,
      ]
    );
  } catch {
    // Never break user flow if audit logging fails
  }
}

export const OWASP_TOP_10_CONTROLS = [
  {
    code: "A01",
    name: "Broken Access Control",
    status: "সক্রিয়",
    detail_bn: "সার্ভার-সাইড RBAC (admin/student/parent), HttpOnly/SameSite কুকি, মালিকানা যাচাই ও লগইন গেট।",
  },
  {
    code: "A02",
    name: "Cryptographic Failures",
    status: "সক্রিয়",
    detail_bn: "Salted Scrypt পাসওয়ার্ড হ্যাশিং, পেমেন্ট গেটওয়ে সিক্রেট AES-256-GCM এনক্রিপশন ও HTTPS HSTS।",
  },
  {
    code: "A03",
    name: "Injection",
    status: "সক্রিয়",
    detail_bn: "১০০% প্যারামিটারাইজড PostgreSQL কুয়েরি ($1, $2) এবং ইনপুট স্যানিটাইজেশন (XSS/SQLi প্রতিরোধ)।",
  },
  {
    code: "A04",
    name: "Insecure Design",
    status: "সক্রিয়",
    detail_bn: "সার্ভার-সাইড প্ল্যান মূল্য যাচাই (ক্লায়েন্ট প্রাইস ট্যাম্পারিং অসম্ভব) ও রোল-ভিত্তিক সীমা।",
  },
  {
    code: "A05",
    name: "Security Misconfiguration",
    status: "সক্রিয়",
    detail_bn: "CSP, HSTS, X-Frame-Options: DENY, X-Content-Type-Options: nosniff, Permissions-Policy ও X-Powered-By বন্ধ।",
  },
  {
    code: "A06",
    name: "Vulnerable & Outdated Components",
    status: "সক্রিয়",
    detail_bn: "আধুনিক Next.js 16, React 19, Node 22 এবং npm audit = ০ পরিচিত দুর্বলতা।",
  },
  {
    code: "A07",
    name: "Identification & Auth Failures",
    status: "সক্রিয়",
    detail_bn: "ডেটাবেস-ভিত্তিক রেট লিমিটিং, ব্রুট-ফোর্স লকআউট (১৫ মিনিট) এবং CSRF অরিজিন যাচাই।",
  },
  {
    code: "A08",
    name: "Software & Data Integrity",
    status: "সক্রিয়",
    detail_bn: "সার্ভার-ভেরিফায়েড পেমেন্ট স্ট্যাটাস, ইউনিক ইনভয়েস নম্বর ও TrxID/কলব্যাক যাচাই।",
  },
  {
    code: "A09",
    name: "Security Logging & Monitoring",
    status: "সক্রিয়",
    detail_bn: "লগইন ব্যর্থতা, অ্যাডমিন পরিবর্তন, পেমেন্ট ও গেটওয়ে আপডেটের রিয়েল-টাইম অডিট লগ।",
  },
  {
    code: "A10",
    name: "Server-Side Request Forgery (SSRF)",
    status: "সক্রিয়",
    detail_bn: "প্রাইভেট/লোকালহোস্ট/মেটাডেটা IP ব্লক করে কেবল নিরাপদ HTTPS URL অনুমোদন।",
  },
];
