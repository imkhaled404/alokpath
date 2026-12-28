"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { ArrowLeft, ArrowRight, CheckCircle2, Play } from "lucide-react";
import type { Book, Grade } from "@/lib/types";
import { toBn } from "@/lib/bn";
import StoryVideoModal, { PLATFORM_STORIES, type StoryItem } from "./StoryVideoModal";

interface ShelfProps {
  grades: Grade[];
  books: Book[];
}

const MINI_SPINE_COLORS = ["#be123c", "#0f766e", "#f59e0b", "#1e466e", "#7b5cff"];

export function HomeStorySection() {
  const [activeStory, setActiveStory] = useState<StoryItem | null>(null);

  return (
    <>
      <div className="story-grid">
        <article className="card card-hover story-card" data-reveal>
          <div className="story-thumb">
            <img src="/images/story-maya.jpg" alt="যে জানালায় আলো জ্বলে — মায়ার গল্প" />
            <div className="story-play-overlay">
              <button
                type="button"
                id="play-maya-story"
                className="play-pill"
                onClick={() => setActiveStory(PLATFORM_STORIES.maya)}
              >
                <Play size={15} fill="currentColor" />
                <span>ভিডিওটি দেখো</span>
              </button>
              <span className="duration-tag">৫:৪১</span>
            </div>
          </div>
          <div className="story-body">
            <div className="story-kicker">আমাদের গল্প</div>
            <h3 className="story-title">যে জানালায় আলো জ্বলে</h3>
            <p className="story-desc">
              রাত এগারোটা। পুরো গ্রাম ঘুমিয়ে গেছে, শুধু একটা জানালায় আলো। মায়ার পাশে বসে বুঝিয়ে দেওয়ার কেউ নেই। এই গল্পটা মায়ার — আর হয়তো তোমার চেনা কারও।
            </p>
          </div>
        </article>

        <article className="card card-hover story-card" data-reveal>
          <div className="story-thumb">
            <img src="/images/story-niloy.jpg" alt="কীভাবে শিখবে: পাঁচটি সহজ উপায়" />
            <div className="story-play-overlay">
              <button
                type="button"
                id="play-niloy-story"
                className="play-pill"
                onClick={() => setActiveStory(PLATFORM_STORIES.niloy)}
              >
                <Play size={15} fill="currentColor" />
                <span>ভিডিওটি দেখো</span>
              </button>
              <span className="duration-tag">৬:০৫</span>
            </div>
          </div>
          <div className="story-body">
            <div className="story-kicker">কীভাবে শিখবে</div>
            <h3 className="story-title">কীভাবে শিখবে: পাঁচটি সহজ উপায়</h3>
            <p className="story-desc">
              “আমাকে দিয়ে হবে না” বলে খাতা ছুড়ে ফেলেছিল নিলয়। তারপর দাদির কাঁথার ফোঁড় দেখে সে শিখল — ধাপে ধাপে কীভাবে যেকোনো অধ্যায় আয়ত্ত করতে হয়।
            </p>
          </div>
        </article>
      </div>

      <StoryVideoModal story={activeStory} onClose={() => setActiveStory(null)} />
    </>
  );
}

export function HomeBookshelfSection({ grades, books }: ShelfProps) {
  const [stream, setStream] = useState<"all" | "general" | "technical" | "english_version">("all");
  const [selectedGradeSlug, setSelectedGradeSlug] = useState<string | null>(null);

  const selectedGrade = grades.find((g) => g.slug === selectedGradeSlug) ?? null;

  const filteredBooks = useMemo(() => {
    return books.filter((b) => {
      if (selectedGradeSlug && b.grade_slug !== selectedGradeSlug) return false;
      if (stream !== "all" && b.stream !== stream) return false;
      return true;
    });
  }, [books, selectedGradeSlug, stream]);

  return (
    <div>
      {/* Wooden Shelf Header Bar with Breadcrumbs & Stream Tabs */}
      <div
        style={{
          display: "flex",
          flexWrap: "wrap",
          alignItems: "center",
          justifyContent: "space-between",
          gap: 14,
          marginBottom: 28,
        }}
      >
        <div className="shelf-tabs" role="tablist" aria-label="শিক্ষা মাধ্যম">
          {[
            { key: "all", label: "সব শ্রেণি (১ম–১২শ)" },
            { key: "general", label: "সাধারণ বাংলা মাধ্যম" },
            { key: "technical", label: "কারিগরি স্তর" },
            { key: "english_version", label: "English Version" },
          ].map((tab) => (
            <button
              key={tab.key}
              type="button"
              role="tab"
              aria-selected={stream === tab.key}
              className={`shelf-tab ${stream === tab.key ? "active" : ""}`}
              onClick={() => setStream(tab.key as typeof stream)}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
          {selectedGrade ? (
            <button
              type="button"
              id="shelf-back-all-grades"
              className="btn btn-amber btn-sm"
              onClick={() => setSelectedGradeSlug(null)}
            >
              <ArrowLeft size={15} />
              <span>সব শ্রেণি</span>
            </button>
          ) : null}
          <Link
            href="/books"
            className="btn btn-secondary btn-sm"
            style={{ background: "rgba(255,255,255,0.12)", color: "#ffe7bf", borderColor: "rgba(255,231,191,0.28)" }}
          >
            <span>পুরো বইয়ের তাক</span>
            <ArrowRight size={15} />
          </Link>
        </div>
      </div>

      {/* Inside Selected Grade View (Seamless animated transition on wooden wall) */}
      {selectedGrade ? (
        <div>
          <div style={{ marginBottom: 20, display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
            <span className="ready-pulse-badge" style={{ margin: 0 }}>
              সব শ্রেণি › {selectedGrade.name_bn}
            </span>
            <span style={{ color: "#f3e0be", fontSize: 15 }}>
              বইয়ের প্রচ্ছদে চাপ দিলেই ২-পাতার খোলা সূচিপত্র খুলে যাবে
            </span>
          </div>

          {filteredBooks.length === 0 ? (
            <div
              style={{
                padding: 32,
                borderRadius: 16,
                background: "rgba(255,255,255,0.08)",
                textAlign: "center",
                color: "#ffe7bf",
              }}
            >
              <p style={{ margin: "0 0 14px" }}>এই মাধ্যমে {selectedGrade.name_bn}-র বই এখনো যুক্ত হয়নি।</p>
              <button type="button" className="btn btn-amber btn-sm" onClick={() => setStream("all")}>
                সব মাধ্যম দেখো
              </button>
            </div>
          ) : (
            <div className="wood-books-shelf-grid">
              {filteredBooks.map((book, idx) => (
                <Link
                  key={book.id}
                  href={`/books/${book.slug}`}
                  className="wood-book-item"
                  style={{ animationDelay: `${idx * 0.06}s` }}
                >
                  <span className="ready-pulse-badge" style={{ animation: "none" }}>
                    {toBn(book.chapter_count)}টি অধ্যায় · {toBn(book.lesson_count)} পাঠ
                  </span>
                  <div
                    className="book-cover"
                    style={{
                      background: `linear-gradient(145deg, ${book.cover_bg} 0%, #162420 125%)`,
                      minHeight: 220,
                      textAlign: "left",
                    }}
                  >
                    <div>
                      <div className="book-cover-grade">{book.grade_name_bn}</div>
                      <div className="book-cover-title" style={{ fontSize: 18 }}>
                        {book.title_bn}
                      </div>
                      <span className="book-cover-subject">{book.subject_bn}</span>
                    </div>
                    <div className="book-cover-footer">
                      <span>খোলো →</span>
                    </div>
                  </div>
                  <div className="slot-wood-ledge" />
                  <span style={{ marginTop: 8, fontSize: 14, fontWeight: 700, color: "#ffe7bf" }}>
                    {book.title_bn}
                  </span>
                </Link>
              ))}
            </div>
          )}
        </div>
      ) : (
        /* 10 Class Boxes on Wooden Shelves with Popping Spines & Brass Nameplates */
        <div className="wood-grades-grid">
          {grades.map((g, idx) => (
            <button
              key={g.slug}
              type="button"
              id={`wood-grade-${g.slug}`}
              className="wood-class-slot"
              onClick={() => setSelectedGradeSlug(g.slug)}
              data-reveal
            >
              <span className="ready-pulse-badge">
                {toBn(g.ready_lessons_count)}টি পাঠ প্রস্তুত
              </span>

              <div className="mini-spines-set" aria-hidden="true">
                {[0, 1, 2, 3, 4].map((sIdx) => (
                  <span
                    key={sIdx}
                    className="mini-spine"
                    style={{
                      height: 46 + ((idx + sIdx * 7) % 28),
                      background: MINI_SPINE_COLORS[(idx + sIdx) % MINI_SPINE_COLORS.length],
                      transform: sIdx === 4 ? "rotate(-8deg)" : undefined,
                    }}
                  />
                ))}
              </div>

              <div className="brass-plate">
                <div className="brass-plate-title">{g.name_bn}</div>
                <div className="brass-plate-meta">{toBn(g.book_count)}টি পাঠ্যবই</div>
              </div>

              <div className="slot-wood-ledge" />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

export function HomeParentsTeachersSection() {
  const [activeStory, setActiveStory] = useState<StoryItem | null>(null);

  return (
    <>
      <div className="split-feature">
        <div className="hero-art-frame" data-reveal>
          <img
            src="/images/parents-teachers.jpg"
            alt="অভিভাবক ও শিক্ষকদের জন্য — পাঠ্যবইয়ের সঙ্গে, বদলে নয়"
          />
          <div className="hero-art-caption">
            <span>অভিভাবক ও শিক্ষকদের নির্ভরযোগ্য সঙ্গী</span>
            <Link href="/parents-teachers" style={{ color: "var(--brand-emerald)", fontWeight: 700 }}>
              বিস্তারিত পড়ুন →
            </Link>
          </div>
        </div>

        <div data-reveal>
          <span className="section-eyebrow">অভিভাবক ও শিক্ষকদের জন্য</span>
          <h2 className="section-title">পাঠ্যবইয়ের সঙ্গে, পাঠ্যবইয়ের বদলে নয়</h2>
          <p className="section-subtitle" style={{ marginBottom: 16 }}>
            প্রতিটি পাঠ জাতীয় শিক্ষাক্রম ও পাঠ্যপুস্তক বোর্ডের (NCTB) পাঠ্যবইয়ের অধ্যায় অনুসরণ করে তৈরি — সংজ্ঞা, উদাহরণ, কাজ ও অনুশীলনী বইয়ের মতোই। অ্যানিমেশন আর খেলা শুধু বোঝাটাকে সহজ করে। পরীক্ষার উত্তরে বইয়ের ভাষাই লিখতে উৎসাহ দিন।
          </p>

          <div className="trust-list">
            <div className="trust-item">
              <CheckCircle2 size={20} color="#0f766e" />
              <span>ফ্রি শিক্ষার্থী/অভিভাবক ইউজার আইডি ও স্বচ্ছ বিলের রসিদ</span>
            </div>
            <div className="trust-item">
              <CheckCircle2 size={20} color="#0f766e" />
              <span>কম গতির মোবাইল নেটওয়ার্ক ও ছোট ফোনেও দ্রুত চলে</span>
            </div>
            <div className="trust-item">
              <CheckCircle2 size={20} color="#0f766e" />
              <span>অভিজ্ঞ শিক্ষকদের লেকচার সিরিজ ও নতুন অধ্যায় নিয়মিত যোগ হচ্ছে</span>
            </div>
          </div>

          <div style={{ display: "flex", flexWrap: "wrap", gap: 12 }}>
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={() => setActiveStory(PLATFORM_STORIES.parents)}
            >
              <Play size={14} />
              <span>৫:৪৪ · অভিভাবকদের গল্প</span>
            </button>
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={() => setActiveStory(PLATFORM_STORIES.teachers)}
            >
              <Play size={14} />
              <span>৬:৩৩ · শিক্ষকদের গল্প</span>
            </button>
          </div>
        </div>
      </div>

      <StoryVideoModal story={activeStory} onClose={() => setActiveStory(null)} />
    </>
  );
}
