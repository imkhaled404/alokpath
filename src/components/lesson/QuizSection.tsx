"use client";

import { useState } from "react";
import { CheckCircle2, Eye, HelpCircle, Lightbulb, XCircle } from "lucide-react";
import type { LessonContent } from "@/lib/types";
import { toBn } from "@/lib/bn";

interface Props {
  quizzes: LessonContent["quizzes"];
  onScoreChange?: (score: number) => void;
}

export default function QuizSection({ quizzes, onScoreChange }: Props) {
  const [tab, setTab] = useState<"mcq" | "short" | "creative">("mcq");
  const [selected, setSelected] = useState<Record<string, number>>({});
  const [hintsOpen, setHintsOpen] = useState<Record<string, boolean>>({});
  const [answersOpen, setAnswersOpen] = useState<Record<string, boolean>>({});

  const toggleHint = (id: string) =>
    setHintsOpen((prev) => ({ ...prev, [id]: !prev[id] }));
  const toggleAnswer = (id: string) =>
    setAnswersOpen((prev) => ({ ...prev, [id]: !prev[id] }));

  const handleSelectMcq = (qId: string, optionIdx: number) => {
    if (selected[qId] !== undefined) return;
    const next = { ...selected, [qId]: optionIdx };
    setSelected(next);

    const total = quizzes.mcq.length;
    if (total > 0 && onScoreChange) {
      let correct = 0;
      for (const q of quizzes.mcq) {
        if (next[q.id] === q.correct_index) correct++;
      }
      onScoreChange(Math.round((correct / total) * 100));
    }
  };

  const correctCount = quizzes.mcq.filter((q) => selected[q.id] === q.correct_index).length;
  const answeredCount = Object.keys(selected).length;

  return (
    <div>
      <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", justifyContent: "space-between", gap: 12, marginBottom: 20 }}>
        <div className="stream-tabs" style={{ marginBottom: 0 }}>
          <button
            type="button"
            className={`stream-tab ${tab === "mcq" ? "active" : ""}`}
            onClick={() => setTab("mcq")}
          >
            বহুনির্বাচনি ({toBn(quizzes.mcq.length)})
          </button>
          <button
            type="button"
            className={`stream-tab ${tab === "short" ? "active" : ""}`}
            onClick={() => setTab("short")}
          >
            সংক্ষিপ্ত প্রশ্ন ({toBn(quizzes.short.length)})
          </button>
          <button
            type="button"
            className={`stream-tab ${tab === "creative" ? "active" : ""}`}
            onClick={() => setTab("creative")}
          >
            সৃজনশীল (উদ্দীপক)
          </button>
        </div>

        {tab === "mcq" && answeredCount > 0 && (
          <span className="badge badge-green">
            সঠিক উত্তর: {toBn(correctCount)} / {toBn(quizzes.mcq.length)}
          </span>
        )}
      </div>

      {/* MCQ Tab */}
      {tab === "mcq" && (
        <div style={{ display: "flex", flexDirection: "column", gap: 22 }}>
          {quizzes.mcq.map((q, idx) => {
            const picked = selected[q.id];
            const isAnswered = picked !== undefined;
            return (
              <div
                key={q.id}
                style={{
                  padding: 20,
                  borderRadius: 14,
                  background: "var(--bg-paper)",
                  border: "1px solid var(--border-soft)",
                }}
              >
                <div style={{ fontWeight: 700, fontSize: 16.5, marginBottom: 14 }}>
                  {toBn(idx + 1)}। {q.question_bn}
                </div>

                <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 220px), 1fr))", gap: 10 }}>
                  {q.options.map((opt, optIdx) => {
                    let cls = "quiz-option";
                    if (isAnswered) {
                      if (optIdx === q.correct_index) cls += " correct";
                      else if (optIdx === picked) cls += " wrong";
                    }
                    const letters = ["ক", "খ", "গ", "ঘ"];
                    return (
                      <button
                        key={opt}
                        type="button"
                        className={cls}
                        onClick={() => handleSelectMcq(q.id, optIdx)}
                      >
                        <strong style={{ minWidth: 20 }}>{letters[optIdx]})</strong>
                        <span style={{ flex: 1 }}>{opt}</span>
                        {isAnswered && optIdx === q.correct_index && <CheckCircle2 size={17} color="#0F6E56" />}
                        {isAnswered && optIdx === picked && optIdx !== q.correct_index && <XCircle size={17} color="#c84032" />}
                      </button>
                    );
                  })}
                </div>

                <div style={{ marginTop: 12, display: "flex", flexWrap: "wrap", gap: 10 }}>
                  <button
                    type="button"
                    className="btn btn-ghost btn-sm"
                    onClick={() => toggleHint(q.id)}
                  >
                    <Lightbulb size={14} />
                    <span>{hintsOpen[q.id] ? "ইঙ্গিত লুকাও" : "উত্তরের ইঙ্গিত দেখো"}</span>
                  </button>
                </div>

                {hintsOpen[q.id] && (
                  <div style={{ marginTop: 8, padding: "10px 14px", borderRadius: 10, background: "var(--brand-ochre-soft)", fontSize: 14, color: "#6b3808" }}>
                    <strong>ইঙ্গিত:</strong> {q.hint_bn}
                  </div>
                )}

                {isAnswered && (
                  <div style={{ marginTop: 10, padding: "11px 14px", borderRadius: 10, background: "#e6f4ef", fontSize: 14.5, color: "#0a5240" }}>
                    <strong>ব্যাখ্যা:</strong> {q.explanation_bn}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Short Questions Tab */}
      {tab === "short" && (
        <div style={{ display: "flex", flexDirection: "column", gap: 18 }}>
          {quizzes.short.map((sq, idx) => (
            <div
              key={sq.id}
              style={{
                padding: 20,
                borderRadius: 14,
                background: "var(--bg-paper)",
                border: "1px solid var(--border-soft)",
              }}
            >
              <div style={{ fontWeight: 700, fontSize: 16.5, marginBottom: 12 }}>
                প্রশ্ন {toBn(idx + 1)}: {sq.question_bn}
              </div>
              <div style={{ display: "flex", flexWrap: "wrap", gap: 10 }}>
                <button type="button" className="btn btn-secondary btn-sm" onClick={() => toggleHint(sq.id)}>
                  <Lightbulb size={14} />
                  <span>{hintsOpen[sq.id] ? "ইঙ্গিত লুকাও" : "ইঙ্গিত দেখো"}</span>
                </button>
                <button type="button" className="btn btn-primary btn-sm" onClick={() => toggleAnswer(sq.id)}>
                  <Eye size={14} />
                  <span>{answersOpen[sq.id] ? "উত্তর লুকাও" : "পাঠ্যবইয়ের নমুনা উত্তর"}</span>
                </button>
              </div>
              {hintsOpen[sq.id] && (
                <div style={{ marginTop: 12, padding: "10px 14px", borderRadius: 10, background: "var(--brand-ochre-soft)", fontSize: 14 }}>
                  <strong>ইঙ্গিত:</strong> {sq.hint_bn}
                </div>
              )}
              {answersOpen[sq.id] && (
                <div style={{ marginTop: 12, padding: "14px 16px", borderRadius: 10, background: "#fff", border: "1px solid var(--border-soft)", fontSize: 15 }}>
                  <strong style={{ color: "var(--brand-emerald)", display: "block", marginBottom: 4 }}>নমুনা উত্তর:</strong>
                  {sq.answer_bn}
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {/* Creative Question (সৃজনশীল) Tab */}
      {tab === "creative" && (
        <div>
          <div
            style={{
              padding: 22,
              borderRadius: 14,
              background: "var(--theme-accent-soft)",
              border: "1px solid var(--border-soft)",
              marginBottom: 18,
            }}
          >
            <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 8, fontWeight: 700, color: "var(--theme-accent)" }}>
              <HelpCircle size={18} />
              <span>উদ্দীপক (বোর্ড পরীক্ষা মানদণ্ড — ১০ নম্বর)</span>
            </div>
            <p style={{ margin: 0, fontSize: 16, lineHeight: 1.75 }}>{quizzes.creative.stem_bn}</p>
          </div>

          <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
            {quizzes.creative.parts.map((part) => {
              const key = `cq-${part.label}`;
              return (
                <div
                  key={part.label}
                  style={{
                    padding: 18,
                    borderRadius: 14,
                    background: "var(--bg-paper)",
                    border: "1px solid var(--border-soft)",
                  }}
                >
                  <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", gap: 12, marginBottom: 10 }}>
                    <strong style={{ fontSize: 16 }}>
                      ({part.label}) {part.question_bn}
                    </strong>
                    <span className="badge badge-navy" style={{ flexShrink: 0 }}>
                      নম্বর: {toBn(part.marks)}
                    </span>
                  </div>
                  <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
                    <button type="button" className="btn btn-secondary btn-sm" onClick={() => toggleHint(key)}>
                      <Lightbulb size={14} />
                      <span>ইঙ্গিত</span>
                    </button>
                    <button type="button" className="btn btn-primary btn-sm" onClick={() => toggleAnswer(key)}>
                      <Eye size={14} />
                      <span>{answersOpen[key] ? "উত্তর লুকাও" : "নমুনা উত্তর দেখো"}</span>
                    </button>
                  </div>
                  {hintsOpen[key] && (
                    <div style={{ marginTop: 10, padding: "10px 14px", borderRadius: 10, background: "var(--brand-ochre-soft)", fontSize: 14 }}>
                      <strong>ইঙ্গিত:</strong> {part.hint_bn}
                    </div>
                  )}
                  {answersOpen[key] && (
                    <div style={{ marginTop: 10, padding: "12px 15px", borderRadius: 10, background: "#fff", border: "1px solid var(--border-soft)", fontSize: 15 }}>
                      {part.answer_bn}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
