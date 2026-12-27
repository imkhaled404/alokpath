"use client";

import { useEffect, useState } from "react";
import { Pause, Play, RotateCcw, X } from "lucide-react";

export interface StorySlide {
  heading: string;
  subtitle: string;
  detail: string;
}

export interface StoryItem {
  id: string;
  kicker: string;
  title: string;
  duration: string;
  image: string;
  slides: StorySlide[];
}

export const PLATFORM_STORIES: Record<string, StoryItem> = {
  maya: {
    id: "maya",
    kicker: "আমাদের গল্প",
    title: "যে জানালায় আলো জ্বলে",
    duration: "৫:৪১",
    image: "/images/story-maya.jpg",
    slides: [
      {
        heading: "রাত এগারোটা · একটি নিঃশব্দ গ্রাম",
        subtitle: "পুরো গ্রাম ঘুমিয়ে গেছে, শুধু একটি জানালায় টিমটিমে আলো জ্বলছে।",
        detail: "অষ্টম শ্রেণির ছাত্রী মায়া কালকের বিজ্ঞান পরীক্ষার আগে 'সালোকসংশ্লেষণ' আর 'কোষ বিভাজন' মুখস্থ করার চেষ্টা করছে।",
      },
      {
        heading: "পাশে বুঝিয়ে দেওয়ার কেউ নেই",
        subtitle: "বইয়ের সাদা-কালো লাইনগুলো মায়ার মাথায় ঠিকমতো ছবি তৈরি করতে পারছিল না।",
        detail: "শহরের মতো প্রাইভেট টিউটর বা কোচিংয়ের সুযোগ তার গ্রামে নেই। কিন্তু সে বুঝতে চায় — শুধু মুখস্থ নয়!",
      },
      {
        heading: "বইয়ের পাতা যখন জীবন্ত হয়ে উঠল",
        subtitle: "বাবার সাধারণ স্মার্টফোনে আলোকপাঠ খুলে মায়া প্রথমবার ৩ডি উদ্ভিদ কোষ ঘুরিয়ে দেখল!",
        detail: "ক্লোরোপ্লাস্ট আর মাইটোকন্ড্রিয়া যেন চোখের সামনে জীবন্ত হয়ে কথা বলতে শুরু করল।",
      },
      {
        heading: "যার বাড়িতে গৃহশিক্ষক নেই, তার জন্যও একজন শিক্ষক",
        subtitle: "আলোকপাঠ তৈরি হয়েছে বাংলাদেশের প্রতিটি মায়ার জন্য — সহজ বাংলায়, প্রথম থেকে দ্বাদশ শ্রেণি পর্যন্ত।",
        detail: "পাঠ্যবইয়ের প্রতিটি অধ্যায় এখন অ্যানিমেশন, ৩ডি মডেল, খেলা আর সৃজনশীল অনুশীলনীতে সবার হাতের মুঠোয়।",
      },
    ],
  },
  niloy: {
    id: "niloy",
    kicker: "কীভাবে শিখবে",
    title: "পাঁচটি সহজ উপায়: দাদির কাঁথার ফোঁড়",
    duration: "৬:০৫",
    image: "/images/story-niloy.jpg",
    slides: [
      {
        heading: "“আমাকে দিয়ে হবে না!”",
        subtitle: "গণিতের ভগ্নাংশ আর জ্যামিতি না পেরে খাতা ছুড়ে ফেলেছিল নিলয়।",
        detail: "পুরো অধ্যায় একসাথে দেখে তার মনে হচ্ছিল এটা অসম্ভব কঠিন।",
      },
      {
        heading: "দাদির নকশিকাঁথার শিক্ষা",
        subtitle: "দাদি হেসে বললেন: ‘দ্যাখ ভাই, এত বড় কাঁথা কিন্তু একবারে হয় না — একটা একটা ফোঁড় দিতে হয়!’",
        detail: "একটা ছোট দৃশ্য দেখো, তারপর একটা ৩ডি মডেল ঘোরাও, তারপর ছোট্ট একটা খেলা খেলো।",
      },
      {
        heading: "পাঁচটি ধাপে যেকোনো অধ্যায় আয়ত্ত",
        subtitle: "১) পাঠ্যবই পড়ো → ২) ভিডিও-দৃশ্য দেখো → ৩) ৩ডি ও ল্যাব পরীক্ষা করো → ৪) কুইজ দাও → ৫) বইয়ের ভাষায় লেখো।",
        detail: "প্রতিদিন মাত্র ১৫ মিনিট এভাবে শিখলে কঠিন বিজ্ঞান ও গণিতও গল্পের মতো সহজ হয়ে যায়!",
      },
    ],
  },
  parents: {
    id: "parents",
    kicker: "অভিভাবকদের জন্য",
    title: "এক প্রবাসী বাবার শেখার গল্প",
    duration: "৫:৪৪",
    image: "/images/parents-teachers.jpg",
    slides: [
      {
        heading: "সন্তানের পড়া বুঝিয়ে দেওয়ার ইচ্ছা",
        subtitle: "অনেক বাবা-মাই চান সন্তানের চতুর্থ বা সপ্তম শ্রেণির পড়াটা একটু বুঝিয়ে দিতে।",
        detail: "কিন্তু নতুন পাঠ্যবইয়ের অধ্যায়গুলো অনেক সময় মনে থাকে না বা কাজের ব্যস্ততায় সময় মেলে না।",
      },
      {
        heading: "পাঠ্যবইয়ের সঙ্গে, বদলে নয়",
        subtitle: "আলোকপাঠের ৩ মিনিটের বাংলা অ্যানিমেশন দেখে অভিভাবক নিজেই ৫ মিনিটে ধারণাটা ঝালিয়ে নিতে পারেন।",
        detail: "তারপর সন্তানের সাথে বসে মূল পাঠ্যবই মিলিয়ে পড়লে শেখা হয় দ্বিগুণ আনন্দদায়ক ও নিরাপদ।",
      },
    ],
  },
  teachers: {
    id: "teachers",
    kicker: "শিক্ষকদের জন্য",
    title: "শ্রেণিকক্ষে জীবন্ত প্রজেক্টর ও হাতে-কলমে ল্যাব",
    duration: "৬:৩৩",
    image: "/images/hero-lamp-study.jpg",
    slides: [
      {
        heading: "ব্ল্যাকবোর্ডের ছবি যখন ঘুরতে শুরু করে",
        subtitle: "চক দিয়ে বোর্ডে ৩ডি DNA বা প্রিজম আঁকা সবসময় সহজ নয়।",
        detail: "কিন্তু মোবাইল বা মাল্টিমিডিয়া ক্লাসরুমে আলোকপাঠের ৩ডি মডেল ঘুরিয়ে দেখালে পেছনের বেঞ্চের শিক্ষার্থীও মুগ্ধ হয়ে শোনে।",
      },
      {
        heading: "আপনার ক্লাস লেকচার পৌঁছে দিন সারাদেশে",
        subtitle: "যেকোনো অধ্যায়ের নিচে ‘নিজের লেকচার ভিডিও যুক্ত করুন’ বাটনে চাপ দিয়ে আপনার লেকচার সিরিজ বা ইউটিউব লিংক যুক্ত করুন।",
        detail: "অভিজ্ঞ শিক্ষকদের প্রতিটি লেকচার সারা বাংলাদেশের শিক্ষার্থীদের জন্য আলোর পথ দেখাবে।",
      },
    ],
  },
};

interface Props {
  story: StoryItem | null;
  onClose: () => void;
}

export default function StoryVideoModal({ story, onClose }: Props) {
  const [index, setIndex] = useState(0);
  const [playing, setPlaying] = useState(true);

  useEffect(() => {
    setIndex(0);
    setPlaying(true);
  }, [story?.id]);

  useEffect(() => {
    if (!story || !playing) return;
    const timer = setInterval(() => {
      setIndex((prev) => {
        if (prev + 1 >= story.slides.length) {
          setPlaying(false);
          return prev;
        }
        return prev + 1;
      });
    }, 4200);
    return () => clearInterval(timer);
  }, [story, playing]);

  useEffect(() => {
    if (!story) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [story, onClose]);

  if (!story) return null;
  const slide = story.slides[index] ?? story.slides[0];

  return (
    <div
      className="modal-backdrop"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={story.title}
    >
      <div
        className="modal-box"
        style={{ maxWidth: 760, padding: 0, overflow: "hidden" }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="video-stage" style={{ borderRadius: 0, border: "none" }}>
          <div className="story-modal-stage">
            <img
              src={story.image}
              alt={story.title}
              style={{
                position: "absolute",
                inset: 0,
                width: "100%",
                height: "100%",
                objectFit: "cover",
                filter: "brightness(0.54)",
                transform: `scale(${1 + index * 0.03})`,
                transition: "transform 1.2s ease",
              }}
            />

            <div
              style={{
                position: "absolute",
                inset: 0,
                pointerEvents: "none",
                display: "flex",
                flexDirection: "column",
                justifyContent: "flex-end",
                padding: "24px 28px",
                background: "linear-gradient(to top, rgba(10,18,15,0.92) 0%, transparent 65%)",
              }}
            >
              <span style={{ fontSize: 13, color: "#f6c97a", fontWeight: 600, marginBottom: 6 }}>
                {story.kicker} · দৃশ্য {index + 1} / {story.slides.length}
              </span>
              <h3 style={{ color: "#fff", fontSize: 25, marginBottom: 8 }}>{slide.heading}</h3>
              <p style={{ color: "#fff8eb", fontSize: 17, margin: "0 0 6px", fontWeight: 500 }}>
                {slide.subtitle}
              </p>
              <p style={{ color: "#bfd3ca", fontSize: 14.5, margin: 0 }}>{slide.detail}</p>
            </div>

            <button
              type="button"
              onClick={onClose}
              aria-label="বন্ধ করুন"
              style={{
                position: "absolute",
                top: 16,
                right: 16,
                zIndex: 10,
                width: 38,
                height: 38,
                borderRadius: "50%",
                border: "1px solid rgba(255,255,255,0.35)",
                background: "rgba(15,24,20,0.85)",
                color: "#fff",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                cursor: "pointer",
              }}
            >
              <X size={18} />
            </button>
          </div>

          <div className="video-controls">
            <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
              <button
                type="button"
                className="btn btn-primary btn-sm"
                onClick={() => {
                  if (index + 1 >= story.slides.length && !playing) {
                    setIndex(0);
                    setPlaying(true);
                  } else {
                    setPlaying((p) => !p);
                  }
                }}
              >
                {playing ? <Pause size={15} /> : <Play size={15} />}
                <span>{playing ? "বিরতি" : "চালান"}</span>
              </button>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() => {
                  setIndex(0);
                  setPlaying(true);
                }}
              >
                <RotateCcw size={14} />
                <span>শুরু থেকে</span>
              </button>
            </div>

            <div style={{ display: "flex", gap: 6 }}>
              {story.slides.map((_, i) => (
                <button
                  key={i}
                  type="button"
                  onClick={() => {
                    setIndex(i);
                    setPlaying(false);
                  }}
                  aria-label={`দৃশ্য ${i + 1}`}
                  style={{
                    width: i === index ? 28 : 10,
                    height: 10,
                    borderRadius: 999,
                    border: "none",
                    background: i === index ? "#d9822b" : "rgba(255,255,255,0.28)",
                    cursor: "pointer",
                    transition: "width 0.2s ease, background 0.2s ease",
                  }}
                />
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
