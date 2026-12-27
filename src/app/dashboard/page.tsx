import Link from "next/link";
import { redirect } from "next/navigation";
import { Award, BookOpen, CheckCircle2, CreditCard, IdCard, ShieldCheck } from "lucide-react";
import { getCurrentUser, hasActivePaidPlan } from "@/lib/auth";
import { getUserPayments, getUserProgress } from "@/lib/queries";
import { formatBnDate, toBn } from "@/lib/bn";
import LogoutButton from "@/components/LogoutButton";
import BillingHistoryClient from "@/components/BillingHistoryClient";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "ড্যাশবোর্ড ও বিলিং — আলোকপাঠ",
};

export default async function DashboardPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/auth");

  const [progress, payments] = await Promise.all([
    getUserProgress(user.id),
    getUserPayments(user.id),
  ]);

  const completedCount = progress.filter((p) => p.completed).length;
  const avgScore =
    progress.length > 0
      ? Math.round(progress.reduce((s, p) => s + p.quiz_score, 0) / progress.length)
      : 0;
  const isPaid = hasActivePaidPlan(user);

  const roleLabels: Record<string, string> = {
    admin: "অ্যাডমিন অ্যাকাউন্ট",
    parent: "অভিভাবক অ্যাকাউন্ট",
    teacher: "শিক্ষক অ্যাকাউন্ট",
    student: "শিক্ষার্থী অ্যাকাউন্ট",
  };

  const planNames: Record<string, string> = {
    free: "ফ্রি শিক্ষার্থী",
    monthly: "মাসিক আলো পাস",
    quarterly: "ত্রৈমাসিক পাস",
    yearly: "বার্ষিক মেধাবী পাস",
  };

  return (
    <section className="section" style={{ paddingTop: 36 }}>
      <div className="container">
        {/* User ID & Account Card */}
        <div
          className="card card-pad"
          style={{
            marginBottom: 24,
            display: "flex",
            flexWrap: "wrap",
            alignItems: "center",
            justifyContent: "space-between",
            gap: 16,
          }}
        >
          <div>
            <div style={{ display: "flex", flexWrap: "wrap", gap: 8, marginBottom: 8 }}>
              <span className="badge badge-green">{roleLabels[user.role] ?? "শিক্ষার্থী"}</span>
              <span className="badge badge-navy" style={{ fontFamily: "monospace" }}>
                <IdCard size={13} />
                ইউজার আইডি: {user.user_uid}
              </span>
            </div>
            <h1 style={{ fontSize: "clamp(24px, 3.5vw, 30px)", marginBottom: 4 }}>
              স্বাগতম, {user.name}
            </h1>
            <p style={{ margin: 0, color: "var(--ink-secondary)", fontSize: 15 }}>
              মোবাইল: {user.phone}
              {user.guardian_name ? ` · অভিভাবক/সন্তান: ${user.guardian_name}` : ""}
              {user.institution_name ? ` · ${user.institution_name}` : ""}
            </p>
          </div>

          <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
            {user.role === "admin" && (
              <Link href="/admin" className="btn btn-primary btn-sm">
                <ShieldCheck size={15} />
                <span>অ্যাডমিন প্যানেল</span>
              </Link>
            )}
            <Link href="/pricing" className="btn btn-secondary btn-sm">
              <CreditCard size={15} />
              <span>{isPaid ? "প্ল্যান নবায়ন" : "প্ল্যান আপগ্রেড (৳৩০)"}</span>
            </Link>
            <LogoutButton />
          </div>
        </div>

        {/* Summary Stats */}
        <div className="steps-grid" style={{ marginBottom: 24 }}>
          <div className="card card-pad">
            <div style={{ display: "flex", alignItems: "center", gap: 10, color: "var(--brand-emerald)", marginBottom: 6 }}>
              <CheckCircle2 size={20} />
              <span style={{ fontWeight: 600 }}>সম্পন্ন পাঠ</span>
            </div>
            <div style={{ fontFamily: "var(--font-display)", fontSize: 34, fontWeight: 700 }}>
              {toBn(completedCount)}টি
            </div>
          </div>

          <div className="card card-pad">
            <div style={{ display: "flex", alignItems: "center", gap: 10, color: "var(--brand-amber)", marginBottom: 6 }}>
              <Award size={20} />
              <span style={{ fontWeight: 600 }}>গড় কুইজ স্কোর</span>
            </div>
            <div style={{ fontFamily: "var(--font-display)", fontSize: 34, fontWeight: 700 }}>
              {toBn(avgScore)}%
            </div>
          </div>

          <div className="card card-pad">
            <div style={{ display: "flex", alignItems: "center", gap: 10, color: "var(--brand-navy)", marginBottom: 6 }}>
              <CreditCard size={20} />
              <span style={{ fontWeight: 600 }}>বর্তমান প্ল্যান ও মেয়াদ</span>
            </div>
            <div style={{ fontFamily: "var(--font-display)", fontSize: 22, fontWeight: 700, marginTop: 4 }}>
              {planNames[user.plan] ?? user.plan}
            </div>
            <div style={{ fontSize: 13, color: "var(--ink-muted)" }}>
              {user.subscription_expires_at
                ? `মেয়াদ শেষ: ${formatBnDate(user.subscription_expires_at)}`
                : "ফ্রি অ্যাক্সেস চালু"}
            </div>
          </div>
        </div>

        {/* Billing & Invoices History */}
        <BillingHistoryClient user={user} payments={payments} />

        {/* Recent Lesson Progress */}
        <div className="card card-pad">
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16, flexWrap: "wrap", gap: 10 }}>
            <h2 style={{ fontSize: 22 }}>তোমার শেখার অগ্রগতি</h2>
            <Link href="/books" className="btn btn-primary btn-sm">
              <BookOpen size={15} />
              <span>নতুন পাঠ শুরু করো</span>
            </Link>
          </div>

          {progress.length === 0 ? (
            <p style={{ color: "var(--ink-secondary)", margin: "12px 0" }}>
              তুমি এখনো কোনো পাঠ সম্পন্ন করোনি। বইয়ের তাক থেকে তোমার প্রথম অধ্যায়টি খুলে দেখো!
            </p>
          ) : (
            <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
              {progress.map((item) => (
                <Link
                  key={item.lesson_id}
                  href={`/lessons/${item.lesson_slug}`}
                  style={{
                    display: "flex",
                    flexWrap: "wrap",
                    justifyContent: "space-between",
                    alignItems: "center",
                    gap: 12,
                    padding: "14px 16px",
                    borderRadius: 12,
                    background: "var(--bg-paper)",
                    border: "1px solid var(--border-soft)",
                  }}
                >
                  <div>
                    <div style={{ fontWeight: 700, fontSize: 16 }}>{item.lesson_title_bn}</div>
                    <div style={{ fontSize: 13.5, color: "var(--ink-muted)" }}>
                      {item.grade_name_bn} · {item.book_title_bn}
                    </div>
                  </div>
                  <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                    <span className="badge badge-amber">কুইজ: {toBn(item.quiz_score)}%</span>
                    <span className="badge badge-green">সম্পন্ন ✓</span>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
