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
import HeroAnimatedShelf from "@/components/HeroAnimatedShelf";
import WoodenCounters3D from "@/components/WoodenCounters3D";
import {
  HomeBookshelfSection,
  HomeParentsTeachersSection,
  HomeStorySection,
} from "@/components/HomeInteractiveSections";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const [stats, grades, allBooks, plans, settings] = await Promise.all([
    getPlatformStats(),
    getGradesWithCounts(),
    getBooks(),
    getSubscriptionPlans(),
    getPlatformSettings(),
  ]);

  const featuredBooks = allBooks.filter((b) => b.is_featured);
  const monthlyPlan = plans.find((p) => p.code === "monthly");
  const monthlyPrice = monthlyPlan?.price_bdt ?? 30;
  const paywallEnabled = settings.paywall_enabled === "true";

  // 6 porashona.bd-style colored-top-bar feature pillars
  const pillars = [
    {
      icon: Film,
      color: "#ff5d8f",
      bg: "#ffe8f0",
      title: "ভিডিও-দৃশ্য ও শিক্ষকের লেকচার",
      desc: "বাংলা উপশিরোনামসহ অ্যানিমেশন দৃশ্য এবং অভিজ্ঞ শিক্ষকদের ধারাবাহিক ক্লাস লেকচার সিরিজ।",
    },
    {
      icon: Box,
      color: "#7b5cff",
      bg: "#efeaff",
      title: "৩ডি মডেল",
      desc: "ভাইরাস, উদ্ভিদ কোষ, DNA, প্রিজম, সৌরজগৎ — আঙুল বা মাউস দিয়ে ৩৬০° ঘুরিয়ে ভেতরটা দেখো।",
    },
    {
      icon: BarChart3,
      color: "#38bdf8",
      bg: "#e6f6fe",
      title: "চার্ট ও চিত্র",
      desc: "তুলনা, তরঙ্গদৈর্ঘ্য আর সংখ্যা এক নজরে — পাঠ্যবইয়ের চিত্র নতুন করে ইন্টারঅ্যাকটিভভাবে আঁকা।",
    },
    {
      icon: Gamepad2,
      color: "#3ddc97",
      bg: "#e3faef",
      title: "খেলা ও ভার্চুয়াল ল্যাব",
      desc: "মেলাও, সাজাও, স্লাইডার টেনে ওহমের সূত্র বা সালোকসংশ্লেষণ পরীক্ষা করো — বইয়ের “কাজ”গুলো হাতে-কলমে।",
    },
    {
      icon: HelpCircle,
      color: "#f59e0b",
      bg: "#fef5dc",
      title: "কুইজ ও সৃজনশীল প্রশ্ন",
      desc: "বহুনির্বাচনি (MCQ), সংক্ষিপ্ত ও বোর্ড পরীক্ষার সৃজনশীল (উদ্দীপক + ক, খ, গ, ঘ) — সঙ্গে উত্তরের ইঙ্গিত।",
    },
    {
      icon: Palette,
      color: "#ff8a3d",
      bg: "#fff0e5",
      title: "বয়স বুঝে ডিজাইন",
      desc: "প্রাথমিকের ছোটদের জন্য রঙিন খেলাঘর, মাধ্যমিকের জন্য বিজ্ঞান ল্যাব, আর বড়দের জন্য পরীক্ষামুখী প্রস্তুতি।",
    },
  ];

  const counterItems = [
    { value: 12, label: "শ্রেণি (১ম–১২শ)" },
    { value: stats.books, label: "সক্রিয় পাঠ্যবই" },
    { value: stats.chapters, label: "প্রস্তুত অধ্যায়" },
    { value: stats.lessons, label: "ইন্টারঅ্যাকটিভ পাঠ" },
    { value: stats.approvedVideos, label: "শিক্ষকের লেকচার সিরিজ" },
    { value: stats.users, label: "নিবন্ধিত শিক্ষার্থী" },
  ];

  return (
    <>
      {/* Hero Section with Animated Wooden Bookshelf & Floating Chips */}
      <section className="hero-section">
        <div className="container">
          <div className="hero-grid">
            <div>
              <div className="hero-meta">
                প্রথম থেকে দ্বাদশ শ্রেণি · সম্পূর্ণ বাংলায় · এনসিটিবি পাঠ্যক্রম
              </div>
              <h1 className="hero-title">
                বইয়ের পাতা এখন <span className="hero-highlight">জীবন্ত!</span>
              </h1>
              <p className="hero-lead">
                পাঠ্যবইয়ের প্রতিটি অধ্যায় এখানে হয়ে ওঠে অ্যানিমেশন, ৩ডি মডেল, চার্ট, খেলা আর অভিজ্ঞ শিক্ষকদের লেকচার সিরিজ। একজন ঘরের শিক্ষকের মতো ধাপে ধাপে, সহজ বাংলায় — বয়স বুঝে সাজানো।
              </p>

              <div className="hero-cta-row">
                <a href="#bookshelf" id="hero-open-bookshelf" className="btn btn-primary">
                  <BookOpen size={18} />
                  <span>বইয়ের তাক খুলে দেখো</span>
                </a>
                <Link
                  href="/lessons/class7-sci-mosquito"
                  id="hero-demo-lesson"
                  className="btn btn-secondary"
                >
                  <Sparkles size={17} color="#be123c" />
                  <span>একটি জীবন্ত পাঠ দেখো</span>
                </Link>
              </div>

              <div className="hero-stats-strip">
                <div className="stat-item">
                  <span className="stat-value">১২টি</span>
                  <span className="stat-label">শ্রেণি</span>
                </div>
                <div className="stat-item">
                  <span className="stat-value">{toBn(stats.books)}টি</span>
                  <span className="stat-label">পাঠ্যবই</span>
                </div>
                <div className="stat-item">
                  <span className="stat-value">{toBn(stats.lessons)}টি</span>
                  <span className="stat-label">অধ্যায় ও পাঠ</span>
                </div>
                <div className="stat-item">
                  <span className="stat-value">{toBn(stats.approvedVideos)}টি</span>
                  <span className="stat-label">শিক্ষকের লেকচার</span>
                </div>
              </div>
            </div>

            <HeroAnimatedShelf />
          </div>
        </div>
      </section>

      {/* Two Story Videos Section */}
      <section className="section section-warm">
        <div className="container">
          <div className="section-header" data-reveal>
            <span className="section-eyebrow">আমাদের গল্প ও শেখার পথ</span>
            <h2 className="section-title">একটি ছোট্ট গল্পে জানো আলোকপাঠের কথা</h2>
            <p className="section-subtitle">
              কেন আলোকপাঠ তৈরি হলো, আর কীভাবে প্রতিদিন মাত্র ১৫ মিনিটে কঠিন অধ্যায় সহজ হয়ে উঠবে।
            </p>
          </div>

          <HomeStorySection />
        </div>
      </section>

      {/* Deep Teal 3D Wooden Block Live Counters */}
      <WoodenCounters3D items={counterItems} />

      {/* 3-Step Guide with Floating Saffron Badges */}
      <section className="section">
        <div className="container">
          <div className="section-header" data-reveal>
            <span className="section-eyebrow">কীভাবে শিখবে</span>
            <h2 className="section-title">তিন ধাপে পৌঁছে যাও তোমার অধ্যায়ে</h2>
          </div>

          <div className="steps-grid" style={{ paddingTop: 12 }}>
            <div className="card card-hover step-card" data-reveal>
              <div className="step-num">১</div>
              <h3>শ্রেণি বাছো</h3>
              <p>
                কাঠের তাকে সাজানো আছে প্রথম থেকে দ্বাদশ শ্রেণি (নবম-দশম আর একাদশ-দ্বাদশের বই একসাথে)। তোমার শ্রেণির বাক্সে চাপ দাও।
              </p>
            </div>
            <div className="card card-hover step-card" data-reveal>
              <div className="step-num">২</div>
              <h3>বই বাছো</h3>
              <p>
                বাংলা, গণিত, বিজ্ঞান, পদার্থবিজ্ঞান, জীববিজ্ঞান… তোমার চেনা পাঠ্যবইয়ের প্রচ্ছদ দেখে বইটি খোলো।
              </p>
            </div>
            <div className="card card-hover step-card" data-reveal>
              <div className="step-num">৩</div>
              <h3>অধ্যায় পড়ো, দেখো, খেলো</h3>
              <p>
                ২-পাতার খোলা সূচিপত্র থেকে অধ্যায় বেছে নাও — শিক্ষকের লেকচার ও অ্যানিমেশন দেখো, ৩ডি মডেল ঘোরাও, ল্যাবে পরীক্ষা করো ও কুইজ দাও।
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* 6 Animated Feature Pillars */}
      <section className="section section-warm">
        <div className="container">
          <div className="section-header" data-reveal>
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
                <div
                  key={p.title}
                  className="card pillar-card"
                  style={{ ["--pillar-color" as string]: p.color }}
                  data-reveal
                >
                  <div className="pillar-icon" style={{ background: p.bg, color: p.color }}>
                    <Icon size={22} />
                  </div>
                  <h3>{p.title}</h3>
                  <p>{p.desc}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Dark Wood Planks Interactive Bookshelf (porashona.bd signature!) */}
      <section className="shelf-sec" id="bookshelf">
        <div className="container">
          <div className="section-header" data-reveal>
            <span style={{ display: "inline-block", fontSize: 13.5, fontWeight: 700, color: "#f59e0b", marginBottom: 8 }}>
              কাঠের বইয়ের তাক
            </span>
            <h2 className="section-title">কোন শ্রেণিতে পড়ো? তোমার বইটি খুঁজে নাও</h2>
            <p style={{ margin: 0, color: "#e5cfa8", fontSize: 17 }}>
              বাক্সে চাপ দিলেই সেই শ্রেণির পাঠ্যবইগুলো কাঠের তাকে ভেসে উঠবে!
            </p>
          </div>

          <HomeBookshelfSection grades={grades} books={allBooks} />
        </div>
      </section>

      {/* Featured 3D Swinging Textbook Covers Showcase */}
      <section className="section">
        <div className="container">
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: 12, marginBottom: 24 }} data-reveal>
            <div>
              <span className="section-eyebrow">জনপ্রিয় পাঠ্যবই</span>
              <h2 className="section-title" style={{ marginBottom: 0 }}>সদ্য প্রস্তুত ইন্টারঅ্যাকটিভ বইসমূহ</h2>
            </div>
            <Link href="/books" className="btn btn-secondary btn-sm">
              <span>সব বই দেখো</span>
              <ArrowRight size={15} />
            </Link>
          </div>
          <div className="books-grid">
            {featuredBooks.slice(0, 8).map((book) => (
              <div key={book.id} data-reveal>
                <BookCard book={book} />
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Teacher Lecture Series Section (Dark Espresso) */}
      <section className="section" style={{ paddingTop: 12 }}>
        <div className="container">
          <div className="contributor-box" data-reveal>
            <div>
              <span
                style={{
                  display: "inline-block",
                  fontSize: 13.5,
                  fontWeight: 700,
                  color: "#ffd58a",
                  marginBottom: 10,
                }}
              >
                শিক্ষকদের ক্লাস লেকচার সিরিজ · আসল শিক্ষকের পাঠদান
              </span>
              <h2>আপনার ক্লাস লেকচার, সারাদেশের শিক্ষার্থীর আলো</h2>
              <p>
                কোনো কৃত্রিম এআই ভিডিও নয় — অভিজ্ঞ শিক্ষকেরা নিজেরাই প্রতিটি অধ্যায়ের ওপর ধারাবাহিক লেকচার সিরিজ রেকর্ড করে সাইটের নিজস্ব YouTube চ্যানেলে (Unlisted) আপলোড করেন অথবা ইউটিউব লিংক যুক্ত করেন। কেবল নিবন্ধিত শিক্ষার্থীরাই এখান থেকে দেখতে পারে।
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
                <span>ডিরেক্ট আপলোড দিন (সাইটের YouTube চ্যানেলে Unlisted হবে) অথবা ইউটিউব লিংক দিন</span>
              </div>
              <div className="contrib-step">
                <span className="contrib-step-num">৩</span>
                <span>অ্যাডমিন অনুমোদন দিলেই কেবল আলোকপাঠের লগইন করা শিক্ষার্থীরা দেখতে পারবে</span>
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

      {/* Transparent Prepaid Plan Banner */}
      <section className="section">
        <div className="container">
          <div
            className="card"
            data-reveal
            style={{
              padding: "36px 32px",
              display: "flex",
              flexWrap: "wrap",
              alignItems: "center",
              justifyContent: "space-between",
              gap: 24,
              background: "linear-gradient(135deg, #fffdf8 0%, #eaf6f4 100%)",
            }}
          >
            <div style={{ maxWidth: 660 }}>
              <span className="badge badge-green" style={{ marginBottom: 12 }}>
                {paywallEnabled ? "সাশ্রয়ী প্রিপেইড প্ল্যান চালু আছে" : "ফ্রি ইউজার আইডি · সাশ্রয়ী প্রিপেইড পাস"}
              </span>
              <h2 style={{ fontSize: "clamp(22px, 3vw, 28px)", marginBottom: 10 }}>
                ফ্রি ইউজার আইডি খুলে শুরু করুন — প্রিমিয়াম পাস মাসে মাত্র {formatBdt(monthlyPrice)} থেকে!
              </h2>
              <p style={{ margin: 0, color: "var(--ink-secondary)", fontSize: 16 }}>
                bKash, Nagad, SSLCommerz ও Rocket প্রিপেইড পেমেন্ট, প্রিন্টযোগ্য বিলের রসিদ এবং OWASP Top 10 নিরাপত্তা ব্যবস্থা।
              </p>
            </div>
            <div style={{ display: "flex", gap: 12, flexWrap: "wrap" }}>
              <Link href="/pricing" className="btn btn-primary">
                <span>প্ল্যান ও পেমেন্ট দেখুন</span>
                <ArrowRight size={16} />
              </Link>
              <Link href="/auth?mode=register" className="btn btn-secondary">
                ফ্রি ইউজার আইডি খুলুন
              </Link>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
