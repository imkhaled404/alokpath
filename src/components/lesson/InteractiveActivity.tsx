"use client";

import { useMemo, useState } from "react";
import { CheckCircle2, RotateCcw, Sparkles } from "lucide-react";
import type { ActivityData, ActivityMatchPair } from "@/lib/types";
import { toBn } from "@/lib/bn";

interface Props {
  data: ActivityData;
}

function MatchPairsGame({ pairs }: { pairs: ActivityMatchPair[] }) {
  const shuffledRight = useMemo(() => {
    const items = pairs.map((p, idx) => ({ text: p.right, pairIdx: idx }));
    // Deterministic clean shuffle so SSR and client match identically
    return [...items].sort((a, b) => a.text.localeCompare(b.text));
  }, [pairs]);

  const [selectedLeft, setSelectedLeft] = useState<number | null>(null);
  const [matched, setMatched] = useState<number[]>([]);
  const [wrongFlash, setWrongFlash] = useState<number | null>(null);

  const handleRightClick = (pairIdx: number) => {
    if (selectedLeft === null || matched.includes(pairIdx)) return;
    if (selectedLeft === pairIdx) {
      setMatched((m) => [...m, pairIdx]);
      setSelectedLeft(null);
    } else {
      setWrongFlash(pairIdx);
      setTimeout(() => setWrongFlash(null), 600);
    }
  };

  const allDone = matched.length === pairs.length;

  return (
    <div>
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16 }}>
        <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
          <div style={{ fontSize: 13, fontWeight: 700, color: "var(--ink-muted)" }}>বাম দিক থেকে বেছে নাও</div>
          {pairs.map((p, idx) => {
            const isMatched = matched.includes(idx);
            const isSelected = selectedLeft === idx;
            return (
              <button
                key={p.left}
                type="button"
                disabled={isMatched}
                onClick={() => setSelectedLeft(idx)}
                className={`quiz-option ${isMatched ? "correct" : ""}`}
                style={{
                  borderColor: isSelected ? "var(--brand-amber)" : undefined,
                  background: isSelected ? "var(--brand-ochre-soft)" : undefined,
                  opacity: isMatched ? 0.78 : 1,
                }}
              >
                {isMatched && <CheckCircle2 size={16} color="#0F6E56" />}
                <span>{p.left}</span>
              </button>
            );
          })}
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
          <div style={{ fontSize: 13, fontWeight: 700, color: "var(--ink-muted)" }}>ডান দিকের সঠিক জোড়া</div>
          {shuffledRight.map((item) => {
            const isMatched = matched.includes(item.pairIdx);
            const isWrong = wrongFlash === item.pairIdx;
            return (
              <button
                key={item.text}
                type="button"
                disabled={isMatched}
                onClick={() => handleRightClick(item.pairIdx)}
                className={`quiz-option ${isMatched ? "correct" : isWrong ? "wrong" : ""}`}
              >
                {isMatched && <CheckCircle2 size={16} color="#0F6E56" />}
                <span>{item.text}</span>
              </button>
            );
          })}
        </div>
      </div>

      <div style={{ marginTop: 18, display: "flex", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: 12 }}>
        <span style={{ fontSize: 14.5, fontWeight: 600, color: allDone ? "#0F6E56" : "var(--ink-secondary)" }}>
          {allDone
            ? "দারুণ! সব জোড়া নিখুঁতভাবে মিলিয়ে ফেলেছ!"
            : `মিলেছে: ${toBn(matched.length)} / ${toBn(pairs.length)}`}
        </span>
        <button
          type="button"
          className="btn btn-secondary btn-sm"
          onClick={() => {
            setMatched([]);
            setSelectedLeft(null);
          }}
        >
          <RotateCcw size={14} />
          <span>আবার খেলো</span>
        </button>
      </div>
    </div>
  );
}

export default function InteractiveActivity({ data }: Props) {
  const slider = data.slider;
  const [p1, setP1] = useState(slider?.param1_default ?? 10);
  const [p2, setP2] = useState(slider?.param2_default ?? 5);

  const computed = useMemo(() => {
    if (!slider) return { main: "0", extra: "" };
    switch (slider.formula_kind) {
      case "ohms_law": {
        const current = p1 / p2;
        const power = p1 * current;
        return {
          main: current.toFixed(2),
          extra: `বৈদ্যুতিক ক্ষমতা (P = VI) = ${toBn(power.toFixed(1))} ওয়াট`,
          intensity: Math.min(1, current / 8),
        };
      }
      case "photosynthesis": {
        const rate = Math.round((p1 * p2) / 160);
        return {
          main: String(rate),
          extra: p1 === 0 ? "অন্ধকারে সালোকসংশ্লেষণ বন্ধ আছে!" : "সবুজ পাতা দ্রুত অক্সিজেন তৈরি করছে",
          intensity: Math.min(1, rate / 55),
        };
      }
      case "fraction_pie": {
        const num = Math.min(p1, p2);
        const pct = Math.round((num / p2) * 100);
        return {
          main: String(pct),
          extra: `ভগ্নাংশ = ${toBn(num)}/${toBn(p2)}`,
          intensity: num / p2,
        };
      }
      case "triangle_area": {
        const area = 0.5 * p1 * p2;
        return {
          main: area.toFixed(1),
          extra: `সূত্র: ½ × ${toBn(p1)} × ${toBn(p2)} = ${toBn(area.toFixed(1))} বর্গ সেমি`,
          intensity: Math.min(1, area / 240),
        };
      }
      case "newton_force": {
        const force = p1 * p2;
        return {
          main: String(force),
          extra: `সূত্র: F = m × a = ${toBn(p1)} × ${toBn(p2)} = ${toBn(force)} নিউটন`,
          intensity: Math.min(1, force / 600),
        };
      }
    }
  }, [slider, p1, p2]);

  return (
    <div>
      <div style={{ marginBottom: 18 }}>
        <h3 style={{ fontSize: 21, marginBottom: 4 }}>{data.title_bn}</h3>
        <p style={{ margin: 0, fontSize: 14.5, color: "var(--ink-muted)" }}>{data.instruction_bn}</p>
      </div>

      {data.kind === "match_pairs" && data.pairs && <MatchPairsGame pairs={data.pairs} />}

      {data.kind === "slider_lab" && slider && (
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 24, alignItems: "center" }}>
          <div>
            <div className="form-group">
              <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 4 }}>
                <label className="form-label" htmlFor="lab-slider-1">
                  {slider.param1_label}
                </label>
                <strong style={{ color: "var(--brand-emerald)" }}>
                  {toBn(p1)} {slider.param1_unit}
                </strong>
              </div>
              <input
                id="lab-slider-1"
                type="range"
                min={slider.param1_min}
                max={slider.param1_max}
                value={p1}
                onChange={(e) => setP1(Number(e.target.value))}
                style={{ width: "100%", accentColor: "var(--theme-accent)" }}
              />
            </div>

            <div className="form-group">
              <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 4 }}>
                <label className="form-label" htmlFor="lab-slider-2">
                  {slider.param2_label}
                </label>
                <strong style={{ color: "var(--brand-amber)" }}>
                  {toBn(p2)} {slider.param2_unit}
                </strong>
              </div>
              <input
                id="lab-slider-2"
                type="range"
                min={slider.param2_min}
                max={slider.param2_max}
                value={p2}
                onChange={(e) => setP2(Number(e.target.value))}
                style={{ width: "100%", accentColor: "#c85a24" }}
              />
            </div>

            <div
              style={{
                padding: "14px 16px",
                borderRadius: 12,
                background: "var(--brand-ochre-soft)",
                fontSize: 14,
                color: "#6b3808",
                display: "flex",
                gap: 8,
              }}
            >
              <Sparkles size={16} color="#c85a24" style={{ flexShrink: 0, marginTop: 2 }} />
              <span>{slider.insight_bn}</span>
            </div>
          </div>

          <div
            style={{
              padding: 24,
              borderRadius: 16,
              background: "#162621",
              color: "#fff",
              textAlign: "center",
            }}
          >
            {slider.formula_kind === "fraction_pie" ? (
              <svg viewBox="0 0 140 140" width="130" height="130" style={{ margin: "0 auto 10px" }}>
                <circle cx="70" cy="70" r="56" fill="#233a33" stroke="#7be0c3" strokeWidth="2" />
                {Array.from({ length: p2 }).map((_, i) => {
                  const a1 = (i / p2) * Math.PI * 2 - Math.PI / 2;
                  const a2 = ((i + 1) / p2) * Math.PI * 2 - Math.PI / 2;
                  const x1 = 70 + Math.cos(a1) * 56;
                  const y1 = 70 + Math.sin(a1) * 56;
                  const x2 = 70 + Math.cos(a2) * 56;
                  const y2 = 70 + Math.sin(a2) * 56;
                  const large = 1 / p2 > 0.5 ? 1 : 0;
                  const filled = i < Math.min(p1, p2);
                  return (
                    <path
                      key={i}
                      d={`M70,70 L${x1},${y1} A56,56 0 ${large},1 ${x2},${y2} Z`}
                      fill={filled ? "#d9822b" : "#1f352e"}
                      stroke="#162621"
                      strokeWidth="2"
                    />
                  );
                })}
              </svg>
            ) : (
              <div
                style={{
                  width: 96,
                  height: 96,
                  borderRadius: "50%",
                  margin: "0 auto 14px",
                  background: `radial-gradient(circle, rgba(251,191,36,${0.25 + (computed.intensity ?? 0.5) * 0.75}) 0%, rgba(15,110,86,0.3) 72%)`,
                  border: "2px solid rgba(255,255,255,0.22)",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  fontFamily: "var(--font-display)",
                  fontSize: 22,
                  fontWeight: 700,
                }}
              >
                {toBn(computed.main)}
              </div>
            )}

            <div style={{ fontSize: 13.5, color: "#9ebbb1", marginBottom: 4 }}>
              {slider.output_label}
            </div>
            <div style={{ fontFamily: "var(--font-display)", fontSize: 32, fontWeight: 700, color: "#f6c97a" }}>
              {toBn(computed.main)}
              {slider.output_unit}
            </div>
            <div style={{ fontSize: 13.5, color: "#cfe3dc", marginTop: 6 }}>{computed.extra}</div>
          </div>
        </div>
      )}
    </div>
  );
}
