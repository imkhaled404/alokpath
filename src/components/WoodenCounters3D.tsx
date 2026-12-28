"use client";

import { useState } from "react";
import { toBn } from "@/lib/bn";

interface CounterItem {
  value: number | string;
  label: string;
}

interface Props {
  items: CounterItem[];
}

export default function WoodenCounters3D({ items }: Props) {
  const [tilt, setTilt] = useState({ rx: -4, ry: 0 });

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = (e.clientX - rect.left) / rect.width - 0.5;
    const y = (e.clientY - rect.top) / rect.height - 0.5;
    setTilt({
      rx: Math.max(-12, Math.min(8, -4 - y * 10)),
      ry: Math.max(-10, Math.min(10, x * 12)),
    });
  };

  return (
    <section className="counts-sec">
      <div className="container">
        <div style={{ textAlign: "center", maxWidth: 640, margin: "0 auto 38px" }} data-reveal>
          <span
            style={{
              display: "inline-block",
              fontSize: 13.5,
              fontWeight: 700,
              color: "#ffd58a",
              marginBottom: 8,
            }}
          >
            লাইভ প্ল্যাটফর্ম পরিসংখ্যান
          </span>
          <h2 style={{ color: "#ffffff", fontSize: "clamp(24px, 3.4vw, 36px)", marginBottom: 8 }}>
            এক নজরে আলোকপাঠের জীবন্ত লাইব্রেরি
          </h2>
          <p style={{ margin: 0, color: "#cce6e3", fontSize: 16 }}>
            মাউস নড়াচড়া করে দেখো — প্রতিদিন নতুন অধ্যায়, ৩ডি মডেল ও শিক্ষকের লেকচার যুক্ত হচ্ছে।
          </p>
        </div>

        <div
          className="counts-stage"
          onMouseMove={handleMouseMove}
          onMouseLeave={() => setTilt({ rx: -4, ry: 0 })}
        >
          <div
            className="counts-grid-3d"
            style={{
              transform: `rotateX(${tilt.rx}deg) rotateY(${tilt.ry}deg)`,
            }}
          >
            {items.map((item, idx) => {
              const digits = toBn(item.value).split("");
              return (
                <div key={item.label} className="wood-pedestal" data-reveal>
                  <div className="wood-cubes-row">
                    {digits.map((d, dIdx) => (
                      <span
                        key={`${idx}-${dIdx}`}
                        className="wood-digit-cube"
                        style={{ animationDelay: `${idx * 0.08 + dIdx * 0.06}s` }}
                      >
                        {d}
                      </span>
                    ))}
                  </div>
                  <div className="wood-pedestal-shelf" />
                  <div className="wood-pedestal-label">{item.label}</div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
