import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowRight, BookOpen, Clock, Lock, Sparkles } from "lucide-react";
import { getBookWithChapters } from "@/lib/queries";
import { getCurrentUser, getPlatformSettings, hasActivePaidPlan } from "@/lib/auth";
import { ageGroupLabel, toBn } from "@/lib/bn";

export const dynamic = "force-dynamic";

interface Props {
  params: Promise<{ slug: string }>;
}

export default async function BookDetailPage({ params }: Props) {
  const { slug } = await params;
  const [data, user, settings] = await Promise.all([
    getBookWithChapters(slug),
    getCurrentUser(),
    getPlatformSettings(),
  ]);

  if (!data) notFound();

  const { book, chapters } = data;
  const ageMeta = ageGroupLabel(book.age_group ?? "secondary");
  const paywallEnabled = settings.paywall_enabled === "true";
  const userHasPlan = hasActivePaidPlan(user);

  return (
    <section className="section" style={{ paddingTop: 32 }} data-age={book.age_group ?? "secondary"}>
      <div className="container">
        <nav className="breadcrumb">
          <Link href="/">হোম</Link>
          <span>/</span>
          <Link href="/books">বইয়ের তাক</Link>
          <span>/</span>
          <Link href={`/books?grade=${book.grade_slug}`}>{book.grade_name_bn}</Link>
          <span>/</span>
          <span style={{ color: "var(--ink-primary)", fontWeight: 600 }}>{book.title_bn}</span>
        </nav>

        {/* Book Hero Banner */}
        <div
          className="card"
          style={{
            padding: 32,
            marginBottom: 32,
            display: "grid",
            gridTemplateColumns: "220px 1fr",
            gap: 28,
            alignItems: "center",
          }}
        >
          <div
            className="book-cover"
            style={{
              borderRadius: 14,
              background: `linear-gradient(145deg, ${book.cover_bg} 0%, #162420 120%)`,
              boxShadow: "var(--shadow-lift)",
            }}
          >
            <div>
              <div className="book-cover-grade">{book.grade_name_bn}</div>
              <div className="book-cover-title" style={{ fontSize: 19 }}>{book.title_bn}</div>
              <span className="book-cover-subject">{book.subject_bn}</span>
            </div>
            <div className="book-cover-footer">
              <span>{toBn(book.chapter_count)} অধ্যায়</span>
              <span>এনসিটিবি</span>
            </div>
          </div>

          <div>
            <div style={{ display: "flex", flexWrap: "wrap", gap: 8, marginBottom: 12 }}>
              <span className="age-pill">
                <Sparkles size={13} />
                {ageMeta.badge}
              </span>
              <span className="badge badge-green">{book.grade_name_bn}</span>
              <span className="badge badge-amber">{toBn(book.lesson_count)}টি ইন্টারঅ্যাকটিভ পাঠ</span>
            </div>
            <h1 style={{ fontSize: "clamp(26px, 3.4vw, 36px)", marginBottom: 10 }}>
              {book.title_bn}
            </h1>
            <p style={{ fontSize: 16.5, color: "var(--ink-secondary)", margin: "0 0 18px", maxWidth: 640 }}>
              {book.description_bn}
            </p>
            <div style={{ fontSize: 14, color: "var(--ink-muted)" }}>
              {ageMeta.description} · প্রতিটি পাঠে আছে ভিডিও-দৃশ্য, ৩ডি মডেল, চার্ট, খেলা ও সৃজনশীল কুইজ।
            </div>
          </div>
        </div>

        {/* Chapters Table of Contents */}
        <h2 style={{ fontSize: 25, marginBottom: 18 }}>সূচিপত্র ও অধ্যায়সমূহ</h2>

        <div style={{ display: "flex", flexDirection: "column", gap: 18 }}>
          {chapters.map((ch) => (
            <div key={ch.id} className="card card-pad">
              <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", justifyContent: "space-between", gap: 8, marginBottom: 10 }}>
                <h3 style={{ fontSize: 20 }}>{ch.title_bn}</h3>
                <span className="badge badge-navy">অধ্যায় {toBn(ch.chapter_number)}</span>
              </div>
              <p style={{ margin: "0 0 16px", color: "var(--ink-secondary)", fontSize: 15 }}>
                {ch.summary_bn}
              </p>

              <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
                {ch.lessons.map((lesson) => {
                  const locked = paywallEnabled && !lesson.is_free && !userHasPlan;
                  return (
                    <Link
                      key={lesson.id}
                      href={`/lessons/${lesson.slug}`}
                      style={{
                        display: "flex",
                        flexWrap: "wrap",
                        alignItems: "center",
                        justifyContent: "space-between",
                        gap: 12,
                        padding: "14px 18px",
                        borderRadius: 12,
                        background: "var(--bg-paper)",
                        border: "1px solid var(--border-soft)",
                        transition: "border-color 0.16s, background 0.16s",
                      }}
                    >
                      <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                        <span
                          style={{
                            width: 34,
                            height: 34,
                            borderRadius: 10,
                            background: locked ? "var(--brand-ochre-soft)" : "var(--theme-accent-soft)",
                            color: locked ? "var(--brand-amber)" : "var(--theme-accent)",
                            display: "flex",
                            alignItems: "center",
                            justifyContent: "center",
                          }}
                        >
                          {locked ? <Lock size={16} /> : <BookOpen size={16} />}
                        </span>
                        <div>
                          <div style={{ fontWeight: 700, fontSize: 16 }}>{lesson.title_bn}</div>
                          <div style={{ fontSize: 13, color: "var(--ink-muted)", display: "flex", gap: 10, alignItems: "center" }}>
                            <span style={{ display: "inline-flex", alignItems: "center", gap: 4 }}>
                              <Clock size={12} /> {toBn(lesson.duration_minutes)} মিনিট
                            </span>
                            <span>· ভিডিও, ৩ডি, চার্ট, ল্যাব ও কুইজ</span>
                          </div>
                        </div>
                      </div>

                      <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                        {locked ? (
                          <span className="badge badge-amber">প্রিমিয়াম পাস</span>
                        ) : (
                          <span className="badge badge-green">উন্মুক্ত</span>
                        )}
                        <span style={{ display: "inline-flex", alignItems: "center", gap: 5, fontWeight: 700, color: "var(--theme-accent)", fontSize: 14.5 }}>
                          <span>পাঠ খোলো</span>
                          <ArrowRight size={15} />
                        </span>
                      </div>
                    </Link>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
