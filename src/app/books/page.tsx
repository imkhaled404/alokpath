import Link from "next/link";
import { getBooks, getGradesWithCounts } from "@/lib/queries";
import BookCard from "@/components/BookCard";
import { toBn } from "@/lib/bn";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "বইয়ের তাক (১ম–১২শ শ্রেণি) — আলোকপাঠ",
  description: "প্রথম থেকে দ্বাদশ শ্রেণির এনসিটিবি পাঠ্যবইয়ের ইন্টারঅ্যাকটিভ বইয়ের তাক।",
};

interface Props {
  searchParams: Promise<{ grade?: string; stream?: string; q?: string }>;
}

export default async function BookshelfPage({ searchParams }: Props) {
  const params = await searchParams;
  const activeGrade = params.grade || "all";
  const activeStream = params.stream || "all";
  const search = params.q || "";

  const [grades, books] = await Promise.all([
    getGradesWithCounts(),
    getBooks({
      gradeSlug: activeGrade,
      stream: activeStream,
      search,
    }),
  ]);

  return (
    <section className="section" style={{ paddingTop: 40 }}>
      <div className="container">
        <div className="section-header" style={{ marginBottom: 28 }}>
          <span className="section-eyebrow">সম্পূর্ণ বইয়ের তাক</span>
          <h1 className="section-title">প্রথম থেকে দ্বাদশ শ্রেণির পাঠ্যবই</h1>
          <p className="section-subtitle">
            তোমার শ্রেণি, মাধ্যম বা পছন্দের বিষয় বেছে নাও — প্রতিটি বইয়ের ভেতরে অধ্যায়ভিত্তিক অ্যানিমেশন, ৩ডি মডেল, ল্যাব ও কুইজ সাজানো আছে।
          </p>
        </div>

        {/* Stream Filter */}
        <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", justifyContent: "space-between", gap: 14, marginBottom: 20 }}>
          <div className="stream-tabs" style={{ marginBottom: 0 }}>
            {[
              { key: "all", label: "সব মাধ্যম" },
              { key: "general", label: "সাধারণ বাংলা মাধ্যম" },
              { key: "technical", label: "কারিগরি স্তর" },
              { key: "english_version", label: "English Version" },
            ].map((s) => (
              <Link
                key={s.key}
                href={`/books?grade=${activeGrade}&stream=${s.key}${search ? `&q=${encodeURIComponent(search)}` : ""}`}
                className={`stream-tab ${activeStream === s.key ? "active" : ""}`}
              >
                {s.label}
              </Link>
            ))}
          </div>

          <form action="/books" method="get" style={{ display: "flex", gap: 8, flex: "1 1 260px", maxWidth: 380 }}>
            {activeGrade !== "all" && <input type="hidden" name="grade" value={activeGrade} />}
            {activeStream !== "all" && <input type="hidden" name="stream" value={activeStream} />}
            <input
              type="search"
              name="q"
              defaultValue={search}
              className="form-input"
              placeholder="বই বা বিষয় খুঁজুন..."
            />
            <button type="submit" className="btn btn-primary btn-sm">
              খুঁজুন
            </button>
          </form>
        </div>

        {/* Grade Filter Chips */}
        <div style={{ display: "flex", flexWrap: "wrap", gap: 8, marginBottom: 30 }}>
          <Link
            href={`/books?stream=${activeStream}`}
            className={`btn btn-sm ${activeGrade === "all" ? "btn-primary" : "btn-secondary"}`}
          >
            সব শ্রেণি ({toBn(grades.reduce((sum, g) => sum + g.book_count, 0))})
          </Link>
          {grades.map((g) => (
            <Link
              key={g.slug}
              href={`/books?grade=${g.slug}&stream=${activeStream}`}
              className={`btn btn-sm ${activeGrade === g.slug ? "btn-primary" : "btn-secondary"}`}
            >
              {g.name_bn}
            </Link>
          ))}
        </div>

        {books.length === 0 ? (
          <div className="card card-pad" style={{ textAlign: "center", padding: 48 }}>
            <h3 style={{ marginBottom: 8 }}>এই ফিল্টারে কোনো বই পাওয়া যায়নি</h3>
            <p style={{ color: "var(--ink-secondary)", marginBottom: 18 }}>
              সব শ্রেণি ও মাধ্যম নির্বাচন করে আবার দেখুন।
            </p>
            <Link href="/books" className="btn btn-primary">
              সব বই দেখুন
            </Link>
          </div>
        ) : (
          <div className="books-grid">
            {books.map((book) => (
              <BookCard key={book.id} book={book} />
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
