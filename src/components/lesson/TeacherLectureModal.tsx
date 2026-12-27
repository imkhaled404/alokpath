"use client";

import { useState } from "react";
import { GraduationCap, Link2, Send, ShieldCheck, Upload, Video, X } from "lucide-react";
import { getYouTubeEmbedUrl } from "@/lib/video";

interface Props {
  lessonId?: number | null;
  lessonTitle?: string;
  bookTitle?: string;
  gradeName?: string;
  triggerLabel?: string;
  compact?: boolean;
}

export default function TeacherLectureModal({
  lessonId = null,
  lessonTitle = "",
  bookTitle = "",
  gradeName = "",
  triggerLabel = "নিজের লেকচার ভিডিও যুক্ত করুন",
  compact = false,
}: Props) {
  const [open, setOpen] = useState(false);
  const [videoSource, setVideoSource] = useState<"upload" | "youtube">("upload");
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<{ type: "ok" | "err"; text: string } | null>(null);

  const [authorName, setAuthorName] = useState("");
  const [authorRole, setAuthorRole] = useState("সহকারী শিক্ষক");
  const [teacherInstitution, setTeacherInstitution] = useState("");
  const [authorDistrict, setAuthorDistrict] = useState("ঢাকা");
  const [seriesNameBn, setSeriesNameBn] = useState(
    bookTitle ? `${gradeName} ${bookTitle} — লেকচার সিরিজ` : ""
  );
  const [episodeNumber, setEpisodeNumber] = useState(1);
  const [titleBn, setTitleBn] = useState(
    lessonTitle ? `${lessonTitle} — ক্লাস লেকচার` : ""
  );
  const [durationLabel, setDurationLabel] = useState("১৫:০০");
  const [videoUrl, setVideoUrl] = useState("");
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [scriptSummaryBn, setScriptSummaryBn] = useState("");

  const ytPreview = videoSource === "youtube" ? getYouTubeEmbedUrl(videoUrl) : null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setFeedback(null);

    try {
      if (videoSource === "upload") {
        if (!selectedFile) {
          setFeedback({ type: "err", text: "অনুগ্রহ করে আপনার রেকর্ড করা ভিডিও ফাইল (MP4/WebM) নির্বাচন করুন।" });
          setSubmitting(false);
          return;
        }
        const fd = new FormData();
        fd.append("video", selectedFile);
        if (lessonId) fd.append("lessonId", String(lessonId));
        fd.append("authorName", authorName);
        fd.append("authorRole", authorRole);
        fd.append("teacherInstitution", teacherInstitution);
        fd.append("authorDistrict", authorDistrict);
        fd.append("seriesNameBn", seriesNameBn);
        fd.append("episodeNumber", String(episodeNumber));
        fd.append("titleBn", titleBn);
        fd.append("durationLabel", durationLabel);
        fd.append("scriptSummaryBn", scriptSummaryBn);

        const res = await fetch("/api/youtube/upload", {
          method: "POST",
          body: fd,
        });
        const data = await res.json();
        if (!res.ok) {
          setFeedback({ type: "err", text: data.error || "YouTube চ্যানেলে আপলোড ব্যর্থ হয়েছে।" });
        } else {
          setFeedback({ type: "ok", text: data.message });
          setSelectedFile(null);
          setScriptSummaryBn("");
        }
      } else {
        const res = await fetch("/api/community", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            lessonId,
            authorName,
            authorDistrict,
            authorRole,
            teacherInstitution,
            seriesNameBn,
            episodeNumber,
            videoSource: "youtube",
            titleBn,
            videoUrl,
            durationLabel,
            scriptSummaryBn,
          }),
        });
        const data = await res.json();
        if (!res.ok) {
          setFeedback({ type: "err", text: data.error || "জমা দিতে সমস্যা হয়েছে।" });
        } else {
          setFeedback({ type: "ok", text: data.message });
          setVideoUrl("");
          setScriptSummaryBn("");
        }
      }
    } catch {
      setFeedback({ type: "err", text: "নেটওয়ার্ক সমস্যা হয়েছে।" });
    } finally {
      setSubmitting(false);
    }
  };

  const modalNode = open && (
    <div className="modal-backdrop" onClick={() => setOpen(false)} role="dialog" aria-modal="true">
      <div className="modal-box" style={{ color: "var(--ink-primary)" }} onClick={(e) => e.stopPropagation()}>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 14 }}>
          <div>
            <span className="badge badge-green" style={{ marginBottom: 6 }}>
              <GraduationCap size={13} /> শিক্ষকের নিজস্ব লেকচার সিরিজ
            </span>
            <h3 style={{ fontSize: 21 }}>সরাসরি সাইটের ইউটিউবে আপলোড বা লিংক দিন</h3>
          </div>
          <button type="button" className="icon-btn" onClick={() => setOpen(false)} aria-label="বন্ধ করুন">
            <X size={16} />
          </button>
        </div>

        <div
          style={{
            padding: "10px 14px",
            borderRadius: 10,
            background: "var(--brand-emerald-soft)",
            color: "#0a5240",
            fontSize: 13.5,
            marginBottom: 16,
            display: "flex",
            alignItems: "center",
            gap: 8,
          }}
        >
          <ShieldCheck size={16} style={{ flexShrink: 0 }} />
          <span>
            আপলোড করা ভিডিও সাইটের নিজস্ব YouTube চ্যানেলে <strong>Unlisted</strong> হিসেবে সংরক্ষিত হয় এবং কেবল আলোকপাঠের লগইন করা শিক্ষার্থীরাই দেখতে পারে।
          </span>
        </div>

        {/* Source Switcher */}
        <div className="stream-tabs" style={{ width: "100%", display: "grid", gridTemplateColumns: "1fr 1fr", marginBottom: 18 }}>
          <button
            type="button"
            className={`stream-tab ${videoSource === "upload" ? "active" : ""}`}
            onClick={() => {
              setVideoSource("upload");
              setFeedback(null);
            }}
          >
            <Upload size={15} style={{ display: "inline", marginRight: 6, verticalAlign: "middle" }} />
            ডিরেক্ট ভিডিও আপলোড (YouTube)
          </button>
          <button
            type="button"
            className={`stream-tab ${videoSource === "youtube" ? "active" : ""}`}
            onClick={() => {
              setVideoSource("youtube");
              setFeedback(null);
            }}
          >
            <Link2 size={15} style={{ display: "inline", marginRight: 6, verticalAlign: "middle" }} />
            নিজের ইউটিউব লিংক দিন
          </button>
        </div>

        <form onSubmit={handleSubmit}>
          <div className="grid-2-responsive">
            <div className="form-group">
              <label className="form-label">শিক্ষকের নাম *</label>
              <input
                className="form-input"
                required
                placeholder="যেমন: মোঃ কামরুল ইসলাম"
                value={authorName}
                onChange={(e) => setAuthorName(e.target.value)}
              />
            </div>
            <div className="form-group">
              <label className="form-label">পদবি *</label>
              <select className="form-select" value={authorRole} onChange={(e) => setAuthorRole(e.target.value)}>
                <option value="সহকারী শিক্ষক">সহকারী শিক্ষক</option>
                <option value="সিনিয়র শিক্ষক">সিনিয়র শিক্ষক</option>
                <option value="প্রভাষক">প্রভাষক</option>
                <option value="প্রধান শিক্ষক">প্রধান শিক্ষক</option>
                <option value="বিষয়ভিত্তিক শিক্ষক">বিষয়ভিত্তিক শিক্ষক</option>
              </select>
            </div>
          </div>

          <div className="grid-2-responsive">
            <div className="form-group">
              <label className="form-label">স্কুল / কলেজের নাম *</label>
              <input
                className="form-input"
                required
                placeholder="যেমন: সিলেট সরকারি পাইলট উচ্চ বিদ্যালয়"
                value={teacherInstitution}
                onChange={(e) => setTeacherInstitution(e.target.value)}
              />
            </div>
            <div className="form-group">
              <label className="form-label">জেলা *</label>
              <input
                className="form-input"
                required
                placeholder="যেমন: সিলেট"
                value={authorDistrict}
                onChange={(e) => setAuthorDistrict(e.target.value)}
              />
            </div>
          </div>

          <div className="grid-2-responsive">
            <div className="form-group">
              <label className="form-label">লেকচার সিরিজের নাম *</label>
              <input
                className="form-input"
                required
                placeholder="যেমন: এসএসসি পদার্থবিজ্ঞান — চল তড়িৎ সিরিজ"
                value={seriesNameBn}
                onChange={(e) => setSeriesNameBn(e.target.value)}
              />
            </div>
            <div className="grid-2-responsive" style={{ gap: 8 }}>
              <div className="form-group">
                <label className="form-label">পর্ব নম্বর *</label>
                <input
                  type="number"
                  min={1}
                  max={200}
                  className="form-input"
                  required
                  value={episodeNumber}
                  onChange={(e) => setEpisodeNumber(Number(e.target.value))}
                />
              </div>
              <div className="form-group">
                <label className="form-label">সময়কাল</label>
                <input
                  className="form-input"
                  placeholder="১৫:০০"
                  value={durationLabel}
                  onChange={(e) => setDurationLabel(e.target.value)}
                />
              </div>
            </div>
          </div>

          <div className="form-group">
            <label className="form-label">এই পর্বের শিরোনাম *</label>
            <input
              className="form-input"
              required
              placeholder="যেমন: পর্ব ১ — ওহমের সূত্র ও শ্রেণি-সমান্তরাল বর্তনী"
              value={titleBn}
              onChange={(e) => setTitleBn(e.target.value)}
            />
          </div>

          {videoSource === "upload" ? (
            <div className="form-group">
              <label className="form-label">
                রেকর্ড করা লেকচার ভিডিও ফাইল (MP4 / WebM / MOV) — সাইটের YouTube চ্যানেলে Unlisted আপলোড হবে *
              </label>
              <input
                type="file"
                accept="video/mp4,video/webm,video/quicktime"
                className="form-input"
                required
                onChange={(e) => setSelectedFile(e.target.files?.[0] ?? null)}
              />
              {selectedFile && (
                <div style={{ fontSize: 13, color: "#0F6E56", fontWeight: 600, marginTop: 6 }}>
                  নির্বাচিত ভিডিও: {selectedFile.name} ({(selectedFile.size / (1024 * 1024)).toFixed(1)} MB)
                </div>
              )}
            </div>
          ) : (
            <div className="form-group">
              <label className="form-label">শিক্ষকের YouTube ভিডিও লিংক (Unlisted / Public) *</label>
              <input
                className="form-input"
                required
                placeholder="https://www.youtube.com/watch?v=... অথবা https://youtu.be/..."
                value={videoUrl}
                onChange={(e) => setVideoUrl(e.target.value)}
              />
              {ytPreview && (
                <div style={{ marginTop: 10, aspectRatio: "16/9", borderRadius: 10, overflow: "hidden", border: "1px solid var(--border-soft)" }}>
                  <iframe
                    src={ytPreview}
                    title="YouTube Preview"
                    style={{ width: "100%", height: "100%", border: 0 }}
                    allowFullScreen
                  />
                </div>
              )}
            </div>
          )}

          <div className="form-group">
            <label className="form-label">এই পর্বে শিক্ষার্থীরা কী শিখবে? *</label>
            <textarea
              className="form-textarea"
              rows={3}
              required
              placeholder="এই লেকচার পর্বে কোন কোন টপিক, গাণিতিক সমস্যা ও বোর্ড প্রশ্ন আলোচনা করা হয়েছে..."
              value={scriptSummaryBn}
              onChange={(e) => setScriptSummaryBn(e.target.value)}
            />
          </div>

          {feedback && (
            <div
              style={{
                padding: "12px 14px",
                borderRadius: 10,
                marginBottom: 14,
                background: feedback.type === "ok" ? "#e6f4ef" : "#fdeceb",
                color: feedback.type === "ok" ? "#0a5240" : "#9e271b",
                fontSize: 14.5,
                fontWeight: 600,
              }}
            >
              {feedback.text}
            </div>
          )}

          <button type="submit" className="btn btn-primary" disabled={submitting} style={{ width: "100%" }}>
            <Send size={16} />
            <span>
              {submitting
                ? videoSource === "upload"
                  ? "সাইটের YouTube চ্যানেলে আপলোড হচ্ছে..."
                  : "জমা হচ্ছে..."
                : videoSource === "upload"
                ? "সাইটের YouTube চ্যানেলে (Unlisted) আপলোড করুন"
                : "অ্যাডমিন অনুমোদনের জন্য লিংক জমা দিন"}
            </span>
          </button>
        </form>
      </div>
    </div>
  );

  if (compact) {
    return (
      <>
        <button type="button" id="open-teacher-lecture-btn" className="btn btn-amber" onClick={() => setOpen(true)}>
          <Video size={17} />
          <span>{triggerLabel}</span>
        </button>
        {modalNode}
      </>
    );
  }

  return (
    <div id="teacher-lecture" className="card" style={{ padding: 28, marginTop: 28, background: "linear-gradient(135deg, #182b25 0%, #203b33 100%)", color: "#fff" }}>
      <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", justifyContent: "space-between", gap: 18 }}>
        <div style={{ maxWidth: 640 }}>
          <span style={{ fontSize: 13, fontWeight: 700, color: "#f6c97a", display: "block", marginBottom: 6 }}>
            শিক্ষকদের ক্লাস লেকচার সিরিজ · শুধুমাত্র আলোকপাঠের ইউজারদের জন্য
          </span>
          <h3 style={{ color: "#fff", fontSize: 23, marginBottom: 8 }}>
            আপনি কি শিক্ষক? নিজের লেকচার সিরিজ সরাসরি আপলোড বা ইউটিউব লিংক দিন!
          </h3>
          <p style={{ margin: 0, color: "#c5d8d0", fontSize: 15 }}>
            ডিরেক্ট ভিডিও আপলোড করলে তা স্বয়ংক্রিয়ভাবে সাইটের নিজস্ব YouTube চ্যানেলে Unlisted হিসেবে সেভ হবে — অথবা আপনার নিজের ইউটিউব লিংক দিন। এখান থেকে কেবল লগইন করা শিক্ষার্থীরাই লেকচারটি দেখতে পারবে।
          </p>
        </div>

        <button
          type="button"
          id="open-teacher-lecture-btn"
          className="btn btn-amber"
          onClick={() => setOpen(true)}
        >
          <Video size={18} />
          <span>{triggerLabel}</span>
        </button>
      </div>
      {modalNode}
    </div>
  );
}
