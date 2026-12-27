import Link from "next/link";
import { ShieldAlert } from "lucide-react";
import { getCurrentUser, getPlatformSettings } from "@/lib/auth";
import { getPaymentGateways } from "@/lib/gateways";
import {
  getAdminLessons,
  getAdminUsers,
  getBooks,
  getCommunityVideos,
  getGradesWithCounts,
  getPlatformStats,
  getRecentPayments,
  getSecurityAuditLogs,
  getSubscriptionPlans,
} from "@/lib/queries";
import { OWASP_TOP_10_CONTROLS } from "@/lib/security";
import { toBn } from "@/lib/bn";
import AdminPanelClient from "@/components/AdminPanelClient";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "অ্যাডমিন, পেমেন্ট গেটওয়ে ও OWASP সিকিউরিটি — আলোকপাঠ",
};

export default async function AdminPage() {
  const user = await getCurrentUser();

  if (!user || user.role !== "admin") {
    return (
      <section className="section" style={{ paddingTop: 56 }}>
        <div className="container" style={{ maxWidth: 540 }}>
          <div className="card card-pad" style={{ textAlign: "center", padding: 36 }}>
            <div style={{ display: "inline-flex", padding: 14, borderRadius: 16, background: "var(--brand-ochre-soft)", color: "var(--brand-amber)", marginBottom: 14 }}>
              <ShieldAlert size={30} />
            </div>
            <h1 style={{ fontSize: 26, marginBottom: 10 }}>অ্যাডমিন অনুমোদন প্রয়োজন</h1>
            <p style={{ color: "var(--ink-secondary)", marginBottom: 22 }}>
              পেমেন্ট গেটওয়ে (bKash, Nagad, SSLCommerz, Rocket), লগইন গেট, বিল যাচাই ও OWASP সিকিউরিটি কন্ট্রোলের জন্য অ্যাডমিন অ্যাকাউন্টে লগইন করুন।
            </p>
            <Link href="/auth" className="btn btn-primary">
              অ্যাডমিন লগইনে যান
            </Link>
          </div>
        </div>
      </section>
    );
  }

  const [stats, videos, payments, plans, gateways, auditLogs, settings, grades, books, lessons, users] =
    await Promise.all([
      getPlatformStats(),
      getCommunityVideos({ status: "all" }),
      getRecentPayments(),
      getSubscriptionPlans(),
      getPaymentGateways(false),
      getSecurityAuditLogs(),
      getPlatformSettings(),
      getGradesWithCounts(),
      getBooks(),
      getAdminLessons(),
      getAdminUsers(),
    ]);

  return (
    <section className="section" style={{ paddingTop: 32 }}>
      <div className="container">
        <div style={{ marginBottom: 22 }}>
          <span className="section-eyebrow">অ্যাডমিন কন্ট্রোল · পেমেন্ট গেটওয়ে · OWASP Top 10</span>
          <h1 style={{ fontSize: "clamp(24px, 4vw, 32px)", marginBottom: 6 }}>
            আলোকপাঠ অ্যাডমিন প্যানেল
          </h1>
          <p style={{ margin: 0, color: "var(--ink-secondary)", fontSize: 15 }}>
            স্বাগতম {user.name} ({user.user_uid}) · অনুমোদিত ভিডিও: {toBn(stats.approvedVideos)}টি · ডেটাবেস: Neon PostgreSQL
          </p>
        </div>

        <AdminPanelClient
          videos={videos}
          payments={payments}
          plans={plans}
          gateways={gateways}
          auditLogs={auditLogs}
          owaspControls={OWASP_TOP_10_CONTROLS}
          settings={settings}
          grades={grades}
          books={books}
          lessons={lessons}
          users={users}
        />
      </div>
    </section>
  );
}
