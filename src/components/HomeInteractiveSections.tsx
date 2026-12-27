"use client";

import Link from "next/link";
import { useState } from "react";
import { ArrowRight, CheckCircle2, Play } from "lucide-react";
import type { Grade } from "@/lib/types";
import { toBn } from "@/lib/bn";
import StoryVideoModal, { PLATFORM_STORIES, type StoryItem } from "./StoryVideoModal";

interface Props {
  grades: Grade[];
}

export function HomeStorySection() {
  const [activeStory, setActiveStory] = useState<StoryItem | null>(null);

  return (
    <>
      <div className="story-grid">
        <article className="card card-hover story-card">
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

        <article className="card card-hover story-card">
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

export function HomeBookshelfSection({ grades }: Props) {
  const [stream, setStream] = useState<"all" | "general" | "technical" | "english_version">("all");

  return (
    <div>
      <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", justifyContent: "space-between", gap: 16, marginBottom: 24 }}>
        <div className="stream-tabs" role="tablist" aria-label="শিক্ষা মাধ্যম">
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
              className={`stream-tab ${stream === tab.key ? "active" : ""}`}
              onClick={() => setStream(tab.key as typeof stream)}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <Link href="/books" className="btn btn-secondary btn-sm">
          <span>পুরো বইয়ের তাক দেখো</span>
          <ArrowRight size={15} />
        </Link>
      </div>

      <div className="grades-grid">
        {grades.map((g) => (
          <Link
            key={g.slug}
            href={`/books?grade=${g.slug}${stream !== "all" ? `&stream=${stream}` : ""}`}
            className="card card-hover grade-box"
          >
            <div className="grade-box-top">
              <span
                className="grade-badge"
                style={{
                  background: `${g.accent_color}18`,
                  color: g.accent_color,
                }}
              >
                {g.short_label}
              </span>
              <span className="grade-ready-pill">
                {toBn(g.ready_lessons_count)}টি পাঠ প্রস্তুত
              </span>
            </div>
            <div>
              <h3>{g.name_bn}</h3>
              <div className="grade-box-meta">
                {toBn(g.book_count)}টি পাঠ্যবই ·{" "}
                {g.age_group === "primary"
                  ? "রঙিন খেলাঘর"
                  : g.age_group === "junior"
                  ? "বিজ্ঞান ল্যাব"
                  : "পরীক্ষা প্রস্তুতি"}
              </div>
            </div>
          </Link>
        ))}
      </div>
    </div>
  );
}

export function HomeParentsTeachersSection() {
  const [activeStory, setActiveStory] = useState<StoryItem | null>(null);

  return (
    <>
      <div className="split-feature">
        <div className="hero-art-frame">
          <img
            src="/images/parents-teachers.jpg"
            alt="অভিভাবক ও শিক্ষকদের জন্য — পাঠ্যবইয়ের সঙ্গে, বদলে নয়"
          />
          <div className="hero-art-caption">
            <span>অভিভাবক ও শিক্ষকদের নির্ভরযোগ্য সঙ্গী</span>
            <Link href="/parents-teachers" style={{ color: "var(--brand-emerald)", fontWeight: 600 }}>
              বিস্তারিত পড়ুন →
            </Link>
          </div>
        </div>

        <div>
          <span className="section-eyebrow">অভিভাবক ও শিক্ষকদের জন্য</span>
          <h2 className="section-title">পাঠ্যবইয়ের সঙ্গে, পাঠ্যবইয়ের বদলে নয়</h2>
          <p className="section-subtitle" style={{ marginBottom: 16 }}>
            প্রতিটি পাঠ জাতীয় শিক্ষাক্রম ও পাঠ্যপুস্তক বোর্ডের (NCTB) পাঠ্যবইয়ের অধ্যায় অনুসরণ করে তৈরি — সংজ্ঞা, উদাহরণ, কাজ ও অনুশীলনী বইয়ের মতোই। অ্যানিমেশন আর খেলা শুধু বোঝাটাকে সহজ করে। পরীক্ষার উত্তরে বইয়ের ভাষাই লিখতে উৎসাহ দিন।
          </p>

          <div className="trust-list">
            <div className="trust-item">
              <CheckCircle2 size={20} color="#0F6E56" />
              <span>শুরুতে কোনো লগইন বা টাকা লাগে না — এখনই পড়া শুরু</span>
            </div>
            <div className="trust-item">
              <CheckCircle2 size={20} color="#0F6E56" />
              <span>কম গতির মোবাইল নেটওয়ার্ক ও ছোট ফোনেও দ্রুত চলে</span>
            </div>
            <div className="trust-item">
              <CheckCircle2 size={20} color="#0F6E56" />
              <span>শিক্ষকদের রিভিউ হয়ে একের পর এক নতুন অধ্যায় যোগ হচ্ছে</span>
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
