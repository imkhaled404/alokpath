import Link from "next/link";
import { BookOpen, CheckCircle2, GraduationCap, HeartHandshake, Smartphone, Video } from "lucide-react";

export const metadata = {
  title: "অভিভাবক ও শিক্ষকদের জন্য — আলোকপাঠ",
  description: "পাঠ্যবইয়ের সঙ্গে, পাঠ্যবইয়ের বদলে নয় — অভিভাবক ও শিক্ষকদের জন্য আলোকপাঠ গাইড।",
};

export default function ParentsTeachersPage() {
  return (
    <section className="section" style={{ paddingTop: 40 }}>
      <div className="container">
        <div className="split-feature" style={{ marginBottom: 48 }}>
          <div>
            <span className="section-eyebrow">অভিভাবক ও শিক্ষকদের পাতা</span>
            <h1 className="section-title">পাঠ্যবইয়ের সঙ্গে, পাঠ্যবইয়ের বদলে নয়</h1>
            <p className="section-subtitle" style={{ marginBottom: 20 }}>
              আলোকপাঠের প্রতিটি অধ্যায় বাংলাদেশের জাতীয় শিক্ষাক্রম ও পাঠ্যপুস্তক বোর্ডের (NCTB) মূল বইয়ের ক্রম ও ধারণা অনুসরণ করে তৈরি। এটি কোনো শর্টকাট নোটবই নয় — বরং সন্তানকে বুঝে পড়ার আনন্দ ফিরিয়ে দেওয়ার মাধ্যম।
            </p>
            <div className="trust-list">
              <div className="trust-item"><CheckCircle2 size={19} color="#0F6E56" /> কোনো বিজ্ঞাপন বা বিভ্রান্তিকর কনটেন্ট নেই</div>
              <div className="trust-item"><CheckCircle2 size={19} color="#0F6E56" /> সাধারণ অ্যান্ড্রয়েড মোবাইল ও গ্রামীণ নেটওয়ার্কে দ্রুত চলে</div>
              <div className="trust-item"><CheckCircle2 size={19} color="#0F6E56" /> প্রতি সপ্তাহে শিক্ষক-রিভিউড নতুন অধ্যায় যুক্ত হচ্ছে</div>
            </div>
          </div>

          <div className="hero-art-frame">
            <img src="/images/parents-teachers.jpg" alt="অভিভাবক ও শিক্ষার্থীর একসাথে পাঠ্যবই পড়া" />
          </div>
        </div>

        <div className="steps-grid" style={{ marginBottom: 40 }}>
          <div className="card card-pad">
            <div className="pillar-icon" style={{ background: "#E6F4EF", color: "#0F6E56", marginBottom: 12 }}>
              <HeartHandshake size={22} />
            </div>
            <h2 style={{ fontSize: 20, marginBottom: 8 }}>অভিভাবকদের জন্য পরামর্শ</h2>
            <p style={{ margin: 0, color: "var(--ink-secondary)", fontSize: 15 }}>
              সন্তানের পাশে বসে ৩ মিনিটের অ্যানিমেশন দৃশ্যটি একসাথে দেখুন। এরপর পাঠ্যবইয়ের অনুশীলনী মিলিয়ে তাকে নিজের ভাষায় ব্যাখ্যা করতে উৎসাহ দিন।
            </p>
          </div>

          <div className="card card-pad">
            <div className="pillar-icon" style={{ background: "#FDF2E3", color: "#C85A24", marginBottom: 12 }}>
              <GraduationCap size={22} />
            </div>
            <h2 style={{ fontSize: 20, marginBottom: 8 }}>শ্রেণিকক্ষে শিক্ষকদের ব্যবহার</h2>
            <p style={{ margin: 0, color: "var(--ink-secondary)", fontSize: 15 }}>
              মাল্টিমিডিয়া ক্লাসরুমে ৩ডি উদ্ভিদ কোষ, DNA বা প্রিজম ঘুরিয়ে দেখান। শিক্ষার্থীরা চোখের সামনে দেখলে ক্লাসে মনোযোগ ও প্রশ্ন করার আগ্রহ বহুগুণ বাড়ে।
            </p>
          </div>

          <div className="card card-pad">
            <div className="pillar-icon" style={{ background: "#E8F0F8", color: "#1E466E", marginBottom: 12 }}>
              <Smartphone size={22} />
            </div>
            <h2 style={{ fontSize: 20, marginBottom: 8 }}>হালকা ও মোবাইল ফ্রেন্ডলি</h2>
            <p style={{ margin: 0, color: "var(--ink-secondary)", fontSize: 15 }}>
              ভারী ভিডিও ফাইল ডাউনলোডের ঝামেলা ছাড়াই কম ডেটায় চলার উপযোগী করে প্রতিটি অ্যানিমেশন, ৩ডি মডেল ও কুইজ তৈরি করা হয়েছে।
            </p>
          </div>
        </div>

        <div className="card card-pad" style={{ display: "flex", flexWrap: "wrap", alignItems: "center", justifyContent: "space-between", gap: 18 }}>
          <div>
            <h3 style={{ fontSize: 21, marginBottom: 6 }}>আপনি কি একজন শিক্ষক? আমাদের কনটেন্ট রিভিউ ও ভিডিও তৈরিতে যুক্ত হোন!</h3>
            <p style={{ margin: 0, color: "var(--ink-secondary)", fontSize: 15 }}>
              আপনার একটি ছোট্ট ব্যাখ্যা সারাদেশের হাজারো শিক্ষার্থীর পড়াশোনা সহজ করে দেবে।
            </p>
          </div>
          <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
            <Link href="/books" className="btn btn-primary btn-sm">
              <BookOpen size={15} /> বইয়ের তাক দেখুন
            </Link>
            <Link href="/videos" className="btn btn-secondary btn-sm">
              <Video size={15} /> ভিডিও লাইব্রেরি
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
