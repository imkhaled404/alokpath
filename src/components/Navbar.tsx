"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import {
  BookOpen,
  Menu,
  Search,
  ShieldCheck,
  Sparkles,
  User,
  X,
} from "lucide-react";
import type { UserSession } from "@/lib/types";

interface NavbarProps {
  user: UserSession | null;
}

interface SearchResult {
  books: { slug: string; title_bn: string; grade_name_bn: string; subject_bn: string }[];
  lessons: { slug: string; title_bn: string; book_title_bn: string; grade_name_bn: string }[];
}

export default function Navbar({ user }: NavbarProps) {
  const pathname = usePathname();
  const router = useRouter();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [queryText, setQueryText] = useState("");
  const [results, setResults] = useState<SearchResult>({ books: [], lessons: [] });
  const [searching, setSearching] = useState(false);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setSearchOpen((v) => !v);
      }
      if (e.key === "Escape") setSearchOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  useEffect(() => {
    const trimmed = queryText.trim();
    if (!trimmed) {
      setResults({ books: [], lessons: [] });
      return;
    }
    const timer = setTimeout(async () => {
      setSearching(true);
      try {
        const res = await fetch(`/api/search?q=${encodeURIComponent(trimmed)}`);
        if (res.ok) {
          const data = await res.json();
          setResults(data);
        }
      } finally {
        setSearching(false);
      }
    }, 220);
    return () => clearTimeout(timer);
  }, [queryText]);

  const navItems = [
    { href: "/", label: "হোম" },
    { href: "/books", label: "বইয়ের তাক" },
    { href: "/videos", label: "ভিডিও লাইব্রেরি" },
    { href: "/how-to-learn", label: "কীভাবে শিখবে" },
    { href: "/parents-teachers", label: "অভিভাবক ও শিক্ষক" },
    { href: "/pricing", label: "প্ল্যান" },
  ];

  return (
    <>
      <header className="navbar">
        <div className="container navbar-inner">
          <Link href="/" className="brand-link">
            <span className="brand-mark" aria-hidden="true">
              <BookOpen size={20} strokeWidth={2.2} />
            </span>
            <span>
              <span className="brand-name">আলোকপাঠ</span>
              <span className="brand-tagline">অ্যানিমেশনে বাংলায় পাঠ্যবই</span>
            </span>
          </Link>

          <nav className="nav-links" aria-label="প্রধান মেনু">
            {navItems.map((item) => {
              const active =
                item.href === "/"
                  ? pathname === "/"
                  : pathname.startsWith(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`nav-link ${active ? "active" : ""}`}
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>

          <div className="nav-actions">
            <button
              type="button"
              id="open-search-btn"
              className="icon-btn"
              onClick={() => setSearchOpen(true)}
              aria-label="খুঁজুন"
            >
              <Search size={16} />
              <span className="hide-mobile">খুঁজুন</span>
            </button>

            {user?.role === "admin" && (
              <Link href="/admin" className="icon-btn nav-admin-desktop" title="অ্যাডমিন প্যানেল">
                <ShieldCheck size={16} color="#0F6E56" />
                <span>অ্যাডমিন</span>
              </Link>
            )}

            {user ? (
              <Link href="/dashboard" className="btn btn-primary btn-sm">
                <User size={15} />
                <span>{user.name.split(" ")[0]}</span>
              </Link>
            ) : (
              <Link href="/auth" className="btn btn-primary btn-sm">
                <Sparkles size={15} />
                <span>লগইন</span>
              </Link>
            )}

            <button
              type="button"
              className="icon-btn mobile-menu-btn"
              onClick={() => setMobileOpen((v) => !v)}
              aria-label="মেনু খুলুন"
            >
              {mobileOpen ? <X size={18} /> : <Menu size={18} />}
            </button>
          </div>
        </div>

        {mobileOpen && (
          <div className="mobile-drawer">
            {navItems.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className="nav-link"
                onClick={() => setMobileOpen(false)}
              >
                {item.label}
              </Link>
            ))}
            <Link
              href={user ? "/dashboard" : "/auth"}
              className="nav-link"
              onClick={() => setMobileOpen(false)}
            >
              {user ? "আমার ড্যাশবোর্ড" : "লগইন / অ্যাকাউন্ট"}
            </Link>
            {user?.role === "admin" && (
              <Link
                href="/admin"
                className="nav-link"
                style={{ color: "#0F6E56", fontWeight: 700 }}
                onClick={() => setMobileOpen(false)}
              >
                অ্যাডমিন ও মডারেশন প্যানেল
              </Link>
            )}
          </div>
        )}
      </header>

      {searchOpen && (
        <div
          className="modal-backdrop"
          onClick={() => setSearchOpen(false)}
          role="dialog"
          aria-modal="true"
          aria-label="পাঠ ও বই খুঁজুন"
        >
          <div className="modal-box" onClick={(e) => e.stopPropagation()}>
            <div
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                marginBottom: 14,
              }}
            >
              <h3 style={{ fontSize: 19 }}>বই বা অধ্যায় খুঁজুন</h3>
              <button
                type="button"
                className="icon-btn"
                onClick={() => setSearchOpen(false)}
                aria-label="বন্ধ করুন"
              >
                <X size={16} />
              </button>
            </div>
            <input
              type="search"
              className="form-input"
              placeholder="লিখুন: বিজ্ঞান, ওহমের সূত্র, DNA, মশা, ভগ্নাংশ, সৌরজগৎ..."
              value={queryText}
              onChange={(e) => setQueryText(e.target.value)}
              autoFocus
            />

            <div style={{ marginTop: 18 }}>
              {searching && (
                <p style={{ color: "var(--ink-muted)", fontSize: 14 }}>খোঁজা হচ্ছে...</p>
              )}

              {!searching && queryText.trim() && results.books.length === 0 && results.lessons.length === 0 && (
                <p style={{ color: "var(--ink-muted)", fontSize: 14 }}>
                  কোনো বই বা পাঠ পাওয়া যায়নি। অন্য শব্দ দিয়ে চেষ্টা করুন।
                </p>
              )}

              {results.lessons.length > 0 && (
                <div style={{ marginBottom: 16 }}>
                  <p style={{ fontSize: 12.5, fontWeight: 700, color: "var(--ink-muted)", marginBottom: 8 }}>
                    ইন্টারঅ্যাকটিভ পাঠ
                  </p>
                  <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
                    {results.lessons.map((l) => (
                      <button
                        key={l.slug}
                        type="button"
                        className="quiz-option"
                        onClick={() => {
                          setSearchOpen(false);
                          router.push(`/lessons/${l.slug}`);
                        }}
                      >
                        <BookOpen size={16} color="#0F6E56" />
                        <span>
                          <strong>{l.title_bn}</strong>
                          <span style={{ display: "block", fontSize: 12.5, color: "var(--ink-muted)" }}>
                            {l.grade_name_bn} · {l.book_title_bn}
                          </span>
                        </span>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {results.books.length > 0 && (
                <div>
                  <p style={{ fontSize: 12.5, fontWeight: 700, color: "var(--ink-muted)", marginBottom: 8 }}>
                    পাঠ্যবই
                  </p>
                  <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
                    {results.books.map((b) => (
                      <button
                        key={b.slug}
                        type="button"
                        className="quiz-option"
                        onClick={() => {
                          setSearchOpen(false);
                          router.push(`/books/${b.slug}`);
                        }}
                      >
                        <span>
                          <strong>{b.title_bn}</strong>
                          <span style={{ display: "block", fontSize: 12.5, color: "var(--ink-muted)" }}>
                            {b.grade_name_bn} · {b.subject_bn}
                          </span>
                        </span>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {!queryText.trim() && (
                <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
                  {["মশা", "ওহমের সূত্র", "DNA", "উদ্ভিদ কোষ", "সৌরজগৎ", "ভগ্নাংশ", "প্রিজম"].map(
                    (chip) => (
                      <button
                        key={chip}
                        type="button"
                        className="icon-btn"
                        style={{ height: 34, fontSize: 13 }}
                        onClick={() => setQueryText(chip)}
                      >
                        {chip}
                      </button>
                    )
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
