"use client";

import { useState } from "react";
import { Check, Copy, Send, Terminal, Video, X } from "lucide-react";

interface Props {
  lessonId: number;
  lessonTitle: string;
  bookTitle: string;
  gradeName: string;
}

export default function CommunityVideoPromptModal({
  lessonId,
  lessonTitle,
  bookTitle,
  gradeName,
}: Props) {
  const [open, setOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<{ type: "ok" | "err"; text: string } | null>(null);

  const [authorName, setAuthorName] = useState("");
  const [authorDistrict, setAuthorDistrict] = useState("ঢাকা");
  const [authorRole, setAuthorRole] = useState("শিক্ষার্থী");
  const [titleBn, setTitleBn] = useState(`${lessonTitle} — সহজ বাংলা অ্যানিমেশন`);
  const [videoUrl, setVideoUrl] = useState("");
  const [scriptSummaryBn, setScriptSummaryBn] = useState("");
  const [toolUsed, setToolUsed] = useState("Claude Code + Remotion");

  const claudePrompt = `একটি ৩-৪ মিনিটের বাংলা শিক্ষামূলক অ্যানিমেশন ভিডিও (Remotion / Manim / SVG) তৈরি করো:
- শ্রেণি: ${gradeName}
- পাঠ্যবই: ${bookTitle}
- পাঠ: ${lessonTitle}
- ভাষা: সহজ ও প্রাঞ্জল বাংলা (সব দৃশ্যে বড় বাংলা উপশিরোনামসহ, Hind Siliguri / Noto Sans Bengali ফন্ট)
- কাঠামো: ১) দৈনন্দিন জীবনের গল্প দিয়ে শুরু, ২) মূল বৈজ্ঞানিক/গাণিতিক ধারণা ধাপে ধাপে ভিজ্যুয়াল অ্যানিমেশন, ৩) পাঠ্যবইয়ের সংজ্ঞা ও পরীক্ষার টিপস।
- লক্ষ্য: গ্রামের একজন শিক্ষার্থী যেন কোনো গৃহশিক্ষক ছাড়াই এক দেখাতেই পুরো ধারণা বুঝে যায়।`;

  const copyPrompt = async () => {
    await navigator.clipboard.writeText(claudePrompt);
    setCopied(true);
    setTimeout(() => setCopied(false), 2200);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setFeedback(null);
    try {
      const res = await fetch("/api/community", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          lessonId,
          authorName,
          authorDistrict,
          authorRole,
          titleBn,
          videoUrl,
          scriptSummaryBn,
          toolUsed,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setFeedback({ type: "err", text: data.error || "জমা দিতে সমস্যা হয়েছে।" });
      } else {
        setFeedback({ type: "ok", text: data.message });
        setAuthorName("");
        setVideoUrl("");
        setScriptSummaryBn("");
      }
    } catch {
      setFeedback({ type: "err", text: "নেটওয়ার্ক সমস্যা হয়েছে।" });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div id="community-video" className="card" style={{ padding: 28, marginTop: 28, background: "linear-gradient(135deg, #182b25 0%, #203b33 100%)", color: "#fff" }}>
      <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", justifyContent: "space-between", gap: 18 }}>
        <div style={{ maxWidth: 640 }}>
          <span style={{ fontSize: 13, fontWeight: 700, color: "#f6c97a", display: "block", marginBottom: 6 }}>
            কমিউনিটি অবদান · তুমিও হতে পারো কারো শিক্ষক
          </span>
          <h3 style={{ color: "#fff", fontSize: 23, marginBottom: 8 }}>
            এই পাঠটির জন্য নিজের অ্যানিমেশন ভিডিও বানিয়ে জমা দাও!
          </h3>
          <p style={{ margin: 0, color: "#c5d8d0", fontSize: 15 }}>
            নিচের বাটনে চাপ দিলে এই পাঠের জন্য তৈরি Claude Code / AI ভিডিও প্রম্পট পাবে। নিজের কম্পিউটারে ভিডিও বানিয়ে জমা দিলে শিক্ষক রিভিউ করে অনুমোদন দেবেন, আর সারা দেশের শিক্ষার্থীরা সেটি দেখতে পারবে।
          </p>
        </div>

        <button
          type="button"
          id="open-generate-video-btn"
          className="btn btn-amber"
          onClick={() => setOpen(true)}
        >
          <Video size={18} />
          <span>ভিডিও জেনারেট করুন</span>
        </button>
      </div>

      {open && (
        <div className="modal-backdrop" onClick={() => setOpen(false)} role="dialog" aria-modal="true">
          <div className="modal-box" style={{ color: "var(--ink-primary)" }} onClick={(e) => e.stopPropagation()}>
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 16 }}>
              <h3 style={{ fontSize: 21 }}>ভিডিও জেনারেট ও জমা দিন</h3>
              <button type="button" className="icon-btn" onClick={() => setOpen(false)} aria-label="বন্ধ করুন">
                <X size={16} />
              </button>
            </div>

            <div style={{ padding: 16, borderRadius: 12, background: "#14221e", color: "#e6f4ef", marginBottom: 20 }}>
              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 10 }}>
                <span style={{ display: "inline-flex", alignItems: "center", gap: 6, fontSize: 13.5, fontWeight: 600, color: "#f6c97a" }}>
                  <Terminal size={15} />
                  ধাপ ১: Claude Code / AI প্রম্পট কপি করো
                </span>
                <button type="button" className="btn btn-secondary btn-sm" onClick={copyPrompt}>
                  {copied ? <Check size={14} color="#0F6E56" /> : <Copy size={14} />}
                  <span>{copied ? "কপি হয়েছে!" : "প্রম্পট কপি করো"}</span>
                </button>
              </div>
              <pre style={{ margin: 0, whiteSpace: "pre-wrap", fontSize: 13, lineHeight: 1.6, fontFamily: "inherit", color: "#d4e8e0" }}>
                {claudePrompt}
              </pre>
            </div>

            <form onSubmit={handleSubmit}>
              <h4 style={{ fontSize: 17, marginBottom: 12 }}>ধাপ ২: বানানো ভিডিওটি অনুমোদনের জন্য জমা দাও</h4>

              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
                <div className="form-group">
                  <label className="form-label">তোমার নাম *</label>
                  <input
                    className="form-input"
                    required
                    placeholder="যেমন: তানভীর আহমেদ"
                    value={authorName}
                    onChange={(e) => setAuthorName(e.target.value)}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">জেলা *</label>
                  <input
                    className="form-input"
                    required
                    placeholder="যেমন: রাজশাহী"
                    value={authorDistrict}
                    onChange={(e) => setAuthorDistrict(e.target.value)}
                  />
                </div>
              </div>

              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
                <div className="form-group">
                  <label className="form-label">পরিচয়</label>
                  <select className="form-select" value={authorRole} onChange={(e) => setAuthorRole(e.target.value)}>
                    <option value="শিক্ষার্থী">শিক্ষার্থী</option>
                    <option value="শিক্ষক">শিক্ষক</option>
                    <option value="বিশ্ববিদ্যালয় শিক্ষার্থী">বিশ্ববিদ্যালয় শিক্ষার্থী</option>
                    <option value="অভিভাবক">অভিভাবক</option>
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">ব্যবহৃত টুল</label>
                  <select className="form-select" value={toolUsed} onChange={(e) => setToolUsed(e.target.value)}>
                    <option value="Claude Code + Remotion">Claude Code + Remotion</option>
                    <option value="Claude Code + Manim">Claude Code + Manim</option>
                    <option value="Claude Code + Three.js">Claude Code + Three.js</option>
                    <option value="Claude Code + SVG/Canvas">Claude Code + SVG/Canvas</option>
                  </select>
                </div>
              </div>

              <div className="form-group">
                <label className="form-label">ভিডিওর শিরোনাম *</label>
                <input
                  className="form-input"
                  required
                  value={titleBn}
                  onChange={(e) => setTitleBn(e.target.value)}
                />
              </div>

              <div className="form-group">
                <label className="form-label">ভিডিও লিংক (YouTube / Google Drive / MP4 URL)</label>
                <input
                  className="form-input"
                  placeholder="https://youtube.com/watch?v=..."
                  value={videoUrl}
                  onChange={(e) => setVideoUrl(e.target.value)}
                />
              </div>

              <div className="form-group">
                <label className="form-label">সংক্ষিপ্ত বিবরণ ও স্ক্রিপ্টের মূল কথা *</label>
                <textarea
                  className="form-textarea"
                  rows={3}
                  required
                  placeholder="ভিডিওতে এই অধ্যায়ের কোন বিষয়টি কীভাবে সহজ করে বোঝানো হয়েছে লেখো..."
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
                <span>{submitting ? "জমা হচ্ছে..." : "অ্যাডমিন রিভিউয়ের জন্য জমা দাও"}</span>
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
