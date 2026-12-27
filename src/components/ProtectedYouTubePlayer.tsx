"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { GraduationCap, Lock, MapPin, ShieldCheck, Video } from "lucide-react";
import type { CommunityVideo } from "@/lib/types";
import { toBn } from "@/lib/bn";

interface Props {
  video: CommunityVideo;
}

interface PlaybackState {
  loading: boolean;
  kind?: "youtube" | "direct" | "external";
  embedUrl?: string;
  mediaUrl?: string;
  watermark?: string;
  error?: string;
  requiresAuth?: boolean;
  requiresPlan?: boolean;
}

export default function ProtectedYouTubePlayer({ video }: Props) {
  const [playback, setPlayback] = useState<PlaybackState>({ loading: true });

  useEffect(() => {
    let active = true;
    setPlayback({ loading: true });

    fetch(`/api/videos/${video.id}/playback`)
      .then(async (res) => {
        const data = await res.json();
        if (!active) return;
        if (!res.ok) {
          setPlayback({
            loading: false,
            error: data.error || "ভিডিও লোড করা যায়নি।",
            requiresAuth: Boolean(data.requiresAuth),
            requiresPlan: Boolean(data.requiresPlan),
          });
        } else {
          setPlayback({
            loading: false,
            kind: data.kind,
            embedUrl: data.embedUrl,
            mediaUrl: data.mediaUrl,
            watermark: data.watermark,
          });
        }
      })
      .catch(() => {
        if (active) {
          setPlayback({ loading: false, error: "নেটওয়ার্ক সমস্যা হয়েছে।" });
        }
      });

    return () => {
      active = false;
    };
  }, [video.id]);

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
      <div
        onContextMenu={(e) => e.preventDefault()}
        style={{
          position: "relative",
          width: "100%",
          aspectRatio: "16 / 9",
          borderRadius: 14,
          overflow: "hidden",
          background: "#111c19",
          border: "1px solid var(--border-soft)",
          userSelect: "none",
        }}
      >
        {playback.loading ? (
          <div
            style={{
              width: "100%",
              height: "100%",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              color: "#bfd3ca",
              fontSize: 15,
            }}
          >
            সুরক্ষিত লেকচার ভিডিও যাচাই ও লোড হচ্ছে...
          </div>
        ) : playback.error ? (
          <div
            style={{
              width: "100%",
              height: "100%",
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              justifyContent: "center",
              padding: 24,
              textAlign: "center",
              color: "#fff",
              gap: 12,
              background: "radial-gradient(circle at center, #1c322c 0%, #0f1a17 100%)",
            }}
          >
            <div
              style={{
                width: 52,
                height: 52,
                borderRadius: 14,
                background: "rgba(217, 130, 43, 0.2)",
                color: "#f6c97a",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <Lock size={24} />
            </div>
            <div style={{ fontSize: 17, fontWeight: 700, maxWidth: 460 }}>
              {playback.error}
            </div>
            <div style={{ fontSize: 13.5, color: "#a8c1b7", maxWidth: 440 }}>
              এই ইউটিউব লেকচার ভিডিওটি Unlisted ও লগইন-সুরক্ষিত — কেবল আলোকপাঠের নিবন্ধিত শিক্ষার্থীরাই এখান থেকে দেখতে পারে।
            </div>
            <div style={{ display: "flex", gap: 10, flexWrap: "wrap", justifyContent: "center", marginTop: 4 }}>
              {playback.requiresAuth && (
                <>
                  <Link href="/auth?mode=register" className="btn btn-primary btn-sm">
                    ফ্রি ইউজার আইডি তৈরি করুন
                  </Link>
                  <Link href="/auth" className="btn btn-secondary btn-sm">
                    লগইন করুন
                  </Link>
                </>
              )}
              {playback.requiresPlan && (
                <Link href="/pricing" className="btn btn-amber btn-sm">
                  প্রিপেইড পাস দেখুন (৳৩০ থেকে)
                </Link>
              )}
            </div>
          </div>
        ) : playback.kind === "youtube" && playback.embedUrl ? (
          <>
            <iframe
              src={playback.embedUrl}
              title={video.title_bn}
              allow="accelerometer; autoplay; encrypted-media; gyroscope; picture-in-picture"
              allowFullScreen
              referrerPolicy="strict-origin-when-cross-origin"
              style={{ width: "100%", height: "100%", border: 0 }}
            />
            {/* Top-bar shield overlay blocking accidental clicks on YouTube title/share/copy-link chrome */}
            <div
              aria-hidden="true"
              onContextMenu={(e) => e.preventDefault()}
              style={{
                position: "absolute",
                top: 0,
                left: 0,
                right: 0,
                height: 54,
                background: "linear-gradient(to bottom, rgba(15,26,23,0.72), transparent)",
                zIndex: 5,
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                padding: "0 14px",
                color: "#e6f4ef",
                fontSize: 12,
                pointerEvents: "auto",
              }}
            >
              <span style={{ display: "inline-flex", alignItems: "center", gap: 5, fontWeight: 600 }}>
                <ShieldCheck size={14} color="#7be0c3" />
                <span>আলোকপাঠ সুরক্ষিত লেকচার</span>
              </span>
              {playback.watermark && (
                <span
                  style={{
                    fontFamily: "monospace",
                    fontSize: 11.5,
                    padding: "2px 8px",
                    borderRadius: 6,
                    background: "rgba(0,0,0,0.45)",
                    color: "#f6c97a",
                  }}
                >
                  {playback.watermark}
                </span>
              )}
            </div>
          </>
        ) : playback.kind === "direct" && playback.mediaUrl ? (
          <>
            <video
              src={playback.mediaUrl}
              controls
              controlsList="nodownload"
              playsInline
              style={{ width: "100%", height: "100%", objectFit: "contain", background: "#000" }}
            />
            {playback.watermark && (
              <div
                style={{
                  position: "absolute",
                  top: 10,
                  right: 12,
                  fontFamily: "monospace",
                  fontSize: 11.5,
                  padding: "3px 8px",
                  borderRadius: 6,
                  background: "rgba(0,0,0,0.5)",
                  color: "#f6c97a",
                  pointerEvents: "none",
                }}
              >
                {playback.watermark}
              </div>
            )}
          </>
        ) : (
          <div style={{ color: "#fff", padding: 24, textAlign: "center" }}>
            <Video size={32} />
            <p>লেকচার ভিডিও প্রস্তুত নয়।</p>
          </div>
        )}
      </div>

      {/* Episode & Teacher Metadata */}
      <div style={{ display: "flex", flexWrap: "wrap", alignItems: "flex-start", justifyContent: "space-between", gap: 12 }}>
        <div>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 8, marginBottom: 6 }}>
            <span className="badge badge-amber">পর্ব {toBn(video.episode_number ?? 1)}</span>
            {video.series_name_bn && (
              <span className="badge badge-navy">{video.series_name_bn}</span>
            )}
            <span className="badge badge-green">
              {video.video_source === "upload" ? "সাইট YouTube চ্যানেল (Unlisted)" : "YouTube লেকচার"} · {video.duration_label}
            </span>
          </div>
          <h4 style={{ fontSize: 19, marginBottom: 4 }}>{video.title_bn}</h4>
          <p style={{ margin: 0, fontSize: 14.5, color: "var(--ink-secondary)" }}>
            {video.script_summary_bn}
          </p>
        </div>

        <div
          style={{
            padding: "10px 14px",
            borderRadius: 12,
            background: "var(--bg-paper)",
            border: "1px solid var(--border-soft)",
            fontSize: 13.5,
          }}
        >
          <div style={{ fontWeight: 700, display: "flex", alignItems: "center", gap: 6 }}>
            <GraduationCap size={15} color="#0F6E56" />
            <span>{video.author_name}</span>
          </div>
          <div style={{ color: "var(--ink-secondary)" }}>
            {video.author_role}
            {video.teacher_institution ? ` · ${video.teacher_institution}` : ""}
          </div>
          <div style={{ color: "var(--ink-muted)", display: "flex", alignItems: "center", gap: 4, marginTop: 2 }}>
            <MapPin size={12} />
            <span>{video.author_district}</span>
          </div>
        </div>
      </div>
    </div>
  );
}
