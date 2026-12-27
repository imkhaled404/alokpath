"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { Eye, GraduationCap, MapPin, Play, ShieldCheck } from "lucide-react";
import type { CommunityVideo } from "@/lib/types";
import { toBn } from "@/lib/bn";
import ProtectedYouTubePlayer from "./ProtectedYouTubePlayer";

interface Props {
  videos: CommunityVideo[];
}

export default function LectureSeriesGallery({ videos }: Props) {
  const [selectedSeries, setSelectedSeries] = useState<string>("all");
  const [activeVideo, setActiveVideo] = useState<CommunityVideo | null>(videos[0] ?? null);

  const seriesList = useMemo(() => {
    const map = new Map<string, number>();
    for (const v of videos) {
      const name = v.series_name_bn || "সাধারণ লেকচার সিরিজ";
      map.set(name, (map.get(name) ?? 0) + 1);
    }
    return Array.from(map.entries());
  }, [videos]);

  const filtered = useMemo(() => {
    if (selectedSeries === "all") return videos;
    return videos.filter((v) => (v.series_name_bn || "সাধারণ লেকচার সিরিজ") === selectedSeries);
  }, [videos, selectedSeries]);

  return (
    <div>
      {/* Featured Protected Player */}
      {activeVideo && (
        <div className="card card-pad" style={{ marginBottom: 28 }}>
          <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "space-between", alignItems: "center", gap: 10, marginBottom: 14 }}>
            <span className="badge badge-green">
              <ShieldCheck size={13} /> নিবন্ধিত শিক্ষার্থী-সুরক্ষিত YouTube প্লেয়ার
            </span>
            {activeVideo.lesson_slug && (
              <Link href={`/lessons/${activeVideo.lesson_slug}`} className="btn btn-secondary btn-sm">
                সংশ্লিষ্ট অধ্যায়ে যান →
              </Link>
            )}
          </div>
          <ProtectedYouTubePlayer video={activeVideo} />
        </div>
      )}

      {/* Series Filter Chips */}
      <div style={{ display: "flex", flexWrap: "wrap", gap: 8, marginBottom: 22 }}>
        <button
          type="button"
          className={`btn btn-sm ${selectedSeries === "all" ? "btn-primary" : "btn-secondary"}`}
          onClick={() => setSelectedSeries("all")}
        >
          সব লেকচার সিরিজ ({toBn(videos.length)})
        </button>
        {seriesList.map(([name, count]) => (
          <button
            key={name}
            type="button"
            className={`btn btn-sm ${selectedSeries === name ? "btn-primary" : "btn-secondary"}`}
            onClick={() => setSelectedSeries(name)}
          >
            {name} ({toBn(count)})
          </button>
        ))}
      </div>

      {/* Episode Cards Grid */}
      <div className="video-cards-grid">
        {filtered.map((v) => {
          const isPlaying = activeVideo?.id === v.id;
          return (
            <article
              key={v.id}
              className="card card-hover"
              style={{
                padding: 20,
                display: "flex",
                flexDirection: "column",
                justifyContent: "space-between",
                gap: 14,
                borderColor: isPlaying ? "var(--brand-emerald)" : undefined,
                borderWidth: isPlaying ? 2 : 1,
              }}
            >
              <div>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8, marginBottom: 10 }}>
                  <span className="badge badge-amber">পর্ব {toBn(v.episode_number ?? 1)}</span>
                  <span className="badge badge-green">{v.duration_label}</span>
                </div>

                <div style={{ fontSize: 12.5, fontWeight: 700, color: "var(--brand-emerald)", marginBottom: 4 }}>
                  {v.series_name_bn || "শিক্ষকের লেকচার সিরিজ"}
                </div>

                {v.grade_name_bn && (
                  <div style={{ fontSize: 12.5, color: "var(--ink-muted)", marginBottom: 6 }}>
                    {v.grade_name_bn} · {v.book_title_bn}
                  </div>
                )}

                <h3 style={{ fontSize: 18, marginBottom: 8 }}>{v.title_bn}</h3>
                <p style={{ margin: 0, fontSize: 14, color: "var(--ink-secondary)", lineHeight: 1.6 }}>
                  {v.script_summary_bn}
                </p>
              </div>

              <div>
                <div
                  style={{
                    paddingTop: 12,
                    marginBottom: 12,
                    borderTop: "1px solid var(--border-soft)",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    gap: 10,
                    fontSize: 13,
                  }}
                >
                  <div>
                    <div style={{ fontWeight: 700, display: "flex", alignItems: "center", gap: 5 }}>
                      <GraduationCap size={14} color="#0F6E56" />
                      <span>{v.author_name}</span>
                    </div>
                    <div style={{ color: "var(--ink-muted)", display: "flex", alignItems: "center", gap: 4 }}>
                      <MapPin size={11} />
                      <span>
                        {v.author_role} · {v.author_district}
                      </span>
                    </div>
                  </div>
                  <span style={{ display: "inline-flex", alignItems: "center", gap: 4, color: "var(--ink-muted)", fontWeight: 600 }}>
                    <Eye size={13} />
                    {toBn(v.views_count)}
                  </span>
                </div>

                <button
                  type="button"
                  className={`btn btn-sm ${isPlaying ? "btn-primary" : "btn-secondary"}`}
                  style={{ width: "100%" }}
                  onClick={() => {
                    setActiveVideo(v);
                    window.scrollTo({ top: 120, behavior: "smooth" });
                  }}
                >
                  <Play size={14} />
                  <span>{isPlaying ? "এখন চলছে" : "লেকচার দেখুন"}</span>
                </button>
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
}
