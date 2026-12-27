import Link from "next/link";
import {
  ArrowRight,
  BarChart3,
  BookOpen,
  Box,
  Film,
  Gamepad2,
  HelpCircle,
  Palette,
  Sparkles,
  Video,
} from "lucide-react";
import {
  getBooks,
  getGradesWithCounts,
  getPlatformStats,
  getSubscriptionPlans,
} from "@/lib/queries";
import { getPlatformSettings } from "@/lib/auth";
import { formatBdt, toBn } from "@/lib/bn";
import BookCard from "@/components/BookCard";
import {
  HomeBookshelfSection,
  HomeParentsTeachersSection,
  HomeStorySection,
} from "@/components/HomeInteractiveSections";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const [stats, grades, featuredBooks, plans, settings] = await Promise.all([
    getPlatformStats(),
    getGradesWithCounts(),
    getBooks({ featuredOnly: true }),
    getSubscriptionPlans(),
    getPlatformSettings(),
  ]);

  const monthlyPlan = plans.find((p) => p.code === "monthly");
  const monthlyPrice = monthlyPlan?.price_bdt ?? 30;
  const paywallEnabled = settings.paywall_enabled === "true";

  const pillars = [
    {
      icon: Film,
      color: "#0F6E56",
      bg: "#E6F4EF",
      title: "ভিডিও-দৃশ্য",
      desc: "বাংলা উপশিরোনামসহ ছোট অ্যানিমেশন — যেমন “মশা কামড়ালে দেহে কী ঘটে?” বা “পাতার ভেতর সূর্যের আলোয় রান্না!”",
    },
    {
      icon: Box,
      color: "#C85A24",
      bg: "#FCEDED",
      title: "৩ডি মডেল",
      desc: "ভাইরাস, উদ্ভিদ কোষ, DNA, প্রিজম, সৌরজগৎ — আঙুল বা মাউস দিয়ে ৩৬০° ঘুরিয়ে ভেতরটা দেখো।",
    },
    {
      icon: BarChart3,
      color: "#1E466E",
      bg: "#E8F0F8",
      title: "চার্ট ও চিত্র",
      desc: "তুলনা, তরঙ্গদৈর্ঘ্য আর সংখ্যা এক নজরে — পাঠ্যবইয়ের চিত্র নতুন করে ইন্টারঅ্যাকটিভভাবে আঁকা।",
    },
    {
      icon: Gamepad2,
      color: "#D9822B",
      bg: "#FDF2E3",
      title: "খেলা ও কাজ",
      desc: "মেলাও, সাজাও, স্লাইডার টেনে ওহমের সূত্র বা সালোকসংশ্লেষণ পরীক্ষা করো — বইয়ের “কাজ”গুলো হাতে-কলমে।",
    },
    {
      icon: HelpCircle,
      color: "#0D7C66",
      bg: "#E3F6F1",
      title: "কুইজ ও সৃজনশীল প্রশ্ন",
      desc: "বহুনির্বাচনি (MCQ), সংক্ষিপ্ত ও বোর্ড পরীক্ষার সৃজনশীল (উদ্দীপক + ক, খ, গ, ঘ) — সঙ্গে উত্তরের ইঙ্গিত।",
    },
    {
      icon: Palette,
      color: "#9A4A24",
      bg: "#FBF0E6",
      title: "বয়স বুঝে ডিজাইন",
      desc: "প্রাথমিকের ছোটদের জন্য রঙিন খেলাঘর, মাধ্যমিকের জন্য বিজ্ঞান ল্যাব, আর বড়দের জন্য পরীক্ষামুখী প্রস্তুতি।",
    },
  ];

  return (
    <>
      {/* Hero Section */}
      <section className="hero-section">
        <div className="container">
          <div className="hero-grid">
            <div>
              <div className="hero-meta">
                প্রথম থেকে দ্বাদশ শ্রেণি · সম্পূর্ণ বাংলায় · এনসিটিবি পাঠ্যক্রম অনুসরণে
              </div>
              <h1 className="hero-title">বইয়ের পাতা এখন জীবন্ত!</h1>
              <p className="hero-lead">
                পাঠ্যবইয়ের প্রতিটি অধ্যায় এখানে হয়ে ওঠে অ্যানিমেশন, ৩ডি মডেল, চার্ট আর খেলা। একজন ঘরের শিক্ষকের মতো ধাপে ধাপে, সহজ বাংলায় — বয়স বুঝে সাজানো।
              </p>

              <div className="hero-cta-row">
                <Link href="/books" id="hero-open-bookshelf" className="btn btn-primary">
                  <BookOpen size={18} />
                  <span>বইয়ের তাক খুলে দেখো</span>
                </Link>
                <Link
                  href="/lessons/class7-sci-mosquito"
                  id="hero-demo-lesson"
                  className="btn btn-secondary"
                >
                  <Sparkles size={17} color="#C85A24" />
                  <span>একটি জীবন্ত পাঠ দেখো</span>
                </Link>
              </div>

              <div className="hero-stats-strip">
                <div className="stat-item">
                  <span className="stat-value">১২টি</span>
                  <span className="stat-label">শ্রেণি (১ম–১২শ)</span>
                </div>
                <div className="stat-item">
                  <span className="stat-value">{toBn(stats.books)}টি</span>
                  <span className="stat-label">সক্রিয় পাঠ্যবই</span>
                </div>
                <div className="stat-item">
                  <span className="stat-value">{toBn(stats.lessons)}টি</span>
                  <span className="stat-label">ইন্টারঅ্যাকটিভ পাঠ</span>
                </div>
                <div className="stat-item">
                  <span className="stat-value">{toBn(stats.approvedVideos)}টি</span>
                  <span className="stat-label">শিক্ষকের লেকচার</span>
                </div>
              </div>
            </div>

            <div className="hero-art-frame">
              <img
                src="/images/hero-lamp-study.jpg"
                alt="জানালার পাশে টেবিল ল্যাম্পের আলোয় জীবন্ত পাঠ্যবই"
              />
              <div className="hero-art-caption">
                <span>
                  <strong style={{ color: "var(--ink-primary)" }}>এখনই ঘুরে দেখো:</strong> ৩ডি উদ্ভিদ কোষ, সৌরজগৎ, ওহমের সূত্র ও DNA
                </span>
                <Link
                  href="/lessons/ssc-physics-ohms-law"
                  style={{ color: "var(--brand-emerald)", fontWeight: 700, whiteSpace: "nowrap" }}
                >
                  খোলো →
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Two Story Videos Section */}
      <section className="section section-warm">
        <div className="container">
          <div className="section-header">
            <span className="section-eyebrow">আমাদের গল্প ও শেখার পথ</span>
            <h2 className="section-title">একটি ছোট্ট গল্পে জানো আলোকপাঠের কথা</h2>
            <p className="section-subtitle">
              কেন আলোকপাঠ তৈরি হলো, আর কীভাবে প্রতিদিন মাত্র ১৫ মিনিটে কঠিন অধ্যায় সহজ হয়ে উঠবে।
            </p>
          </div>

          <HomeStorySection />
        </div>
      </section>

      {/* 3-Step Guide */}
      <section className="section">
        <div className="container">
          <div className="section-header">
            <span className="section-eyebrow">কীভাবে শিখবে</span>
            <h2 className="section-title">তিন ধাপে পৌঁছে যাও তোমার অধ্যায়ে</h2>
          </div>

          <div className="steps-grid">
            <div className="card step-card">
              <div className="step-num">১</div>
              <h3>শ্রেণি বাছো</h3>
              <p>
                তাকে সাজানো আছে প্রথম থেকে দ্বাদশ শ্রেণি (নবম-দশম আর একাদশ-দ্বাদশের বই একসাথে)। তোমার শ্রেণির বাক্সে চাপ দাও।
              </p>
            </div>
            <div className="card step-card">
              <div className="step-num" style={{ background: "var(--brand-ochre-soft)", color: "#a15211" }}>
                ২
              </div>
              <h3>বই বাছো</h3>
              <p>
                বাংলা, গণিত, বিজ্ঞান, পদার্থবিজ্ঞান, জীববিজ্ঞান… তোমার চেনা পাঠ্যবইয়ের প্রচ্ছদ দেখে বইটি খোলো।
              </p>
            </div>
            <div className="card step-card">
              <div className="step-num" style={{ background: "var(--brand-navy-soft)", color: "var(--brand-navy)" }}>
                ৩
              </div>
              <h3>অধ্যায় পড়ো, দেখো, খেলো</h3>
              <p>
                সূচিপত্র থেকে অধ্যায় বেছে নাও — শিক্ষকের লেকচার সিরিজ ও দৃশ্য দেখো, ৩ডি মডেল ঘোরাও, ল্যাবে পরীক্ষা করো ও কুইজ দাও।
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* 6 Interactive Elements Inside Every Lesson */}
      <section className="section section-warm">
        <div className="container">
          <div className="section-header">
            <span className="section-eyebrow">পাঠে যা থাকে</span>
            <h2 className="section-title">প্রতিটি অধ্যায় যেন একটি ছোট্ট অভিযান</h2>
            <p className="section-subtitle">
              বইয়ের কথাগুলোই থাকে — শুধু বোঝানো হয় চোখে দেখে, হাতে-কলমে করে।
            </p>
          </div>

          <div className="pillars-grid">
            {pillars.map((p) => {
              const Icon = p.icon;
              return (
                <div key={p.title} className="card pillar-card">
                  <div className="pillar-icon" style={{ background: p.bg, color: p.color }}>
                    <Icon size={21} />
                  </div>
                  <h3>{p.title}</h3>
                  <p>{p.desc}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Interactive Bookshelf by Class */}
      <section className="section" id="bookshelf">
        <div className="container">
          <div className="section-header">
            <span className="section-eyebrow">বইয়ের তাক</span>
            <h2 className="section-title">কোন শ্রেণিতে পড়ো? তোমার বইটি খুঁজে নাও</h2>
            <p className="section-subtitle">
              বাক্সে চাপ দিলেই সেই শ্রেণির সব পাঠ্যবই ও প্রস্তুত অধ্যায় খুলে যাবে।
            </p>
          </div>

          <HomeBookshelfSection grades={grades} />

          <div style={{ marginTop: 48 }}>
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: 12, marginBottom: 20 }}>
              <h3 style={{ fontSize: 23 }}>জনপ্রিয় ও সদ্য প্রস্তুত পাঠ্যবই</h3>
              <Link href="/books" className="btn btn-ghost">
                <span>সব বই দেখো</span>
                <ArrowRight size={15} />
              </Link>
            </div>
            <div className="books-grid">
              {featuredBooks.slice(0, 8).map((book) => (
                <BookCard key={book.id} book={book} />
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Teacher Lecture Series Section (No AI — Real Teachers!) */}
      <section className="section" style={{ paddingTop: 12 }}>
        <div className="container">
          <div className="contributor-box">
            <div>
              <span
                style={{
                  display: "inline-block",
                  fontSize: 13,
                  fontWeight: 700,
                  color: "#f6c97a",
                  marginBottom: 10,
                }}
              >
                শিক্ষকদের ক্লাস লেকচার সিরিজ · আসল শিক্ষকের পাঠদান
              </span>
              <h2>আপনার ক্লাস লেকচার, সারাদেশের শিক্ষার্থীর আলো</h2>
              <p>
                কোনো কৃত্রিম এআই ভিডিও নয় — অভিজ্ঞ শিক্ষকেরা নিজেরাই প্রতিটি অধ্যায়ের ওপর ধারাবাহিক লেকচার সিরিজ রেকর্ড করে সরাসরি আপলোড করেন অথবা ইউটিউব লিংক যুক্ত করেন। এতে গ্রামের একজন শিক্ষার্থীও ঘরে বসে দেশের সেরা শিক্ষকদের ক্লাস করতে পারে।
              </p>

              <div style={{ display: "flex", flexWrap: "wrap", gap: 12, alignItems: "center" }}>
                <Link href="/videos" className="btn btn-amber">
                  <Video size={17} />
                  <span>লেকচার সিরিজ দেখো ({toBn(stats.approvedVideos)})</span>
                </Link>
                <Link
                  href="/videos#submit-lecture"
                  className="btn btn-secondary"
                  style={{ background: "rgba(255,255,255,0.1)", color: "#fff", borderColor: "rgba(255,255,255,0.22)" }}
                >
                  শিক্ষক হিসেবে লেকচার যুক্ত করুন
                </Link>
              </div>
            </div>

            <div className="contrib-steps">
              <div className="contrib-step">
                <span className="contrib-step-num">১</span>
                <span>যেকোনো শ্রেণির অধ্যায় বা পাঠের ওপর নিজের ক্লাস লেকচার রেকর্ড করুন</span>
              </div>
              <div className="contrib-step">
                <span className="contrib-step-num">২</span>
                <span>লেকচার সিরিজ আকারে (পর্ব ১, ২, ৩...) সরাসরি আপলোড দিন অথবা ইউটিউব লিংক যুক্ত করুন</span>
              </div>
              <div className="contrib-step">
                <span className="contrib-step-num">৩</span>
                <span>অ্যাডমিন যাচাই করে অনুমোদন দিলেই সংশ্লিষ্ট অধ্যায়ের সাথে যুক্ত হয়ে সারাদেশের শিক্ষার্থীরা দেখবে</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Parents & Teachers Section */}
      <section className="section section-warm">
        <div className="container">
          <HomeParentsTeachersSection />
        </div>
      </section>

      {/* Free-to-Paid Transparent Bangladesh Pricing Preview */}
      <section className="section">
        <div className="container">
          <div
            className="card"
            style={{
              padding: "36px 34px",
              display: "flex",
              flexWrap: "wrap",
              alignItems: "center",
              justifyContent: "space-between",
              gap: 24,
              background: "linear-gradient(135deg, #fffdf9 0%, #f1f8f5 100%)",
            }}
          >
            <div style={{ maxWidth: 660 }}>
              <span className="badge badge-green" style={{ marginBottom: 12 }}>
                {paywallEnabled ? "সাশ্রয়ী প্রিপেইড প্ল্যান চালু আছে" : "ফ্রি লঞ্চ অফার চলছে · সবার জন্য উন্মুক্ত"}
              </span>
              <h2 style={{ fontSize: 28, marginBottom: 10 }}>
                এখন সম্পূর্ণ বিনামূল্যে, ভবিষ্যতেও মাসে মাত্র {formatBdt(monthlyPrice)} থেকে!
              </h2>
              <p style={{ margin: 0, color: "var(--ink-secondary)", fontSize: 16 }}>
                বাংলাদেশের প্রতিটি শিক্ষার্থীর নাগালে রাখতে আমরা অটো-রিকারিং ঝামেলা ছাড়াই সহজ প্রিপেইড পাস (১ মাস, ৩ মাস, ১ বছর — বিকাশ/নগদ/রকেট) ব্যবস্থা প্রথম দিন থেকেই যুক্ত করে রেখেছি।
              </p>
            </div>
            <div style={{ display: "flex", gap: 12, flexWrap: "wrap" }}>
              <Link href="/pricing" className="btn btn-primary">
                <span>প্ল্যান ও বিকাশ পেমেন্ট দেখুন</span>
                <ArrowRight size={16} />
              </Link>
              <Link href="/auth" className="btn btn-secondary">
                ফ্রি অ্যাকাউন্ট খুলুন
              </Link>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
