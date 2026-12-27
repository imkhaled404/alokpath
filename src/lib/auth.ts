import crypto from "crypto";
import { cookies } from "next/headers";
import { query, queryOne } from "./db";
import type { UserSession } from "./types";

const SESSION_COOKIE = "alokpath_session";

export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString("hex");
  const derived = crypto.scryptSync(password, salt, 64).toString("hex");
  return `${salt}:${derived}`;
}

export function verifyPassword(password: string, stored: string): boolean {
  const [salt, key] = stored.split(":");
  if (!salt || !key) return false;
  const derived = crypto.scryptSync(password, salt, 64);
  const keyBuf = Buffer.from(key, "hex");
  if (derived.length !== keyBuf.length) return false;
  return crypto.timingSafeEqual(derived, keyBuf);
}

export async function createSession(userId: number): Promise<string> {
  const token = crypto.randomBytes(32).toString("hex");
  const expiresAt = new Date(Date.now() + 1000 * 60 * 60 * 24 * 30); // 30 days
  await query(
    `INSERT INTO sessions (token, user_id, expires_at) VALUES ($1, $2, $3)`,
    [token, userId, expiresAt.toISOString()]
  );
  const cookieStore = await cookies();
  cookieStore.set(SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    expires: expiresAt,
  });
  return token;
}

export async function clearSession(): Promise<void> {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE)?.value;
  if (token) {
    await query(`DELETE FROM sessions WHERE token = $1`, [token]);
  }
  cookieStore.delete(SESSION_COOKIE);
}

export async function getCurrentUser(): Promise<UserSession | null> {
  try {
    const cookieStore = await cookies();
    const token = cookieStore.get(SESSION_COOKIE)?.value;
    if (!token) return null;

    const user = await queryOne<UserSession>(
      `SELECT u.id, COALESCE(u.user_uid, 'AP-2026-' || LPAD((1000 + u.id)::text, 4, '0')) AS user_uid,
              u.name, u.phone, u.email, u.role, u.grade_slug, u.guardian_name, u.institution_name,
              u.plan, u.subscription_expires_at, u.created_at
       FROM sessions s
       JOIN users u ON u.id = s.user_id
       WHERE s.token = $1 AND s.expires_at > NOW()`,
      [token]
    );
    return user;
  } catch {
    return null;
  }
}

export function hasActivePaidPlan(user: UserSession | null): boolean {
  if (!user) return false;
  if (user.role === "admin") return true;
  if (user.plan === "free" || !user.subscription_expires_at) return false;
  return new Date(user.subscription_expires_at).getTime() > Date.now();
}

export async function getPlatformSettings(): Promise<Record<string, string>> {
  try {
    const rows = await query<{ key: string; value: string }>(
      `SELECT key, value FROM platform_settings`
    );
    const map: Record<string, string> = {};
    for (const row of rows) {
      map[row.key] = row.value;
    }
    return map;
  } catch {
    return {
      paywall_enabled: "false",
      bkash_merchant_number: "01700-000000",
    };
  }
}
