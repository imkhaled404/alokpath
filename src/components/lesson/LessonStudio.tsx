"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import {
  BarChart3,
  BookOpen,
  Box,
  CheckCircle2,
  Clock,
  Film,
  Gamepad2,
  HelpCircle,
  Lock,
  Sparkles,
  Video,
} from "lucide-react";
import type { CommunityVideo, Lesson, UserSession } from "@/lib/types";
import { ageGroupLabel, toBn } from "@/lib/bn";
import AnimatedVideoScene from "./AnimatedVideoScene";
import ThreeDViewer from "./ThreeDViewer";
import InteractiveChart from "./InteractiveChart";
import InteractiveActivity from "./InteractiveActivity";
import QuizSection from "./QuizSection";
import TeacherLectureModal from "./TeacherLectureModal";
import ProtectedYouTubePlayer from "../ProtectedYouTubePlayer";

interface Props {
  lesson: Lesson;
  communityVideos: CommunityVideo[];
  user: UserSession | null;
  requireLogin: boolean;
  isLocked: boolean;
  initialCompleted: boolean;
}

export default function LessonStudio({
  lesson,
  communityVideos,
  user,
  requireLogin,
  isLocked,
  initialCompleted,
}: Props) {
  const [activeTab, setActiveTab] = useState<
    "video" | "3d" | "chart" | "activity" | "quiz" | "notes"
  >("video");
  const [selectedLectureIdx, setSelectedLectureIdx] = useState(0);
  const [completed, setCompleted] = useState(initialCompleted);
  const [saving, setSaving] = useState(false);
  const [quizScore, setQuizScore] = useState(0);
  const [saveMessage, setSaveMessage] = useState<string | null>(null);
  const [scrollPct, setScrollPct] = useState(12);

  useEffect(() => {
    const onScroll = () => {
      const h = document.documentElement.scrollHeight - window.innerHeight;
      if (h <= 0) {
        setScrollPct(100);
      } else {
        setScrollPct(Math.max(8, Math.min(100, Math.round((window.scrollY / h) * 100))));
      }
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const ageMeta = ageGroupLabel(lesson.age_group ?? "secondary");

  const markComplete = async (scoreOverride?: number) => {
    if (!user) {
      setSaveMessage("অগ্রগতি সংরক্ষণ করতে ড্যাশবোর্ডে ফ্রি অ্যাকাউন্টে লগইন করুন।");
      return;
    }
    setSaving(true);
    setSaveMessage(null);
    try {
      const res = await fetch("/api/progress", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          lessonId: lesson.id,
          completed: true,
          quizScore: scoreOverride ?? quizScore,
        }),
      });
      if (res.ok) {
        setCompleted(true);
        setSaveMessage("অভিনন্দন! এই পাঠের অগ্রগতি তোমার ড্যাশবোর্ডে সংরক্ষিত হয়েছে।");
      }
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="lesson-shell" data-age={lesson.age_group ?? "secondary"}>
      <div className="reading-progress-bar" style={{ width: `${scrollPct}%` }} aria-hidden="true" />
      <div className="container">
        {/* Breadcrumb */}
        <nav className="breadcrumb" aria-label="অবস্থান">
          <Link href="/">হোম</Link>
          <span>/</span>
          <Link href={`/books?grade=${lesson.grade_slug}`}>{lesson.grade_name_bn}</Link>
          <span>/</span>
          <Link href={`/books/${lesson.book_slug}`}>{lesson.book_title_bn}</Link>
          <span>/</span>
          <span style={{ color: "var(--ink-primary)", fontWeight: 600 }}>{lesson.title_bn}</span>
        </nav>

        {/* Lesson Header */}
        <div className="lesson-header-card">
          <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", justifyContent: "space-between", gap: 12, marginBottom: 12 }}>
            <div style={{ display: "flex", flexWrap: "wrap", gap: 8, alignItems: "center" }}>
              <span className="age-pill">
                <Sparkles size={13} />
                {ageMeta.badge}
              </span>
              <span className="badge badge-green">
                <Clock size={12} />
                {toBn(lesson.duration_minutes)} মিনিটের পাঠ
              </span>
              {lesson.is_free ? (
                <span className="badge badge-amber">ফ্রি পাঠ</span>
              ) : (
                <span className="badge badge-navy">প্রিমিয়াম পাঠ</span>
              )}
            </div>

            {!requireLogin && (
              <button
                type="button"
                id="mark-complete-btn"
                className={`btn btn-sm ${completed ? "btn-secondary" : "btn-primary"}`}
                disabled={saving}
                onClick={() => markComplete()}
              >
                <CheckCircle2 size={16} color={completed ? "#0F6E56" : "#fff"} />
                <span>{completed ? "পাঠ সম্পন্ন ✓" : saving ? "সংরক্ষণ হচ্ছে..." : "পাঠ শেষ হয়েছে চিহ্নিত করো"}</span>
              </button>
            )}
          </div>

          <h1 style={{ fontSize: "clamp(24px, 3.2vw, 34px)", marginBottom: 10 }}>
            {lesson.title_bn}
          </h1>
          <p style={{ margin: "0 0 12px", color: "var(--ink-secondary)", fontSize: 16 }}>
            {lesson.content.summary_bn}
          </p>
          <div style={{ fontSize: 13.5, color: "var(--ink-muted)" }}>
            <strong>পাঠ্যবই সংযোগ:</strong> {lesson.content.textbook_alignment_bn} · <em>{ageMeta.description}</em>
          </div>

          {saveMessage && (
            <div style={{ marginTop: 12, padding: "10px 14px", borderRadius: 10, background: "#e6f4ef", color: "#0a5240", fontSize: 14, fontWeight: 600 }}>
              {saveMessage}
            </div>
          )}
        </div>

        {/* Admin-controlled Student/Parent Login Gate */}
        {requireLogin ? (
          <div className="card card-pad" style={{ padding: "36px 24px", textAlign: "center" }}>
            <div
              style={{
                width: 60,
                height: 60,
                borderRadius: 18,
                background: "var(--brand-emerald-soft)",
                color: "var(--brand-emerald)",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                margin: "0 auto 16px",
              }}
            >
              <Lock size={28} />
            </div>
            <h2 style={{ fontSize: 25, marginBottom: 10 }}>
              পাঠটি পড়তে শিক্ষার্থী বা অভিভাবকের ফ্রি ইউজার আইডি তৈরি করুন
            </h2>
            <p style={{ maxWidth: 540, margin: "0 auto 24px", color: "var(--ink-secondary)", fontSize: 15.5 }}>
              মাত্র ১০ সেকেন্ডে আপনার মোবাইল নম্বর দিয়ে ফ্রি ইউজার আইডি (AP-2026-XXXX) খুললেই এই অধ্যায়ের অ্যানিমেশন, ৩ডি মডেল, ভার্চুয়াল ল্যাব, কুইজ ও আপনার শেখার অগ্রগতি ও বিলের তথ্য ড্যাশবোর্ডে সংরক্ষিত থাকবে।
            </p>
            <div style={{ display: "flex", justifyContent: "center", gap: 12, flexWrap: "wrap" }}>
              <Link
                href={`/auth?mode=register&next=${encodeURIComponent(`/lessons/${lesson.slug}`)}`}
                className="btn btn-primary"
              >
                ফ্রি ইউজার আইডি তৈরি করুন
              </Link>
              <Link
                href={`/auth?next=${encodeURIComponent(`/lessons/${lesson.slug}`)}`}
                className="btn btn-secondary"
              >
                আগে থেকেই আইডি আছে? লগইন করুন
              </Link>
            </div>
          </div>
        ) : isLocked ? (
          <div className="card" style={{ padding: 40, textAlign: "center" }}>
            <div
              style={{
                width: 60,
                height: 60,
                borderRadius: 18,
                background: "var(--brand-ochre-soft)",
                color: "var(--brand-amber)",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                margin: "0 auto 16px",
              }}
            >
              <Lock size={28} />
            </div>
            <h2 style={{ fontSize: 26, marginBottom: 10 }}>এই প্রিমিয়াম পাঠটি আনলক করো মাত্র ৳৩০/মাসে!</h2>
            <p style={{ maxWidth: 520, margin: "0 auto 24px", color: "var(--ink-secondary)" }}>
              বিকাশ, নগদ বা রকেটের মাধ্যমে সহজ প্রিপেইড পাস নিলে সব শ্রেণির ৩ডি মডেল, ভার্চুয়াল ল্যাব ও বোর্ড পরীক্ষার সৃজনশীল প্রশ্ন উন্মুক্ত হয়ে যাবে।
            </p>
            <div style={{ display: "flex", justifyContent: "center", gap: 12, flexWrap: "wrap" }}>
              <Link href="/pricing" className="btn btn-primary">
                প্রিপেইড প্ল্যান দেখুন (৳৩০ থেকে)
              </Link>
              <Link href={`/books/${lesson.book_slug}`} className="btn btn-secondary">
                বইয়ের সূচিপত্রে ফিরে যাও
              </Link>
            </div>
          </div>
        ) : (
          <>
            {/* 6-in-1 Studio Navigation Tabs */}
            <div className="studio-tabs" role="tablist" aria-label="পাঠের উপাদান">
              {[
                { key: "video", label: "১. ভিডিও-দৃশ্য", icon: Film },
                { key: "3d", label: "২. ৩ডি মডেল", icon: Box },
                { key: "chart", label: "৩. চার্ট ও চিত্র", icon: BarChart3 },
                { key: "activity", label: "৪. খেলা ও ল্যাব", icon: Gamepad2 },
                { key: "quiz", label: "৫. কুইজ ও সৃজনশীল", icon: HelpCircle },
                { key: "notes", label: "৬. বইয়ের মূল কথা", icon: BookOpen },
              ].map((t) => {
                const Icon = t.icon;
                return (
                  <button
                    key={t.key}
                    type="button"
                    role="tab"
                    id={`studio-tab-${t.key}`}
                    aria-selected={activeTab === t.key}
                    className={`studio-tab ${activeTab === t.key ? "active" : ""}`}
                    onClick={() => setActiveTab(t.key as typeof activeTab)}
                  >
                    <Icon size={16} />
                    <span>{t.label}</span>
                  </button>
                );
              })}
            </div>

            {/* Active Interactive Panel */}
            <div className="studio-panel">
              {activeTab === "video" && (
                <AnimatedVideoScene data={lesson.content.video_scene} />
              )}
              {activeTab === "3d" && (
                <ThreeDViewer data={lesson.content.model_3d} />
              )}
              {activeTab === "chart" && (
                <InteractiveChart data={lesson.content.chart} />
              )}
              {activeTab === "activity" && (
                <InteractiveActivity data={lesson.content.activity} />
              )}
              {activeTab === "quiz" && (
                <QuizSection
                  quizzes={lesson.content.quizzes}
                  onScoreChange={(score) => {
                    setQuizScore(score);
                    if (user && score >= 50) {
                      markComplete(score);
                    }
                  }}
                />
              )}
              {activeTab === "notes" && (
                <div>
                  <h3 style={{ fontSize: 22, marginBottom: 12 }}>
                    পাঠ্যবইয়ের মূল সংজ্ঞা ও মনে রাখার কথা
                  </h3>
                  <p style={{ color: "var(--ink-secondary)", marginBottom: 18 }}>
                    পরীক্ষার খাতায় অবশ্যই NCTB মূল পাঠ্যবইয়ের ভাষা ও পরিভাষা ব্যবহার করবে। এই অধ্যায়ের সবচেয়ে গুরুত্বপূর্ণ পয়েন্টগুলো এক নজরে:
                  </p>
                  <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
                    {lesson.content.key_points_bn.map((pt, i) => (
                      <div
                        key={i}
                        style={{
                          padding: "14px 18px",
                          borderRadius: 12,
                          background: "var(--bg-paper)",
                          border: "1px solid var(--border-soft)",
                          display: "flex",
                          gap: 12,
                          alignItems: "flex-start",
                        }}
                      >
                        <span
                          style={{
                            width: 26,
                            height: 26,
                            borderRadius: 8,
                            background: "var(--theme-accent)",
                            color: "#fff",
                            fontFamily: "var(--font-display)",
                            fontWeight: 700,
                            fontSize: 13.5,
                            display: "flex",
                            alignItems: "center",
                            justifyContent: "center",
                            flexShrink: 0,
                          }}
                        >
                          {toBn(i + 1)}
                        </span>
                        <span style={{ fontSize: 15.5 }}>{pt}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Approved Teacher Lecture Series for this lesson */}
            {communityVideos.length > 0 && (
              <div className="card card-pad" style={{ marginTop: 28 }}>
                <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", justifyContent: "space-between", gap: 10, marginBottom: 16 }}>
                  <div>
                    <span className="badge badge-green" style={{ marginBottom: 6 }}>
                      <Video size={12} /> শিক্ষকের ক্লাস লেকচার সিরিজ
                    </span>
                    <h3 style={{ fontSize: 21 }}>
                      এই পাঠের শিক্ষকের লেকচার ({toBn(communityVideos.length)}টি পর্ব)
                    </h3>
                  </div>

                  {communityVideos.length > 1 && (
                    <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
                      {communityVideos.map((cv, idx) => (
                        <button
                          key={cv.id}
                          type="button"
                          className={`btn btn-sm ${selectedLectureIdx === idx ? "btn-primary" : "btn-secondary"}`}
                          onClick={() => setSelectedLectureIdx(idx)}
                        >
                          পর্ব {toBn(cv.episode_number ?? idx + 1)}
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                <ProtectedYouTubePlayer video={communityVideos[selectedLectureIdx] ?? communityVideos[0]} />
              </div>
            )}

            {/* Teacher Lecture Upload / YouTube Series CTA */}
            <TeacherLectureModal
              lessonId={lesson.id}
              lessonTitle={lesson.title_bn}
              bookTitle={lesson.book_title_bn ?? ""}
              gradeName={lesson.grade_name_bn ?? ""}
            />
          </>
        )}
      </div>
    </div>
  );
}
