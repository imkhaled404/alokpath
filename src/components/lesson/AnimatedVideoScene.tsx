"use client";

import { useEffect, useState } from "react";
import { Pause, Play, RotateCcw, SkipBack, SkipForward, Sparkles } from "lucide-react";
import type { VideoSceneData } from "@/lib/types";
import { toBn } from "@/lib/bn";

interface Props {
  data: VideoSceneData;
}

function SceneArtwork({ sceneType, stepIndex }: { sceneType: VideoSceneData["scene_type"]; stepIndex: number }) {
  switch (sceneType) {
    case "mosquito_immunity":
      return (
        <svg viewBox="0 0 540 260" style={{ width: "100%", maxWidth: 540, height: "auto" }}>
          {/* Bloodstream tube */}
          <rect x="20" y="55" width="500" height="150" rx="75" fill="#4f1b24" stroke="#8c2f3e" strokeWidth="4" />
          <rect x="20" y="75" width="500" height="110" rx="55" fill="#6b2330" opacity="0.6" />
          {/* Red Blood Cells */}
          {[95, 220, 360, 455].map((x, idx) => (
            <ellipse
              key={x}
              cx={x + ((stepIndex * 18) % 40)}
              cy={115 + (idx % 2 === 0 ? -16 : 26)}
              rx="22"
              ry="13"
              fill="#d94848"
              stroke="#ff8787"
              strokeWidth="2"
              className="anim-float"
            />
          ))}
          {/* Virus particles */}
          {[0, 1, 2].map((i) => (
            <g
              key={i}
              transform={`translate(${stepIndex === 0 ? 150 + i * 32 : stepIndex === 1 ? 235 + i * 26 : 290 + i * 24}, ${128 + (i - 1) * 26})`}
            >
              <circle r="13" fill={stepIndex >= 2 ? "#59736b" : "#e59824"} stroke="#fff2cc" strokeWidth="2" />
              {[0, 60, 120, 180, 240, 300].map((deg) => (
                <line
                  key={deg}
                  x1="0"
                  y1="0"
                  x2={Math.cos((deg * Math.PI) / 180) * 19}
                  y2={Math.sin((deg * Math.PI) / 180) * 19}
                  stroke="#ffe082"
                  strokeWidth="2"
                />
              ))}
            </g>
          ))}
          {/* White Blood Cell Hero */}
          <g transform={`translate(${stepIndex === 0 ? 410 : stepIndex === 1 ? 330 : 285}, 130)`} className="anim-pulse">
            <circle r="34" fill="#e6f4ef" stroke="#2d9d78" strokeWidth="4" />
            <circle cx="-6" cy="-4" r="12" fill="#0f6e56" opacity="0.7" />
            <circle cx="10" cy="6" r="9" fill="#0f6e56" opacity="0.7" />
            <text x="0" y="54" textAnchor="middle" fill="#e6f4ef" fontSize="13" fontWeight="600">
              শ্বেত রক্তকণিকা (WBC)
            </text>
          </g>
          {/* Antibody Y shapes in step >= 2 */}
          {stepIndex >= 2 && (
            <g stroke="#7be0c3" strokeWidth="3.5" fill="none">
              <path d="M250 85 L262 100 L274 85 M262 100 L262 116" />
              <path d="M310 175 L322 160 L334 175 M322 160 L322 144" />
            </g>
          )}
          <text x="270" y="34" textAnchor="middle" fill="#f6c97a" fontSize="14" fontWeight="600">
            {stepIndex === 0
              ? "রক্তনালিতে জীবাণুর প্রবেশ"
              : stepIndex === 1
              ? "বিপদ সংকেত: শ্বেত রক্তকণিকার আগমন"
              : stepIndex === 2
              ? "অ্যান্টিবডির ঘেরাও ও ধ্বংস"
              : "রোগপ্রতিরোধ সফল ও স্মৃতি সংরক্ষণ"}
          </text>
        </svg>
      );

    case "solar_system":
      return (
        <svg viewBox="0 0 540 260" style={{ width: "100%", maxWidth: 540, height: "auto" }}>
          <ellipse cx="270" cy="135" rx="85" ry="38" fill="none" stroke="rgba(255,255,255,0.22)" strokeDasharray="4 4" />
          <ellipse cx="270" cy="135" rx="145" ry="64" fill="none" stroke="rgba(255,255,255,0.28)" />
          <ellipse cx="270" cy="135" rx="210" ry="92" fill="none" stroke="rgba(255,255,255,0.2)" strokeDasharray="5 5" />
          {/* Sun */}
          <circle cx="270" cy="135" r="34" fill="#f59e0b" className="anim-pulse" />
          <circle cx="270" cy="135" r="46" fill="#f59e0b" opacity="0.2" />
          <text x="270" y="140" textAnchor="middle" fill="#1a2421" fontSize="13" fontWeight="700">সূর্য</text>
          {/* Mercury */}
          <circle cx={270 + Math.cos(stepIndex * 1.4) * 85} cy={135 + Math.sin(stepIndex * 1.4) * 38} r="7" fill="#c2b8a3" />
          {/* Earth */}
          <g transform={`translate(${270 + Math.cos(stepIndex * 1.1 + 0.5) * 145}, ${135 + Math.sin(stepIndex * 1.1 + 0.5) * 64})`}>
            <circle r="15" fill="#2a7b9b" stroke="#9be7ff" strokeWidth="2" />
            <path d="M-6,-5 Q2,-9 7,-1 Q4,8 -5,6 Z" fill="#2d9d78" />
            <text x="0" y="30" textAnchor="middle" fill="#d4f2f5" fontSize="12" fontWeight="600">পৃথিবী</text>
          </g>
          {/* Saturn */}
          <g transform={`translate(${270 + Math.cos(stepIndex * 0.8 + 2.4) * 210}, ${135 + Math.sin(stepIndex * 0.8 + 2.4) * 92})`}>
            <ellipse rx="24" ry="7" fill="none" stroke="#f6c97a" strokeWidth="3" transform="rotate(-18)" />
            <circle r="13" fill="#d9822b" />
            <text x="0" y="28" textAnchor="middle" fill="#f6c97a" fontSize="12" fontWeight="600">শনি</text>
          </g>
        </svg>
      );

    case "ohms_law":
      return (
        <svg viewBox="0 0 540 260" style={{ width: "100%", maxWidth: 540, height: "auto" }}>
          <rect x="70" y="55" width="400" height="150" rx="22" fill="none" stroke="#7be0c3" strokeWidth="5" />
          {/* Battery */}
          <rect x="46" y="95" width="48" height="70" rx="8" fill="#c85a24" stroke="#ffe0b5" strokeWidth="2" />
          <text x="70" y="135" textAnchor="middle" fill="#fff" fontSize="14" fontWeight="700">১২V</text>
          {/* Resistor Zigzag */}
          <rect x="210" y="38" width="120" height="34" rx="8" fill="#182b25" />
          <polyline
            points="215,55 230,42 245,68 260,42 275,68 290,42 305,68 320,55"
            fill="none"
            stroke="#f6c97a"
            strokeWidth="4"
          />
          <text x="270" y="30" textAnchor="middle" fill="#f6c97a" fontSize="13" fontWeight="600">রোধ (R = ৪Ω)</text>
          {/* Bulb */}
          <circle cx="470" cy="130" r="28" fill={stepIndex >= 1 ? "#fbbf24" : "#85692b"} className="anim-pulse" />
          <text x="470" y="135" textAnchor="middle" fill="#1a2421" fontSize="13" fontWeight="700">বাল্ব</text>
          {/* Electrons */}
          {[0, 1, 2, 3, 4].map((i) => (
            <circle
              key={i}
              cx={110 + ((i * 75 + stepIndex * 36) % 340)}
              cy="205"
              r="7"
              fill="#38bdf8"
              stroke="#fff"
              strokeWidth="1.5"
            />
          ))}
          <text x="270" y="140" textAnchor="middle" fill="#fff7e6" fontSize="26" fontWeight="700">
            V = I × R
          </text>
          <text x="270" y="166" textAnchor="middle" fill="#9bd9c6" fontSize="14">
            তড়িৎ প্রবাহ I = ১২ ÷ ৪ = ৩ অ্যাম্পিয়ার
          </text>
        </svg>
      );

    case "photosynthesis":
      return (
        <svg viewBox="0 0 540 260" style={{ width: "100%", maxWidth: 540, height: "auto" }}>
          {/* Sun */}
          <circle cx="85" cy="65" r="32" fill="#f59e0b" className="anim-pulse" />
          <line x1="125" y1="82" x2="215" y2="120" stroke="#fde68a" strokeWidth="3" strokeDasharray="6 5" />
          <text x="155" y="75" fill="#fde68a" fontSize="13" fontWeight="600">সূর্যালোক</text>
          {/* Leaf */}
          <path
            d="M190,155 C215,75 335,65 385,130 C340,205 230,210 190,155 Z"
            fill="#15803d"
            stroke="#86efac"
            strokeWidth="3"
          />
          <line x1="195" y1="154" x2="365" y2="132" stroke="#bbf7d0" strokeWidth="3" />
          <text x="285" y="146" textAnchor="middle" fill="#ffffff" fontSize="15" fontWeight="700">
            ক্লোরোফিল (পাতা)
          </text>
          {/* CO2 in */}
          <text x="395" y="88" fill="#bfdbfe" fontSize="14" fontWeight="700">CO₂ প্রবেশ ↙</text>
          {/* H2O from bottom */}
          <text x="195" y="232" fill="#7dd3fc" fontSize="14" fontWeight="700">↑ মূল থেকে পানি (H₂O)</text>
          {/* O2 Bubbles out */}
          {[0, 1, 2].map((i) => (
            <g key={i} transform={`translate(${420 + i * 26}, ${145 - i * 22 - stepIndex * 6})`} className="anim-float">
              <circle r="14" fill="#0ea5e9" opacity="0.85" />
              <text x="0" y="5" textAnchor="middle" fill="#fff" fontSize="12" fontWeight="700">O₂</text>
            </g>
          ))}
        </svg>
      );

    case "prism_optics":
      return (
        <svg viewBox="0 0 540 260" style={{ width: "100%", maxWidth: 540, height: "auto" }}>
          {/* Incoming white beam */}
          <line x1="30" y1="148" x2="215" y2="122" stroke="#ffffff" strokeWidth="6" />
          <text x="95" y="118" fill="#fff" fontSize="13" fontWeight="600">সাদা আলো</text>
          {/* Glass Prism */}
          <polygon
            points="270,38 175,212 365,212"
            fill="rgba(186, 230, 253, 0.22)"
            stroke="#bae6fd"
            strokeWidth="3"
          />
          {/* Rainbow Spectrum */}
          {[
            { c: "#ef4444", y: 98, label: "লাল" },
            { c: "#f97316", y: 116, label: "কমলা" },
            { c: "#eab308", y: 134, label: "হলুদ" },
            { c: "#22c55e", y: 152, label: "সবুজ" },
            { c: "#3b82f6", y: 170, label: "নীল" },
            { c: "#8b5cf6", y: 188, label: "বেগুনি" },
          ].map((ray, i) => (
            <g key={ray.label} opacity={stepIndex >= 1 || i < 2 ? 1 : 0.3}>
              <line x1="215" y1="122" x2="322" y2={116 + i * 10} stroke={ray.c} strokeWidth="3.5" opacity="0.85" />
              <line x1="322" y1={116 + i * 10} x2="480" y2={ray.y} stroke={ray.c} strokeWidth="5" />
              <text x="492" y={ray.y + 4} fill={ray.c} fontSize="12" fontWeight="600">{ray.label}</text>
            </g>
          ))}
        </svg>
      );

    case "water_cycle":
      return (
        <svg viewBox="0 0 540 260" style={{ width: "100%", maxWidth: 540, height: "auto" }}>
          <circle cx="80" cy="60" r="28" fill="#f59e0b" className="anim-pulse" />
          {/* Cloud */}
          <g transform="translate(335, 62)" className="anim-float">
            <circle cx="0" cy="0" r="26" fill="#e2e8f0" />
            <circle cx="28" cy="-6" r="30" fill="#f1f5f9" />
            <circle cx="58" cy="2" r="24" fill="#cbd5e1" />
            <text x="28" y="6" textAnchor="middle" fill="#1e293b" fontSize="13" fontWeight="700">মেঘ (ঘনীভবন)</text>
          </g>
          {/* Rain drops */}
          {[330, 355, 380, 405].map((x) => (
            <line key={x} x1={x} y1="100" x2={x - 8} y2="165" stroke="#60a5fa" strokeWidth="3" strokeDasharray="8 6" />
          ))}
          {/* Vapor arrows */}
          {[140, 185, 230].map((x) => (
            <path key={x} d={`M${x},185 Q${x + 12},140 ${x},100`} fill="none" stroke="#fde68a" strokeWidth="3" strokeDasharray="5 4" />
          ))}
          <text x="185" y="145" textAnchor="middle" fill="#fde68a" fontSize="13" fontWeight="600">বাষ্পীভবন ↑</text>
          {/* River */}
          <rect x="20" y="192" width="500" height="52" rx="14" fill="#1d4ed8" opacity="0.85" />
          <text x="270" y="223" textAnchor="middle" fill="#eff6ff" fontSize="15" fontWeight="700">নদী, পুকুর ও সমুদ্রের পানি</text>
        </svg>
      );

    default:
      return (
        <svg viewBox="0 0 540 260" style={{ width: "100%", maxWidth: 540, height: "auto" }}>
          {/* Stylized Plant Cell / DNA / Geometry / Bengali Story Visual */}
          <rect x="115" y="34" width="310" height="192" rx="46" fill="#134e4a" stroke="#5eead4" strokeWidth="6" />
          <rect x="132" y="50" width="276" height="160" rx="34" fill="#115e59" stroke="#99f6e4" strokeWidth="2" strokeDasharray="6 4" />
          {/* Nucleus */}
          <circle cx="210" cy="115" r="34" fill="#c85a24" stroke="#fed7aa" strokeWidth="3" className="anim-pulse" />
          <text x="210" y="120" textAnchor="middle" fill="#fff" fontSize="12" fontWeight="700">কেন্দ্রবিন্দু</text>
          {/* Vacuole */}
          <ellipse cx="325" cy="138" rx="52" ry="38" fill="#0284c7" opacity="0.72" stroke="#bae6fd" strokeWidth="2" />
          <text x="325" y="143" textAnchor="middle" fill="#fff" fontSize="12" fontWeight="600">মূল অংশ</text>
          {/* Highlight Orbit dots */}
          {[0, 1, 2].map((i) => (
            <circle
              key={i}
              cx={175 + i * 92}
              cy={176 - (i % 2) * 18}
              r="14"
              fill={i === stepIndex % 3 ? "#f59e0b" : "#10b981"}
              className="anim-float"
            />
          ))}
        </svg>
      );
  }
}

export default function AnimatedVideoScene({ data }: Props) {
  const [stepIdx, setStepIdx] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [speed, setSpeed] = useState<1 | 1.5>(1);

  const steps = data.steps;
  const current = steps[stepIdx] ?? steps[0];

  useEffect(() => {
    if (!playing) return;
    const ms = Math.round(((current?.duration_sec ?? 5) * 1000) / speed);
    const timer = setTimeout(() => {
      if (stepIdx + 1 < steps.length) {
        setStepIdx((i) => i + 1);
      } else {
        setPlaying(false);
      }
    }, ms);
    return () => clearTimeout(timer);
  }, [playing, stepIdx, speed, steps.length, current?.duration_sec]);

  return (
    <div>
      <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", justifyContent: "space-between", gap: 10, marginBottom: 16 }}>
        <div>
          <h3 style={{ fontSize: 21 }}>{data.title_bn}</h3>
          <p style={{ margin: "2px 0 0", fontSize: 14, color: "var(--ink-muted)" }}>
            বাংলা উপশিরোনামসহ অ্যানিমেটেড দৃশ্য · মোট সময় {data.total_duration_label} · দৃশ্য {toBn(stepIdx + 1)}/{toBn(steps.length)}
          </p>
        </div>
        <button
          type="button"
          className="icon-btn"
          onClick={() => setSpeed((s) => (s === 1 ? 1.5 : 1))}
        >
          গতি: {speed === 1 ? "১x" : "১.৫x"}
        </button>
      </div>

      <div className="video-stage">
        <div className="video-canvas-area">
          <div style={{ position: "absolute", top: 14, left: 16 }}>
            <span className="duration-tag">{current.title_bn}</span>
          </div>
          <SceneArtwork sceneType={data.scene_type} stepIndex={stepIdx} />
        </div>

        <div className="video-subtitle-bar">
          <p className="video-subtitle-text">{current.subtitle_bn}</p>
          <p className="video-narration-text">{current.narration_bn}</p>
        </div>

        <div className="video-controls">
          <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
            <button
              type="button"
              className="btn btn-primary btn-sm"
              id="video-play-toggle"
              onClick={() => {
                if (!playing && stepIdx + 1 >= steps.length) {
                  setStepIdx(0);
                  setPlaying(true);
                } else {
                  setPlaying((p) => !p);
                }
              }}
            >
              {playing ? <Pause size={15} /> : <Play size={15} />}
              <span>{playing ? "বিরতি" : "অ্যানিমেশন চালাও"}</span>
            </button>
            <button
              type="button"
              className="icon-btn"
              style={{ height: 36, background: "#1b2d28", color: "#fff", borderColor: "#2d473f" }}
              onClick={() => setStepIdx((i) => Math.max(0, i - 1))}
              disabled={stepIdx === 0}
              aria-label="আগের দৃশ্য"
            >
              <SkipBack size={15} />
            </button>
            <button
              type="button"
              className="icon-btn"
              style={{ height: 36, background: "#1b2d28", color: "#fff", borderColor: "#2d473f" }}
              onClick={() => setStepIdx((i) => Math.min(steps.length - 1, i + 1))}
              disabled={stepIdx >= steps.length - 1}
              aria-label="পরের দৃশ্য"
            >
              <SkipForward size={15} />
            </button>
            <button
              type="button"
              className="icon-btn"
              style={{ height: 36, background: "#1b2d28", color: "#fff", borderColor: "#2d473f" }}
              onClick={() => {
                setStepIdx(0);
                setPlaying(true);
              }}
              aria-label="পুনরায় শুরু"
            >
              <RotateCcw size={14} />
            </button>
          </div>

          <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
            {steps.map((s, idx) => (
              <button
                key={s.title_bn}
                type="button"
                onClick={() => {
                  setStepIdx(idx);
                  setPlaying(false);
                }}
                style={{
                  padding: "6px 11px",
                  borderRadius: 8,
                  border: "1px solid rgba(255,255,255,0.16)",
                  background: idx === stepIdx ? "#d9822b" : "rgba(255,255,255,0.08)",
                  color: idx === stepIdx ? "#14221e" : "#dbe7e2",
                  fontSize: 12.5,
                  fontWeight: 600,
                  cursor: "pointer",
                }}
              >
                দৃশ্য {toBn(idx + 1)}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div
        style={{
          marginTop: 14,
          padding: "13px 16px",
          borderRadius: 12,
          background: "var(--brand-ochre-soft)",
          border: "1px solid #f0d7b5",
          display: "flex",
          alignItems: "center",
          gap: 10,
          fontSize: 14.5,
          color: "#6b3808",
        }}
      >
        <Sparkles size={17} color="#c85a24" style={{ flexShrink: 0 }} />
        <span>
          <strong>জেনে রাখো:</strong> {current.highlight_fact}
        </span>
      </div>
    </div>
  );
}
