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
    <section
      className="section"
      style={{ paddingTop: 28, paddingBottom: 64 }}
      data-age={book.age_group ?? "secondary"}
    >
      <div className="container">
        <nav className="breadcrumb">
          <Link href="/">হোম</Link>
          <span>/</span>
          <Link href="/books">বইয়ের তাক</Link>
          <span>/</span>
          <Link href={`/books?grade=${book.grade_slug}`}>{book.grade_name_bn}</Link>
          <span>/</span>
          <span style={{ color: "var(--ink-primary)", fontWeight: 700 }}>{book.title_bn}</span>
        </nav>

        {/* Physical 2-Page 3D Open Book Spread (porashona.bd inspired!) */}
        <div className="open-book-wrap">
          <div className="open-book">
            {/* Left Page: Cover, Grade, Progress */}
            <div className="open-book-left">
              <div
                className="book-cover"
                style={{
                  width: 195,
                  minHeight: 245,
                  marginBottom: 20,
                  textAlign: "left",
                  background: `linear-gradient(145deg, ${book.cover_bg} 0%, #162420 120%)`,
                }}
              >
                <div>
                  <div className="book-cover-grade">{book.grade_name_bn}</div>
                  <div className="book-cover-title" style={{ fontSize: 19 }}>
                    {book.title_bn}
                  </div>
                  <span className="book-cover-subject">{book.subject_bn}</span>
                </div>
                <div className="book-cover-footer">
                  <span>{toBn(book.chapter_count)} অধ্যায়</span>
                  <span>এনসিটিবি</span>
                </div>
              </div>

              <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "center", gap: 6, marginBottom: 12 }}>
                <span className="age-pill">
                  <Sparkles size={13} />
                  {ageMeta.badge}
                </span>
                <span className="badge badge-green">{book.grade_name_bn}</span>
              </div>

              <h1 style={{ fontSize: "clamp(22px, 2.8vw, 28px)", marginBottom: 10 }}>
                {book.title_bn}
              </h1>
              <p style={{ fontSize: 15, color: "var(--ink-secondary)", margin: "0 0 18px" }}>
                {book.description_bn}
              </p>

              {/* Animated Progress Track */}
              <div style={{ width: "100%", maxWidth: 280, textAlign: "left", marginTop: "auto" }}>
                <div style={{ display: "flex", justifyContent: "space-between", fontSize: 13, fontWeight: 700, marginBottom: 6, color: "var(--ink-secondary)" }}>
                  <span>প্রস্তুত পাঠ</span>
                  <span style={{ color: "#0f766e" }}>{toBn(book.lesson_count)}টি অধ্যায়-পাঠ</span>
                </div>
                <div style={{ height: 12, borderRadius: 999, background: "#eadcc0", overflow: "hidden" }}>
                  <div
                    style={{
                      width: "100%",
                      height: "100%",
                      borderRadius: 999,
                      background: "linear-gradient(90deg, #0f766e, #34d399)",
                    }}
                  />
                </div>
                <div style={{ fontSize: 12.5, color: "var(--ink-muted)", marginTop: 8 }}>
                  {ageMeta.description}
                </div>
              </div>
            </div>

            {/* Right Page: Ruled Notebook Paper Table of Contents */}
            <div className="open-book-right">
              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 10, marginBottom: 20, flexWrap: "wrap" }}>
                <h2 style={{ fontSize: 26, color: "#0f766e" }}>সূচিপত্র</h2>
                <span className="badge badge-amber">
                  {toBn(chapters.length)}টি অধ্যায় · {toBn(book.lesson_count)}টি পাঠ
                </span>
              </div>

              <div style={{ display: "flex", flexDirection: "column", gap: 18 }}>
                {chapters.map((ch) => (
                  <div key={ch.id}>
                    <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 8 }}>
                      <span
                        style={{
                          width: 32,
                          height: 32,
                          borderRadius: "50%",
                          background: "#0f766e",
                          color: "#ffffff",
                          fontFamily: "var(--font-display)",
                          fontWeight: 800,
                          fontSize: 15,
                          display: "inline-flex",
                          alignItems: "center",
                          justifyContent: "center",
                          flexShrink: 0,
                        }}
                      >
                        {toBn(ch.chapter_number)}
                      </span>
                      <div>
                        <h3 style={{ fontSize: 18 }}>{ch.title_bn}</h3>
                        <p style={{ margin: 0, fontSize: 13.5, color: "var(--ink-secondary)" }}>
                          {ch.summary_bn}
                        </p>
                      </div>
                    </div>

                    <div style={{ display: "flex", flexDirection: "column", gap: 10, paddingLeft: 8 }}>
                      {ch.lessons.map((lesson) => {
                        const locked = paywallEnabled && !lesson.is_free && !userHasPlan;
                        return (
                          <Link
                            key={lesson.id}
                            href={`/lessons/${lesson.slug}`}
                            className="toc-lesson-link"
                          >
                            <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                              <span
                                style={{
                                  width: 34,
                                  height: 34,
                                  borderRadius: 10,
                                  background: locked ? "var(--brand-ochre-soft)" : "var(--theme-accent-soft)",
                                  color: locked ? "#b45309" : "var(--theme-accent)",
                                  display: "flex",
                                  alignItems: "center",
                                  justifyContent: "center",
                                  flexShrink: 0,
                                }}
                              >
                                {locked ? <Lock size={16} /> : <BookOpen size={16} />}
                              </span>
                              <div>
                                <div style={{ fontWeight: 700, fontSize: 15.5 }}>{lesson.title_bn}</div>
                                <div style={{ fontSize: 12.5, color: "var(--ink-muted)", display: "flex", gap: 8, alignItems: "center" }}>
                                  <span style={{ display: "inline-flex", alignItems: "center", gap: 4 }}>
                                    <Clock size={12} /> {toBn(lesson.duration_minutes)} মিনিট
                                  </span>
                                  <span>· অ্যানিমেশন, ৩ডি, ল্যাব, লেকচার ও কুইজ</span>
                                </div>
                              </div>
                            </div>

                            <span
                              style={{
                                display: "inline-flex",
                                alignItems: "center",
                                gap: 5,
                                padding: "6px 14px",
                                borderRadius: 999,
                                background: locked ? "#fef4dc" : "#0f766e",
                                color: locked ? "#92400e" : "#ffffff",
                                fontWeight: 700,
                                fontSize: 13.5,
                                whiteSpace: "nowrap",
                              }}
                            >
                              <span>{locked ? "পাস লাগবে" : "পড়ো"}</span>
                              <ArrowRight size={14} />
                            </span>
                          </Link>
                        );
                      })}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
