"use client";

import { useState } from "react";
import { BarChart3 } from "lucide-react";
import type { ChartData } from "@/lib/types";
import { toBn } from "@/lib/bn";

interface Props {
  data: ChartData;
}

export default function InteractiveChart({ data }: Props) {
  const [activeIdx, setActiveIdx] = useState<number>(0);
  const maxVal = Math.max(...data.points.map((p) => p.value), 1);
  const activePoint = data.points[activeIdx] ?? data.points[0];

  return (
    <div>
      <div style={{ marginBottom: 20 }}>
        <h3 style={{ fontSize: 21, marginBottom: 4 }}>{data.title_bn}</h3>
        <p style={{ margin: 0, fontSize: 14.5, color: "var(--ink-muted)" }}>{data.subtitle_bn}</p>
      </div>

      <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
        {data.points.map((pt, idx) => {
          const pct = Math.max(8, Math.round((pt.value / maxVal) * 100));
          const isSelected = idx === activeIdx;
          return (
            <button
              key={pt.label}
              type="button"
              onClick={() => setActiveIdx(idx)}
              style={{
                textAlign: "left",
                background: isSelected ? "var(--bg-paper)" : "transparent",
                border: isSelected ? "1px solid var(--border-strong)" : "1px solid transparent",
                borderRadius: 12,
                padding: "10px 14px",
                cursor: "pointer",
                transition: "background 0.16s, border-color 0.16s",
              }}
            >
              <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 6, fontSize: 15 }}>
                <strong style={{ color: "var(--ink-primary)" }}>{pt.label}</strong>
                <span style={{ fontFamily: "var(--font-display)", fontWeight: 700, color: pt.color ?? "var(--brand-emerald)" }}>
                  {toBn(pt.value)}
                  {data.unit_bn}
                </span>
              </div>
              <div
                style={{
                  width: "100%",
                  height: 16,
                  borderRadius: 999,
                  background: "var(--bg-warm)",
                  overflow: "hidden",
                }}
              >
                <div
                  style={{
                    width: `${pct}%`,
                    height: "100%",
                    borderRadius: 999,
                    background: pt.color ?? "var(--brand-emerald)",
                    transition: "width 0.45s cubic-bezier(0.22, 1, 0.36, 1)",
                  }}
                />
              </div>
            </button>
          );
        })}
      </div>

      {activePoint?.note_bn && (
        <div
          style={{
            marginTop: 18,
            padding: "14px 18px",
            borderRadius: 12,
            background: "var(--theme-accent-soft)",
            display: "flex",
            alignItems: "center",
            gap: 10,
            fontSize: 14.5,
          }}
        >
          <BarChart3 size={18} color="var(--theme-accent)" style={{ flexShrink: 0 }} />
          <span>
            <strong>{activePoint.label}:</strong> {activePoint.note_bn}
          </span>
        </div>
      )}

      <p
        style={{
          marginTop: 14,
          paddingTop: 14,
          borderTop: "1px solid var(--border-soft)",
          fontSize: 14.5,
          color: "var(--ink-secondary)",
        }}
      >
        <strong>মূল পর্যবেক্ষণ:</strong> {data.takeaway_bn}
      </p>
    </div>
  );
}
