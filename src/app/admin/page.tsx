import Link from "next/link";
import { ShieldAlert } from "lucide-react";
import { getCurrentUser, getPlatformSettings } from "@/lib/auth";
import {
  getAdminLessons,
  getAdminUsers,
  getBooks,
  getCommunityVideos,
  getGradesWithCounts,
  getPlatformStats,
  getRecentPayments,
  getSubscriptionPlans,
} from "@/lib/queries";
import { toBn } from "@/lib/bn";
import AdminPanelClient from "@/components/AdminPanelClient";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "অ্যাডমিন ও মডারেশন প্যানেল — আলোকপাঠ",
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
              কমিউনিটি ভিডিও মডারেশন, বই ও পাঠ CMS, পেমেন্ট ভেরিফিকেশন ও ফ্রি/পেইড মূল্য নিয়ন্ত্রণের জন্য অ্যাডমিন অ্যাকাউন্টে লগইন করুন। (লগইন পাতায় ‘অ্যাডমিন ডেমো’ বাটনে এক ক্লিকেই প্রবেশ করতে পারবেন।)
            </p>
            <Link href="/auth" className="btn btn-primary">
              অ্যাডমিন লগইনে যান
            </Link>
          </div>
        </div>
      </section>
    );
  }

  const [stats, videos, payments, plans, settings, grades, books, lessons, users] =
    await Promise.all([
      getPlatformStats(),
      getCommunityVideos({ status: "all" }),
      getRecentPayments(),
      getSubscriptionPlans(),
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
          <span className="section-eyebrow">অ্যাডমিন কন্ট্রোল ও সিএমএস</span>
          <h1 style={{ fontSize: "clamp(24px, 4vw, 32px)", marginBottom: 6 }}>
            আলোকপাঠ অ্যাডমিন প্যানেল
          </h1>
          <p style={{ margin: 0, color: "var(--ink-secondary)", fontSize: 15 }}>
            স্বাগতম {user.name} · অনুমোদিত ভিডিও: {toBn(stats.approvedVideos)}টি · সক্রিয় ডেটাবেস: Neon PostgreSQL
          </p>
        </div>

        <AdminPanelClient
          videos={videos}
          payments={payments}
          plans={plans}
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
