import Link from "next/link";
import { ArrowRight, BookOpen, Box, CheckCircle2, Film, Gamepad2, HelpCircle } from "lucide-react";

export const metadata = {
  title: "কীভাবে শিখবে — আলোকপাঠ",
  description: "পাঁচটি সহজ উপায়ে প্রথম থেকে দ্বাদশ শ্রেণির পাঠ্যবই আয়ত্ত করার গাইড।",
};

export default function HowToLearnPage() {
  const fiveWays = [
    {
      num: "১",
      icon: BookOpen,
      title: "আগে মূল পাঠ্যবইয়ের পাতা উল্টে দেখো",
      desc: "কোনো অধ্যায় শুরু করার আগে ২ মিনিট তোমার এনসিটিবি পাঠ্যবইয়ের শিরোনাম ও ছবিগুলো দেখে নাও। এতে মস্তিষ্কে একটা মানচিত্র তৈরি হবে।",
    },
    {
      num: "২",
      icon: Film,
      title: "ভিডিও-দৃশ্য দেখে মূল গল্পটা বোঝো",
      desc: "আলোকপাঠের ৩ মিনিটের বাংলা উপশিরোনামসহ অ্যানিমেশন দেখো। কঠিন সংজ্ঞা মুখস্থ করার বদলে ঘটনাটা চোখের সামনে ভাসিয়ে তোলো।",
    },
    {
      num: "৩",
      icon: Box,
      title: "৩ডি মডেল ঘুরিয়ে ভেতরটা দেখো",
      desc: "উদ্ভিদ কোষ, DNA, ভাইরাস বা সৌরজগৎ — আঙুল দিয়ে ঘুরিয়ে প্রতিটা অংশে চাপ দাও আর কাজ জেনে নাও।",
    },
    {
      num: "৪",
      icon: Gamepad2,
      title: "স্লাইডার ল্যাব ও খেলায় হাতে-কলমে পরীক্ষা",
      desc: "ওহমের সূত্রে ভোল্টেজ বাড়ালে কী হয়? ভগ্নাংশে হর বদলালে কী হয়? নিজেই পরীক্ষা করে প্রমাণ দেখো!",
    },
    {
      num: "৫",
      icon: HelpCircle,
      title: "কুইজ দাও এবং বইয়ের ভাষায় সৃজনশীল লেখো",
      desc: "বহুনির্বাচনি ও সৃজনশীল প্রশ্নে নিজের বোঝা যাচাই করো। আটকে গেলে 'উত্তরের ইঙ্গিত' দেখো, আর পরীক্ষার খাতায় বইয়ের ভাষা ব্যবহার করো।",
    },
  ];

  return (
    <section className="section" style={{ paddingTop: 40 }}>
      <div className="container">
        <div className="split-feature" style={{ marginBottom: 52 }}>
          <div>
            <span className="section-eyebrow">কীভাবে শিখবে</span>
            <h1 className="section-title">দাদির নকশিকাঁথার ফোঁড়ের মতো — ধাপে ধাপে শেখা</h1>
            <p className="section-subtitle" style={{ marginBottom: 20 }}>
              পুরো অধ্যায় একসাথে দেখে ভয় পাওয়ার কিছু নেই। প্রতিদিন মাত্র ১৫ মিনিট পাঁচটি সহজ ধাপ অনুসরণ করলে কঠিন বিজ্ঞান, গণিত আর বাংলা গল্পের মতো সহজ হয়ে যাবে।
            </p>
            <Link href="/books" className="btn btn-primary">
              <span>এখনই বইয়ের তাকে যাও</span>
              <ArrowRight size={16} />
            </Link>
          </div>
          <div className="hero-art-frame">
            <img src="/images/story-niloy.jpg" alt="নকশিকাঁথার ফোঁড় ও পড়ার খাতা" />
          </div>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
          {fiveWays.map((w) => {
            const Icon = w.icon;
            return (
              <div key={w.num} className="card card-pad" style={{ display: "flex", gap: 18, alignItems: "flex-start" }}>
                <div className="step-num" style={{ margin: 0, flexShrink: 0 }}>{w.num}</div>
                <div>
                  <h2 style={{ fontSize: 20, marginBottom: 6, display: "flex", alignItems: "center", gap: 8 }}>
                    <Icon size={18} color="#0F6E56" />
                    <span>{w.title}</span>
                  </h2>
                  <p style={{ margin: 0, color: "var(--ink-secondary)", fontSize: 15.5 }}>{w.desc}</p>
                </div>
              </div>
            );
          })}
        </div>

        <div className="card card-pad" style={{ marginTop: 32, background: "var(--brand-emerald-soft)", borderColor: "#bfe0d4" }}>
          <h3 style={{ fontSize: 20, marginBottom: 8, display: "flex", alignItems: "center", gap: 8 }}>
            <CheckCircle2 size={20} color="#0F6E56" />
            <span>পরীক্ষায় ভালো করার গোপন কথা</span>
          </h3>
          <p style={{ margin: 0, fontSize: 15.5, color: "#154336" }}>
            অ্যানিমেশন আর ৩ডি মডেল তোমার ধারণা ১০০% পরিষ্কার করে দেবে। তারপর খাতায় ২–৩ বার মূল পাঠ্যবইয়ের সংজ্ঞা ও সূত্র লিখে অনুশীলন করলেই বোর্ড ও স্কুল পরীক্ষায় সর্বোচ্চ নম্বর নিশ্চিত!
          </p>
        </div>
      </div>
    </section>
  );
}
