"use client";

import Link from "next/link";
import { Box, CheckSquare, Microscope, Play } from "lucide-react";

const SPINES = [
  { title: "বাংলা", bg: "#be123c", h: 172, href: "/books?grade=class-1", delay: "0.05s" },
  { title: "গণিত", bg: "#1e466e", h: 196, href: "/books?grade=class-4", delay: "0.12s" },
  { title: "বিজ্ঞান", bg: "#0f766e", h: 184, href: "/books?grade=class-6", delay: "0.19s", tilted: true },
  { title: "পদার্থ", bg: "#7b5cff", h: 204, href: "/books/physics-9-10", delay: "0.26s" },
  { title: "রসায়ন", bg: "#d97706", h: 168, href: "/books/chemistry-9-10", delay: "0.33s" },
];

export default function HeroAnimatedShelf() {
  return (
    <div className="hero-shelf-stage" aria-label="অ্যানিমেটেড বইয়ের তাক">
      {/* 4 Continuously Floating White Icon Chips */}
      <div className="hero-floating-chip c1" title="বিজ্ঞান ল্যাব ও পরীক্ষা">
        <Microscope size={26} strokeWidth={2.1} />
      </div>
      <div className="hero-floating-chip c2" title="ভিডিও ও শিক্ষকের লেকচার">
        <Play size={24} fill="currentColor" />
      </div>
      <div className="hero-floating-chip c3" title="৩ডি ইন্টারঅ্যাকটিভ মডেল">
        <Box size={26} strokeWidth={2.1} />
      </div>
      <div className="hero-floating-chip c4" title="কুইজ ও সৃজনশীল প্রশ্ন">
        <CheckSquare size={24} strokeWidth={2.2} />
      </div>

      {/* Books standing on wooden board */}
      <div className="hero-books-row">
        {SPINES.map((sp) => (
          <Link
            key={sp.title}
            href={sp.href}
            className={`hero-spine ${sp.tilted ? "tilted" : ""}`}
            style={{
              background: sp.bg,
              height: sp.h,
              animationDelay: sp.delay,
            }}
            title={`${sp.title} বই দেখো`}
          >
            <span style={{ width: 12, height: 3, borderRadius: 2, background: "rgba(255,255,255,0.45)" }} />
            <span className="hero-spine-text">{sp.title}</span>
            <span style={{ width: 8, height: 8, borderRadius: "50%", background: "rgba(255,255,255,0.35)" }} />
          </Link>
        ))}

        {/* Leaning Featured 3D Textbook Cover */}
        <Link
          href="/books/biggan-7"
          className="hero-feature-cover"
          title="সপ্তম শ্রেণি বিজ্ঞান বই খোলো"
        >
          <div>
            <div style={{ fontSize: 11.5, opacity: 0.88, fontWeight: 600 }}>সপ্তম শ্রেণি</div>
            <div style={{ fontSize: 22, fontWeight: 800, lineHeight: 1.2, marginTop: 4 }}>
              বিজ্ঞান
            </div>
            <span
              style={{
                display: "inline-block",
                marginTop: 6,
                fontSize: 11,
                padding: "2px 8px",
                borderRadius: 999,
                background: "#f59e0b",
                color: "#23201c",
                fontWeight: 800,
              }}
            >
              ৩ডি + ল্যাব
            </span>
          </div>
          <div style={{ fontSize: 11.5, opacity: 0.9, borderTop: "1px solid rgba(255,255,255,0.22)", paddingTop: 8 }}>
            বইটি খোলো →
          </div>
        </Link>
      </div>

      {/* Solid Wood Shelf Board */}
      <div className="wood-board" />

      <div style={{ textAlign: "center", marginTop: 14, fontSize: 13.5, color: "var(--ink-secondary)" }}>
        যেকোনো বইয়ে চাপ দিয়ে সরাসরি অধ্যায় ও ৩ডি ল্যাব খুলে দেখো
      </div>
    </div>
  );
}
