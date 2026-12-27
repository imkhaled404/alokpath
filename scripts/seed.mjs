import crypto from "crypto";
import fs from "fs";
import path from "path";
import { neon } from "@neondatabase/serverless";

// Load DATABASE_URL from .env.local if not set
if (!process.env.DATABASE_URL) {
  const envPath = path.join(process.cwd(), ".env.local");
  if (fs.existsSync(envPath)) {
    const content = fs.readFileSync(envPath, "utf-8");
    for (const line of content.split("\n")) {
      const m = line.match(/^DATABASE_URL=(.+)$/);
      if (m) process.env.DATABASE_URL = m[1].trim();
    }
  }
}

if (!process.env.DATABASE_URL) {
  console.error("DATABASE_URL is missing.");
  process.exit(1);
}

const sql = neon(process.env.DATABASE_URL);

function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString("hex");
  const derived = crypto.scryptSync(password, salt, 64).toString("hex");
  return `${salt}:${derived}`;
}

async function createSchema() {
  const statements = [
    `CREATE TABLE IF NOT EXISTS grades (
      id SERIAL PRIMARY KEY,
      slug TEXT UNIQUE NOT NULL,
      name_bn TEXT NOT NULL,
      short_label TEXT NOT NULL,
      stream TEXT NOT NULL DEFAULT 'general',
      age_group TEXT NOT NULL DEFAULT 'secondary',
      order_index INT NOT NULL,
      accent_color TEXT NOT NULL DEFAULT '#0F6E56'
    )`,
    `CREATE TABLE IF NOT EXISTS books (
      id SERIAL PRIMARY KEY,
      grade_id INT NOT NULL REFERENCES grades(id) ON DELETE CASCADE,
      slug TEXT UNIQUE NOT NULL,
      title_bn TEXT NOT NULL,
      subject_bn TEXT NOT NULL,
      stream TEXT NOT NULL DEFAULT 'general',
      cover_bg TEXT NOT NULL,
      cover_accent TEXT NOT NULL,
      cover_pattern TEXT NOT NULL DEFAULT 'geometric',
      description_bn TEXT NOT NULL,
      is_featured BOOLEAN NOT NULL DEFAULT FALSE
    )`,
    `CREATE TABLE IF NOT EXISTS chapters (
      id SERIAL PRIMARY KEY,
      book_id INT NOT NULL REFERENCES books(id) ON DELETE CASCADE,
      chapter_number INT NOT NULL,
      title_bn TEXT NOT NULL,
      summary_bn TEXT NOT NULL,
      UNIQUE(book_id, chapter_number)
    )`,
    `CREATE TABLE IF NOT EXISTS lessons (
      id SERIAL PRIMARY KEY,
      chapter_id INT NOT NULL REFERENCES chapters(id) ON DELETE CASCADE,
      lesson_number INT NOT NULL,
      slug TEXT UNIQUE NOT NULL,
      title_bn TEXT NOT NULL,
      duration_minutes INT NOT NULL DEFAULT 8,
      is_free BOOLEAN NOT NULL DEFAULT TRUE,
      content JSONB NOT NULL,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )`,
    `CREATE TABLE IF NOT EXISTS users (
      id SERIAL PRIMARY KEY,
      name TEXT NOT NULL,
      phone TEXT UNIQUE NOT NULL,
      email TEXT,
      password_hash TEXT NOT NULL,
      role TEXT NOT NULL DEFAULT 'student',
      grade_slug TEXT,
      plan TEXT NOT NULL DEFAULT 'free',
      subscription_expires_at TIMESTAMPTZ,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )`,
    `CREATE TABLE IF NOT EXISTS sessions (
      token TEXT PRIMARY KEY,
      user_id INT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      expires_at TIMESTAMPTZ NOT NULL,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )`,
    `CREATE TABLE IF NOT EXISTS user_progress (
      id SERIAL PRIMARY KEY,
      user_id INT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      lesson_id INT NOT NULL REFERENCES lessons(id) ON DELETE CASCADE,
      completed BOOLEAN NOT NULL DEFAULT FALSE,
      quiz_score INT NOT NULL DEFAULT 0,
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      UNIQUE(user_id, lesson_id)
    )`,
    `CREATE TABLE IF NOT EXISTS community_videos (
      id SERIAL PRIMARY KEY,
      lesson_id INT REFERENCES lessons(id) ON DELETE SET NULL,
      author_name TEXT NOT NULL,
      author_district TEXT NOT NULL,
      author_role TEXT NOT NULL DEFAULT 'শিক্ষার্থী',
      title_bn TEXT NOT NULL,
      video_url TEXT NOT NULL,
      script_summary_bn TEXT NOT NULL,
      duration_label TEXT NOT NULL DEFAULT '৩:২০',
      tool_used TEXT NOT NULL DEFAULT 'Claude Code + Remotion',
      status TEXT NOT NULL DEFAULT 'pending',
      reviewer_note TEXT,
      views_count INT NOT NULL DEFAULT 0,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )`,
    `CREATE TABLE IF NOT EXISTS subscription_plans (
      id SERIAL PRIMARY KEY,
      code TEXT UNIQUE NOT NULL,
      name_bn TEXT NOT NULL,
      duration_days INT NOT NULL,
      price_bdt INT NOT NULL,
      badge_bn TEXT,
      features_bn JSONB NOT NULL,
      is_active BOOLEAN NOT NULL DEFAULT TRUE
    )`,
    `CREATE TABLE IF NOT EXISTS payments (
      id SERIAL PRIMARY KEY,
      user_id INT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      plan_code TEXT NOT NULL,
      amount_bdt INT NOT NULL,
      provider TEXT NOT NULL DEFAULT 'bkash',
      sender_phone TEXT NOT NULL,
      trx_id TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'pending',
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )`,
    `CREATE TABLE IF NOT EXISTS platform_settings (
      key TEXT PRIMARY KEY,
      value TEXT NOT NULL,
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )`,
    `CREATE INDEX IF NOT EXISTS idx_books_grade ON books(grade_id)`,
    `CREATE INDEX IF NOT EXISTS idx_chapters_book ON chapters(book_id)`,
    `CREATE INDEX IF NOT EXISTS idx_lessons_chapter ON lessons(chapter_id)`,
    `CREATE INDEX IF NOT EXISTS idx_community_status ON community_videos(status)`,
    `CREATE INDEX IF NOT EXISTS idx_payments_user ON payments(user_id)`
  ];

  for (const stmt of statements) {
    await sql.query(stmt);
  }
  console.log("✓ Schema ready");
}

// Rich Lesson Blueprints by topic archetype
function makeLessonContent({
  summary_bn,
  textbook_alignment_bn,
  key_points_bn,
  scene_type,
  video_title,
  video_steps,
  model_type,
  model_title,
  hotspots,
  chart_title,
  chart_subtitle,
  chart_unit,
  chart_points,
  chart_takeaway,
  activity,
  mcq,
  short,
  creative,
}) {
  return {
    summary_bn,
    textbook_alignment_bn,
    key_points_bn,
    video_scene: {
      title_bn: video_title,
      total_duration_label: "৩:৪৫",
      scene_type,
      steps: video_steps,
    },
    model_3d: {
      title_bn: model_title,
      instruction_bn: "মাউস বা আঙুল দিয়ে ঘুরিয়ে ৩৬০° দেখো এবং নিচের অংশগুলোতে চাপ দিয়ে কাজ জানো।",
      model_type,
      hotspots,
    },
    chart: {
      title_bn: chart_title,
      subtitle_bn: chart_subtitle,
      chart_type: "bar",
      unit_bn: chart_unit,
      points: chart_points,
      takeaway_bn: chart_takeaway,
    },
    activity,
    quizzes: {
      mcq,
      short,
      creative,
    },
  };
}

// Pre-crafted ultra-rich NCTB lessons
const RICH_LESSONS = {
  "mosquito-immunity": makeLessonContent({
    summary_bn:
      "মশা যখন ত্বকে কামড়ায়, তখন তার লালার মাধ্যমে জীবাণু শরীরে ঢোকার চেষ্টা করে। আমাদের দেহের শ্বেত রক্তকণিকা ও রোগপ্রতিরোধ ব্যবস্থা কীভাবে সাথে সাথে যুদ্ধে নামে — তা অ্যানিমেশন ও ৩ডি মডেলের মাধ্যমে ধাপে ধাপে শেখা।",
    textbook_alignment_bn: "সপ্তম শ্রেণি · বিজ্ঞান · অধ্যায় ১ (নিম্নশ্রেণির জীব ও রোগপ্রতিরোধ) · পৃষ্ঠা ৮–১৪",
    key_points_bn: [
      "অ্যানোফিলিস ও এডিস মশার কামড়ে যথাক্রমে ম্যালেরিয়া ও ডেঙ্গু জীবাণু ছড়ায়।",
      "ত্বক হলো দেহের প্রথম প্রতিরক্ষা প্রাচীর; ক্ষত হলে শ্বেত রক্তকণিকা সেখানে ছুটে আসে।",
      "অ্যান্টিবডি তৈরি হয়ে নির্দিষ্ট জীবাণুকে চিহ্নিত করে ধ্বংস করে।",
      "জমে থাকা পরিষ্কার পানিতে এডিস মশা ডিম পাড়ে, তাই প্রতি ৩ দিনে পানি পাল্টানো জরুরি।",
    ],
    scene_type: "mosquito_immunity",
    video_title: "মশা কামড়ালে দেহে কী ঘটে?",
    video_steps: [
      {
        title_bn: "১. ত্বকের প্রাচীর ভেদ",
        duration_sec: 5,
        subtitle_bn: "স্ত্রী এডিস মশা রক্ত শুষে নেওয়ার সময় লালার সাথে ডেঙ্গু ভাইরাস রক্তে মিশে যায়।",
        narration_bn: "ত্বকের ওপর দিয়ে সূক্ষ্ম শুঁড় ঢুকিয়ে মশা কৈশিক নালি থেকে রক্ত টানে, আর তখনই জীবাণু প্রবেশ করে।",
        visual_focus: "entry",
        highlight_fact: "শুধুমাত্র স্ত্রী মশা ডিমের পুষ্টির জন্য রক্ত পান করে।",
      },
      {
        title_bn: "২. বিপদ সংকেত ও শ্বেত রক্তকণিকা",
        duration_sec: 5,
        subtitle_bn: "দেহের প্রহরী শ্বেত রক্তকণিকা (WBC) সংকেত পেয়ে রক্তনালি বেয়ে দ্রুত ছুটে আসে।",
        narration_bn: "হিস্টামিন নিঃসৃত হওয়ায় কামড়ের জায়গা লাল হয় ও চুলকায় — এটি আসলে শরীরের সতর্ক সংকেত!",
        visual_focus: "alarm",
        highlight_fact: "চুলকানি ও ফোলাভাব দেহের স্বাভাবিক প্রতিরোধ প্রতিক্রিয়া।",
      },
      {
        title_bn: "৩. অ্যান্টিবডির পাল্টা আক্রমণ",
        duration_sec: 6,
        subtitle_bn: "বি-কোষ বিশেষ অ্যান্টিবডি বানিয়ে ভাইরাসগুলোকে ঘিরে ধরে নিষ্ক্রিয় করে।",
        narration_bn: "অ্যান্টিবডি তালা-চাবির মতো ভাইরাসের গায়ে লেগে যায় এবং ফ্যাগোসাইট সেটিকে গিলে ফেলে।",
        visual_focus: "antibody",
        highlight_fact: "একবার প্রতিরোধ তৈরি হলে মেমোরি কোষ সেই জীবাণুকে মনে রাখে।",
      },
      {
        title_bn: "৪. প্রতিরোধই সেরা সুরক্ষা",
        duration_sec: 5,
        subtitle_bn: "মশারি ব্যবহার এবং ফুলের টব বা ছাদে পানি জমতে না দেওয়াই সবচেয়ে কার্যকর উপায়।",
        narration_bn: "জীবাণু ছড়ানোর আগেই মশার বংশবিস্তার বন্ধ করলে আমরা পুরো পরিবার সুস্থ থাকতে পারি।",
        visual_focus: "prevention",
        highlight_fact: "এডিস মশা সাধারণত ভোরবেলা ও সন্ধ্যার আগে কামড়ায়।",
      },
    ],
    model_type: "virus_phage",
    model_title: "ভাইরাস ও অ্যান্টিবডি কণার ৩ডি মডেল",
    hotspots: [
      { id: "capsid", name_bn: "প্রোটিন আবরণ (ক্যাপসিড)", role_bn: "ভেতরের জেনেটিক উপাদান (RNA/DNA) কে সুরক্ষিত রাখে।", color: "#0F6E56" },
      { id: "spikes", name_bn: "স্পাইক প্রোটিন", role_bn: "এর সাহায্যে ভাইরাস পোষক কোষের গায়ে আটকে যায়।", color: "#C85A24" },
      { id: "core", name_bn: "জেনেটিক কোর", role_bn: "কোষের ভেতরে ঢুকে নতুন ভাইরাস তৈরির নির্দেশ দেয়।", color: "#D9822B" },
      { id: "tail", name_bn: "সংযোগ তন্তু", role_bn: "ব্যাকটেরিওফাজ ভাইরাস এই তন্তু দিয়ে জীবাণুর গায়ে বসে।", color: "#1E466E" },
    ],
    chart_title: "রোগপ্রতিরোধে দেহের প্রতিরক্ষা স্তর",
    chart_subtitle: "জীবাণু প্রবেশের পর কত দ্রুত কোন প্রতিরক্ষা কাজ শুরু করে (আপেক্ষিক সক্রিয়তা %)",
    chart_unit: "%",
    chart_points: [
      { label: "ত্বক ও মিউকাস", value: 95, color: "#0F6E56", note_bn: "প্রথম বাধা — ৯৫% জীবাণু বাইরেই আটকায়" },
      { label: "ফ্যাগোসাইট (WBC)", value: 82, color: "#D9822B", note_bn: "মিনিটের মধ্যেই জীবাণু গিলে ফেলে" },
      { label: "জ্বর ও প্রদাহ", value: 68, color: "#C85A24", note_bn: "তাপমাত্রা বাড়িয়ে জীবাণুর বৃদ্ধি ধীর করে" },
      { label: "অ্যান্টিবডি", value: 92, color: "#1E466E", note_bn: "নির্দিষ্ট জীবাণু ধ্বংস ও স্মৃতি সংরক্ষণ" },
    ],
    chart_takeaway: "ত্বকের প্রাথমিক বাধা অতিক্রম করলে শ্বেত রক্তকণিকা ও অ্যান্টিবডি যৌথভাবে শরীরকে রক্ষা করে।",
    activity: {
      title_bn: "খেলা: জীবাণু ও বাহক মেলাও",
      instruction_bn: "বাম দিকের প্রতিটি রোগ বা কোষের সাথে ডান দিকের সঠিক জোড়া নির্বাচন করে মেলাও।",
      kind: "match_pairs",
      pairs: [
        { left: "এডিস মশা", right: "ডেঙ্গু ভাইরাসের বাহক" },
        { left: "অ্যানোফিলিস মশা", right: "ম্যালেরিয়া জীবাণুর বাহক" },
        { left: "শ্বেত রক্তকণিকা", right: "দেহের প্রহরী ও জীবাণু ভক্ষক" },
        { left: "অ্যান্টিবডি", right: "জীবাণু নিষ্ক্রিয়কারী বিশেষ প্রোটিন" },
      ],
    },
    mcq: [
      {
        id: "m1",
        question_bn: "ডেঙ্গু রোগের ভাইরাস কোন মশার মাধ্যমে মানুষের দেহে ছড়ায়?",
        options: ["কিউলেক্স মশা", "স্ত্রী এডিস মশা", "পুরুষ অ্যানোফিলিস মশা", "মাছি"],
        correct_index: 1,
        hint_bn: "এই মশার গায়ে সাদা-কালো ডোরাকাটা দাগ থাকে এবং পরিষ্কার জমে থাকা পানিতে জন্মায়।",
        explanation_bn: "স্ত্রী এডিস ইজিপ্টাই মশা ডেঙ্গু ভাইরাসের প্রধান বাহক।",
      },
      {
        id: "m2",
        question_bn: "রক্তের কোন কণিকাকে 'দেহের প্রহরী সৈনিক' বলা হয়?",
        options: ["লোহিত রক্তকণিকা", "শ্বেত রক্তকণিকা", "অণুচক্রিকা", "রক্তরস"],
        correct_index: 1,
        hint_bn: "এটি জীবাণুকে ফ্যাগোসাইটোসিস প্রক্রিয়ায় ধ্বংস করে।",
        explanation_bn: "শ্বেত রক্তকণিকা (WBC) জীবাণু ধ্বংস করে ও অ্যান্টিবডি তৈরি করে শরীর রক্ষা করে।",
      },
      {
        id: "m3",
        question_bn: "ভাইরাসকে কেন 'অকোষীয় জীব' বলা হয়?",
        options: [
          "এতে কোষপ্রাচীর, সাইটোপ্লাজম ও সুগঠিত নিউক্লিয়াস নেই",
          "এটি শুধু পানিতে বাস করে",
          "এর আকার অনেক বড়",
          "এটি সালোকসংশ্লেষণ করে",
        ],
        correct_index: 0,
        hint_bn: "ভাইরাসের দেহ কেবল প্রোটিন আবরণ ও নিউক্লিক অ্যাসিড নিয়ে গঠিত।",
        explanation_bn: "ভাইরাসে কোষীয় অঙ্গাণু অনুপস্থিত থাকায় একে অকোষীয় বলা হয়।",
      },
    ],
    short: [
      {
        id: "s1",
        question_bn: "মশা কামড়ালে ত্বকের সেই অংশ লাল হয়ে ফুলে যায় ও চুলকায় কেন?",
        hint_bn: "রক্তে নিঃসৃত 'হিস্টামিন' নামক রাসায়নিক পদার্থের কথা ভাবো।",
        answer_bn: "মশার লালার প্রোটিনের বিরুদ্ধে দেহের রোগপ্রতিরোধ ব্যবস্থা হিস্টামিন নিঃসরণ করে। এতে রক্তনালি প্রসারিত হয় এবং শ্বেত রক্তকণিকা দ্রুত সেখানে পৌঁছায়, যার ফলে জায়গাটি লাল হয় ও চুলকায়।",
      },
      {
        id: "s2",
        question_bn: "বাড়ির আশেপাশে ডেঙ্গু প্রতিরোধে তিনটি করণীয় লেখো।",
        hint_bn: "পানি জমার স্থান ও মশারির ব্যবহার উল্লেখ করো।",
        answer_bn: "১) ফুলের টব, টায়ার বা বালতিতে ৩ দিনের বেশি পানি জমতে না দেওয়া। ২) দিনে ও রাতে ঘুমানোর সময় মশারি ব্যবহার করা। ৩) বাড়ির আঙিনা ও নর্দমা পরিষ্কার রাখা।",
      },
    ],
    creative: {
      stem_bn: "বর্ষাকালে রাফিদের বাড়ির ছাদে পুরোনো টবে বৃষ্টির পানি জমে ছিল। কয়েকদিন পর রাফির তীব্র জ্বর, মাথাব্যথা ও শরীর ব্যথা শুরু হলে ডাক্তার রক্ত পরীক্ষা করে জানালেন তার রক্তে অণুচক্রিকার পরিমাণ কমে গেছে।",
      parts: [
        {
          label: "ক",
          marks: 1,
          question_bn: "অণুজীব কাকে বলে?",
          hint_bn: "খালি চোখে দেখা যায় না এমন জীব।",
          answer_bn: "যেসব অতি ক্ষুদ্র জীব খালি চোখে দেখা যায় না, দেখার জন্য অণুবীক্ষণ যন্ত্রের প্রয়োজন হয়, তাদের অণুজীব বলে।",
        },
        {
          label: "খ",
          marks: 2,
          question_bn: "ভাইরাসকে জীব ও জড়ের মধ্যবর্তী অবস্থা বলা হয় কেন?",
          hint_bn: "পোষক দেহের বাইরে ও ভেতরে ভাইরাসের আচরণ লেখো।",
          answer_bn: "পোষক দেহের বাইরে ভাইরাস জড় পদার্থের মতো নিষ্ক্রিয় থাকে, কিন্তু জীবিত কোষের ভেতরে প্রবেশ করলে বংশবিস্তার করতে পারে। তাই ভাইরাসকে জীব ও জড়ের সেতুবন্ধন বলা হয়।",
        },
        {
          label: "গ",
          marks: 3,
          question_bn: "উদ্দীপকের রাফি কোন রোগে আক্রান্ত হয়েছে? রোগটি কীভাবে তার দেহে ছড়াল ব্যাখ্যা করো।",
          hint_bn: "ছাদে জমে থাকা পরিষ্কার পানি ও অণুচক্রিকা কমে যাওয়ার লক্ষণ মেলাও।",
          answer_bn: "রাফি ডেঙ্গু জ্বরে আক্রান্ত হয়েছে। ছাদে টবের জমে থাকা পরিষ্কার পানিতে স্ত্রী এডিস মশা ডিম পাড়ে ও বংশবিস্তার করে। জীবাণুবাহী এডিস মশা রাফিকে কামড়ালে লালার মাধ্যমে ডেঙ্গু ভাইরাস তার রক্তে প্রবেশ করে এবং অণুচক্রিকা কমিয়ে দেয়।",
        },
        {
          label: "ঘ",
          marks: 4,
          question_bn: "রাফিদের এলাকার সবাইকে এই রোগ থেকে সুরক্ষিত রাখতে কী কী সচেতনতামূলক পদক্ষেপ নেওয়া উচিত বলে তুমি মনে করো?",
          hint_bn: "ব্যক্তিগত সুরক্ষা, পরিচ্ছন্নতা অভিযান ও সামাজিক সচেতনতা যুক্ত করো।",
          answer_bn: "এলাকার সকল বাসার ছাদ, টব, এসি ও ফ্রিজের ট্রে নিয়মিত পরিষ্কার রাখতে হবে যেন ৩ দিনের বেশি পানি না জমে। সাপ্তাহিক পরিচ্ছন্নতা অভিযান পরিচালনা, জানালায় নেট লাগানো, দিনে-রাতে মশারি ব্যবহার এবং জ্বর হলে অবহেলা না করে চিকিৎসকের পরামর্শ নেওয়ার মাধ্যমে পুরো এলাকা সুরক্ষিত রাখা সম্ভব।",
        },
      ],
    },
  }),

  "plant-cell": makeLessonContent({
    summary_bn:
      "প্রতিটি উদ্ভিদ ও প্রাণী অসংখ্য ক্ষুদ্র কোষ দিয়ে গঠিত। একটি আদর্শ উদ্ভিদ কোষের কোষপ্রাচীর, ক্লোরোপ্লাস্ট, মাইটোকন্ড্রিয়া ও নিউক্লিয়াস কীভাবে একসাথে জীবনকে সচল রাখে — ৩ডি কোষ ঘুরিয়ে ভেতরটা দেখো।",
    textbook_alignment_bn: "ষষ্ঠ শ্রেণি · বিজ্ঞান · অধ্যায় ৩ (উদ্ভিদ ও প্রাণীর কোষীয় সংগঠন) · পৃষ্ঠা ২৩–৩১",
    key_points_bn: [
      "কোষ হলো জীবদেহের গঠন ও কাজের একক; রবার্ট হুক ১৬৬৫ সালে কোষ আবিষ্কার করেন।",
      "উদ্ভিদ কোষে সেলুলোজ নির্মিত দৃঢ় কোষপ্রাচীর ও ক্লোরোপ্লাস্ট থাকে, যা প্রাণী কোষে নেই।",
      "মাইটোকন্ড্রিয়াকে কোষের 'শক্তিঘর' (Powerhouse) বলা হয়।",
      "নিউক্লিয়াস কোষের সমস্ত জৈবিক কাজ নিয়ন্ত্রণ করে এবং বংশগতির বৈশিষ্ট্য বহন করে।",
    ],
    scene_type: "plant_cell",
    video_title: "কোষের ভেতরে একটি শহর!",
    video_steps: [
      {
        title_bn: "১. কোষপ্রাচীর: শহরের দুর্গ",
        duration_sec: 5,
        subtitle_bn: "উদ্ভিদ কোষের বাইরে শক্ত সেলুলোজের দেয়াল থাকে যা গাছকে সোজা হয়ে দাঁড়াতে সাহায্য করে।",
        narration_bn: "একটি উদ্ভিদ কোষকে কল্পনা করো ছোট্ট একটি শহর হিসেবে — যার চারপাশে আছে মজবুত কোষপ্রাচীর।",
        visual_focus: "wall",
        highlight_fact: "প্রাণী কোষে কোনো কোষপ্রাচীর থাকে না।",
      },
      {
        title_bn: "২. ক্লোরোপ্লাস্ট: সৌর রান্নাঘর",
        duration_sec: 5,
        subtitle_bn: "সবুজ ক্লোরোফিল সূর্যের আলো ধরে নিয়ে পানি ও কার্বন ডাই-অক্সাইড থেকে খাবার বানায়।",
        narration_bn: "ক্লোরোপ্লাস্টের কারণেই গাছের পাতা সবুজ দেখায় এবং পৃথিবীর সব জীবের জন্য খাদ্য তৈরি হয়।",
        visual_focus: "chloroplast",
        highlight_fact: "ক্লোরোপ্লাস্ট কেবল উদ্ভিদ ও কিছু শৈবালে পাওয়া যায়।",
      },
      {
        title_bn: "৩. মাইটোকন্ড্রিয়া: বিদ্যুৎকেন্দ্র",
        duration_sec: 5,
        subtitle_bn: "শ্বসনের মাধ্যমে খাদ্য ভেঙে কোষের কাজের জন্য ATP শক্তি উৎপাদন করে মাইটোকন্ড্রিয়া।",
        narration_bn: "এই অঙ্গাণু না থাকলে কোষ কোনো কাজ করার শক্তি পেত না, তাই এর নাম শক্তিঘর!",
        visual_focus: "mitochondria",
        highlight_fact: "মাইটোকন্ড্রিয়ার ভেতরে ভাঁজ করা অংশকে ক্রিস্টি বলে।",
      },
      {
        title_bn: "৪. নিউক্লিয়াস: নিয়ন্ত্রণ কক্ষ",
        duration_sec: 5,
        subtitle_bn: "কোষের কেন্দ্রবিন্দু নিউক্লিয়াস সব অঙ্গাণুকে নির্দেশনা দেয় ও বংশগতির তথ্য ধরে রাখে।",
        narration_bn: "উদ্ভিদ কোষে বড় কোষগহ্বর থাকায় নিউক্লিয়াস সাধারণত কিছুটা একপাশে অবস্থান করে।",
        visual_focus: "nucleus",
        highlight_fact: "নিউক্লিয়াসের ভেতরে ক্রোমোজোম ও DNA থাকে।",
      },
    ],
    model_type: "plant_cell",
    model_title: "উদ্ভিদ কোষের ৩ডি অ্যানাটমি",
    hotspots: [
      { id: "wall", name_bn: "কোষপ্রাচীর (Cell Wall)", role_bn: "সেলুলোজ দিয়ে তৈরি শক্ত বাইরের আবরণ যা কোষকে নির্দিষ্ট আকৃতি ও দৃঢ়তা দেয়।", color: "#0F6E56" },
      { id: "nucleus", name_bn: "নিউক্লিয়াস (Nucleus)", role_bn: "কোষের প্রাণকেন্দ্র; সব জৈবিক ক্রিয়া নিয়ন্ত্রণ করে।", color: "#C85A24" },
      { id: "chloroplast", name_bn: "ক্লোরোপ্লাস্ট (Chloroplast)", role_bn: "সূর্যের আলোর সাহায্যে সালোকসংশ্লেষণ প্রক্রিয়ায় খাদ্য তৈরি করে।", color: "#2D9D78" },
      { id: "vacuole", name_bn: "কোষগহ্বর (Vacuole)", role_bn: "কোষরস, পানি ও খনিজ লবণ সঞ্চয় করে রাখে।", color: "#3B82A6" },
      { id: "mito", name_bn: "মাইটোকন্ড্রিয়া", role_bn: "কোষের শক্তিঘর — শ্বসনের মাধ্যমে শক্তি উৎপাদন করে।", color: "#D9822B" },
    ],
    chart_title: "উদ্ভিদ কোষের আয়তনে অঙ্গাণুসমূহের অংশ",
    chart_subtitle: "একটি পরিণত উদ্ভিদ কোষে কোন অংশ কতটুকু জায়গা দখল করে (%)",
    chart_unit: "%",
    chart_points: [
      { label: "কোষগহ্বর", value: 55, color: "#3B82A6", note_bn: "পরিণত উদ্ভিদ কোষের অর্ধেকের বেশি জুড়ে থাকে" },
      { label: "সাইটোপ্লাজম", value: 20, color: "#0F6E56", note_bn: "জেলির মতো তরল যেখানে অঙ্গাণু ভাসে" },
      { label: "ক্লোরোপ্লাস্ট", value: 12, color: "#2D9D78", note_bn: "খাদ্য তৈরির সবুজ কারখানা" },
      { label: "নিউক্লিয়াস", value: 8, color: "#C85A24", note_bn: "কোষের নিয়ন্ত্রণ কেন্দ্র" },
      { label: "মাইটোকন্ড্রিয়া", value: 5, color: "#D9822B", note_bn: "শক্তি উৎপাদন কেন্দ্র" },
    ],
    chart_takeaway: "বড় কেন্দ্রীয় কোষগহ্বর ও দৃঢ় কোষপ্রাচীর উদ্ভিদ কোষকে প্রাণী কোষ থেকে সহজেই আলাদা করে।",
    activity: {
      title_bn: "খেলা: কোষের অঙ্গাণু ও কাজ মেলাও",
      instruction_bn: "প্রতিটি অঙ্গাণুর নামের সাথে তার সঠিক কাজটি মেলাও।",
      kind: "match_pairs",
      pairs: [
        { left: "মাইটোকন্ড্রিয়া", right: "কোষের শক্তিঘর" },
        { left: "ক্লোরোপ্লাস্ট", right: "সালোকসংশ্লেষণে খাদ্য তৈরি" },
        { left: "নিউক্লিয়াস", right: "কোষের সব কাজ নিয়ন্ত্রণ" },
        { left: "কোষপ্রাচীর", right: "সেলুলোজ নির্মিত দৃঢ় আবরণ" },
      ],
    },
    mcq: [
      {
        id: "pc1",
        question_bn: "নিচের কোন অঙ্গাণুটি শুধু উদ্ভিদ কোষে থাকে, প্রাণী কোষে থাকে না?",
        options: ["নিউক্লিয়াস", "মাইটোকন্ড্রিয়া", "ক্লোরোপ্লাস্ট", "সাইটোপ্লাজম"],
        correct_index: 2,
        hint_bn: "গাছ নিজের খাবার নিজে তৈরি করতে পারে এই অঙ্গাণুর জন্য।",
        explanation_bn: "ক্লোরোপ্লাস্ট ও কোষপ্রাচীর উদ্ভিদ কোষের অনন্য বৈশিষ্ট্য।",
      },
      {
        id: "pc2",
        question_bn: "কে সর্বপ্রথম 'কোষ' (Cell) আবিষ্কার ও নামকরণ করেন?",
        options: ["আইজ্যাক নিউটন", "রবার্ট হুক", "চার্লস ডারউইন", "লুই পাস্তুর"],
        correct_index: 1,
        hint_bn: "১৬৬৫ সালে বোতলের কর্ক পরীক্ষা করতে গিয়ে তিনি এটি দেখেন।",
        explanation_bn: "ইংরেজ বিজ্ঞানী রবার্ট হুক ১৬৬৫ সালে অণুবীক্ষণ যন্ত্রে কোষ আবিষ্কার করেন।",
      },
    ],
    short: [
      {
        id: "pcs1",
        question_bn: "উদ্ভিদ কোষ ও প্রাণী কোষের দুটি প্রধান পার্থক্য লেখো।",
        hint_bn: "কোষপ্রাচীর, প্লাস্টিড এবং কোষগহ্বরের আকার তুলনা করো।",
        answer_bn: "১) উদ্ভিদ কোষে সেলুলোজ নির্মিত কোষপ্রাচীর ও ক্লোরোপ্লাস্ট থাকে, প্রাণী কোষে থাকে না। ২) উদ্ভিদ কোষে বড় কেন্দ্রীয় কোষগহ্বর থাকে, প্রাণী কোষে কোষগহ্বর ছোট বা অনুপস্থিত।",
      },
    ],
    creative: {
      stem_bn: "বিজ্ঞান ক্লাসে শিক্ষক অণুবীক্ষণ যন্ত্রে দুটি নমুনা দেখালেন। 'ক' নমুনায় পুরু প্রাচীর ও সবুজ কণিকা দেখা গেল, কিন্তু 'খ' নমুনায় পুরু প্রাচীর নেই এবং কোষগহ্বর খুবই ছোট।",
      parts: [
        { label: "ক", marks: 1, question_bn: "কোষ কাকে বলে?", hint_bn: "জীবদেহের একক।", answer_bn: "জীবদেহের গঠন ও কাজের একককে কোষ বলে।" },
        { label: "খ", marks: 2, question_bn: "মাইটোকন্ড্রিয়াকে কোষের শক্তিঘর বলা হয় কেন?", hint_bn: "শ্বসন ও শক্তি উৎপাদন।", answer_bn: "মাইটোকন্ড্রিয়ার ভেতরে শ্বসনের মাধ্যমে খাদ্যবস্তু জারিত হয়ে কোষের প্রয়োজনীয় সকল শক্তি (ATP) উৎপন্ন হয়, তাই একে কোষের শক্তিঘর বলে।" },
        { label: "গ", marks: 3, question_bn: "উদ্দীপকের 'ক' ও 'খ' নমুনা দুটি শনাক্ত করে তাদের চিহ্নিত বৈশিষ্ট্য ব্যাখ্যা করো।", hint_bn: "পুরু প্রাচীর ও সবুজ কণিকা কোন কোষে থাকে?", answer_bn: "'ক' নমুনাটি উদ্ভিদ কোষ, কারণ এতে কোষপ্রাচীর ও ক্লোরোপ্লাস্ট রয়েছে। 'খ' নমুনাটি প্রাণী কোষ, কারণ এতে কোষপ্রাচীর অনুপস্থিত ও কোষগহ্বর অতি ক্ষুদ্র।" },
        { label: "ঘ", marks: 4, question_bn: "'ক' নমুনার সবুজ কণিকাটি অনুপস্থিত থাকলে জীবজগতে কী প্রভাব পড়ত — বিশ্লেষণ করো।", hint_bn: "সালোকসংশ্লেষণ, খাদ্য ও অক্সিজেন সরবরাহ।", answer_bn: "ক্লোরোপ্লাস্ট না থাকলে উদ্ভিদ সালোকসংশ্লেষণ প্রক্রিয়ায় খাদ্য ও অক্সিজেন তৈরি করতে পারত না। ফলে শাকাহারী ও মাংসাশী সকল প্রাণী খাদ্যাভাবে এবং বায়ুমণ্ডলে অক্সিজেনের অভাবে সমগ্র জীবজগত বিলুপ্ত হয়ে যেত।" },
      ],
    },
  }),

  "solar-system": makeLessonContent({
    summary_bn:
      "সূর্যকে কেন্দ্র করে আটটি গ্রহ, উপগ্রহ ও ধূমকেতু কীভাবে নির্দিষ্ট কক্ষপথে ঘুরছে এবং পৃথিবীতে দিন-রাত ও ঋতু পরিবর্তন কীভাবে হয় — ৩ডি সৌরজগৎ ঘুরিয়ে দেখো।",
    textbook_alignment_bn: "পঞ্চম শ্রেণি · প্রাথমিক বিজ্ঞান · অধ্যায় ৮ (মহাবিশ্ব) · পৃষ্ঠা ৫২–৫৯",
    key_points_bn: [
      "সূর্য একটি নক্ষত্র যার নিজস্ব আলো ও তাপ আছে; পৃথিবীসহ ৮টি গ্রহ সূর্যকে প্রদক্ষিণ করে।",
      "পৃথিবীর নিজ অক্ষের ওপর ঘূর্ণনকে আহ্নিক গতি বলে — এর ফলে দিন ও রাত হয় (২৪ ঘণ্টা)।",
      "সূর্যের চারদিকে পৃথিবীর ঘূর্ণনকে বার্ষিক গতি বলে — এর ফলে ঋতু পরিবর্তন হয় (৩৬৫ দিন ৬ ঘণ্টা)।",
      "পৃথিবী থেকে সূর্যের দূরত্ব প্রায় ১৫ কোটি কিলোমিটার; আলো আসতে প্রায় ৮ মিনিট সময় লাগে।",
    ],
    scene_type: "solar_system",
    video_title: "সূর্য, পৃথিবী ও দিন-রাতের গল্প",
    video_steps: [
      {
        title_bn: "১. সূর্য ও আট গ্রহ",
        duration_sec: 5,
        subtitle_bn: "বুধ, শুক্র, পৃথিবী, মঙ্গল, বৃহস্পতি, শনি, ইউরেনাস ও নেপচুন — সূর্যকে ঘিরে ঘুরছে।",
        narration_bn: "আমাদের সৌরজগতের কেন্দ্রে আছে বিশাল জ্বলন্ত নক্ষত্র সূর্য।",
        visual_focus: "orbits",
        highlight_fact: "বৃহস্পতি সৌরজগতের সবচেয়ে বড় গ্রহ।",
      },
      {
        title_bn: "২. আহ্নিক গতি: দিন ও রাত",
        duration_sec: 5,
        subtitle_bn: "পৃথিবী লাটিমের মতো নিজ অক্ষে ঘোরে; যে পাশ সূর্যের দিকে থাকে সেখানে দিন, উল্টো পাশে রাত!",
        narration_bn: "বাংলাদেশে যখন সকাল, আমেরিকায় তখন গভীর রাত — এর কারণ পৃথিবীর আহ্নিক গতি।",
        visual_focus: "day_night",
        highlight_fact: "একবার নিজ অক্ষে ঘুরতে পৃথিবীর ২৩ ঘণ্টা ৫৬ মিনিট লাগে।",
      },
      {
        title_bn: "৩. বার্ষিক গতি ও ছয় ঋতু",
        duration_sec: 5,
        subtitle_bn: "পৃথিবী ২৩.৫° হেলে সূর্যকে প্রদক্ষিণ করে বলেই গ্রীষ্ম, বর্ষা, শরৎ ও শীত আসে।",
        narration_bn: "পৃথিবীর অক্ষ হেলে না থাকলে সারা বছর একই ঋতু থাকত!",
        visual_focus: "seasons",
        highlight_fact: "পৃথিবীর একমাত্র প্রাকৃতিক উপগ্রহ হলো চাঁদ।",
      },
    ],
    model_type: "solar_system",
    model_title: "সৌরজগতের ৩ডি কক্ষপথ",
    hotspots: [
      { id: "sun", name_bn: "সূর্য (Sun)", role_bn: "সৌরজগতের কেন্দ্রের নক্ষত্র, আলো ও তাপের প্রধান উৎস।", color: "#E59824" },
      { id: "earth", name_bn: "পৃথিবী (Earth)", role_bn: "সূর্য থেকে তৃতীয় গ্রহ; পানি ও অক্সিজেন থাকায় এখানে প্রাণ আছে।", color: "#2A7B9B" },
      { id: "mars", name_bn: "মঙ্গল (Mars)", role_bn: "লোহার অক্সাইডের কারণে একে লাল গ্রহ বলা হয়।", color: "#C85A24" },
      { id: "saturn", name_bn: "শনি (Saturn)", role_bn: "বরফ ও পাথরের উজ্জ্বল বলয় (Ring) ঘেরা বিশাল গ্যাসীয় গ্রহ।", color: "#D4A359" },
    ],
    chart_title: "গ্রহগুলোর সূর্য প্রদক্ষিণের সময়কাল",
    chart_subtitle: "পৃথিবীর বছরের তুলনায় কয়েকটি গ্রহের এক বছর (পৃথিবী-দিন/বছর অনুপাত)",
    chart_unit: " দিন (আপেক্ষিক স্কেল)",
    chart_points: [
      { label: "বুধ", value: 88, color: "#8C8275", note_bn: "৮৮ দিনে সূর্য প্রদক্ষিণ করে" },
      { label: "শুক্র", value: 225, color: "#D9822B", note_bn: "২২৫ দিনে এক বছর" },
      { label: "পৃথিবী", value: 365, color: "#0F6E56", note_bn: "৩৬৫ দিন ৬ ঘণ্টায় এক বছর" },
      { label: "মঙ্গল", value: 687, color: "#C85A24", note_bn: "৬৮৭ দিনে এক বছর" },
    ],
    chart_takeaway: "সূর্য থেকে গ্রহের দূরত্ব যত বাড়ে, তার কক্ষপথ তত বড় হয় এবং প্রদক্ষিণে বেশি সময় লাগে।",
    activity: {
      title_bn: "খেলা: গ্রহ ও বৈশিষ্ট্য মেলাও",
      instruction_bn: "প্রতিটি জ্যোতিষ্কের সাথে তার সঠিক পরিচয়টি মেলাও।",
      kind: "match_pairs",
      pairs: [
        { left: "সূর্য", right: "নিজস্ব আলো আছে এমন নক্ষত্র" },
        { left: "শনি", right: "উজ্জ্বল বলয়যুক্ত গ্রহ" },
        { left: "আহ্নিক গতি", right: "দিন ও রাত হওয়ার কারণ" },
        { left: "বার্ষিক গতি", right: "ঋতু পরিবর্তনের কারণ" },
      ],
    },
    mcq: [
      {
        id: "sol1",
        question_bn: "পৃথিবীতে দিন ও রাত হওয়ার প্রধান কারণ কী?",
        options: ["চাঁদের গতি", "পৃথিবীর আহ্নিক গতি", "পৃথিবীর বার্ষিক গতি", "সূর্যের ঘূর্ণন"],
        correct_index: 1,
        hint_bn: "নিজ অক্ষের চারদিকে লাটিমের মতো ঘোরাকে কী গতি বলে?",
        explanation_bn: "পৃথিবী ২৪ ঘণ্টায় নিজ অক্ষে একবার ঘুরে আসে, একে আহ্নিক গতি বলে; এর ফলে দিন-রাত হয়।",
      },
      {
        id: "sol2",
        question_bn: "সূর্য থেকে পৃথিবীতে আলো পৌঁছাতে প্রায় কত সময় লাগে?",
        options: ["২ মিনিট", "৮ মিনিট", "৩০ মিনিট", "১ ঘণ্টা"],
        correct_index: 1,
        hint_bn: "আলোর বেগ প্রতি সেকেন্ডে ৩ লক্ষ কিলোমিটার এবং দূরত্ব ১৫ কোটি কিমি।",
        explanation_bn: "সূর্য থেকে পৃথিবীতে আলো আসতে প্রায় ৮ মিনিট ২০ সেকেন্ড লাগে।",
      },
    ],
    short: [
      {
        id: "sols1",
        question_bn: "গ্রহ ও নক্ষত্রের মধ্যে মূল পার্থক্য কী?",
        hint_bn: "নিজস্ব আলো আছে কি না চিন্তা করো।",
        answer_bn: "নক্ষত্রের নিজস্ব আলো ও তাপ আছে (যেমন: সূর্য), কিন্তু গ্রহের নিজস্ব আলো নেই — গ্রহ নক্ষত্রের আলোয় আলোকিত হয় (যেমন: পৃথিবী)।",
      },
    ],
    creative: {
      stem_bn: "পঞ্চম শ্রেণির ছাত্রী মিনা অন্ধকার ঘরে একটি টর্চলাইট জ্বালিয়ে তার সামনে একটি গ্লোব আস্তে আস্তে ঘোরাল। সে দেখল গ্লোবের অর্ধেক আলোকিত ও বাকি অর্ধেক অন্ধকার থাকছে।",
      parts: [
        { label: "ক", marks: 1, question_bn: "সৌরজগতে মোট কয়টি গ্রহ আছে?", hint_bn: "বুধ থেকে নেপচুন।", answer_bn: "সৌরজগতে মোট ৮টি গ্রহ আছে।" },
        { label: "খ", marks: 2, question_bn: "চাঁদকে উপগ্রহ বলা হয় কেন?", hint_bn: "চাঁদ কাকে কেন্দ্র করে ঘোরে?", answer_bn: "যে জ্যোতিষ্ক কোনো গ্রহকে কেন্দ্র করে ঘুরে, তাকে উপগ্রহ বলে। চাঁদ পৃথিবীকে কেন্দ্র করে ঘোরে বলে চাঁদ পৃথিবীর উপগ্রহ।" },
        { label: "গ", marks: 3, question_bn: "মিনার পরীক্ষায় টর্চলাইট ও গ্লোব যথাক্রমে কী নির্দেশ করছে এবং এর মাধ্যমে কী প্রমাণিত হয়?", hint_bn: "সূর্য, পৃথিবী ও দিন-রাত।", answer_bn: "টর্চলাইট সূর্যকে এবং গ্লোব পৃথিবীকে নির্দেশ করছে। গ্লোব ঘোরানোর ফলে আলোকিত অংশে দিন ও অন্ধকার অংশে রাত হয় — এর মাধ্যমে পৃথিবীর আহ্নিক গতির ফলে দিন-রাত হওয়ার প্রক্রিয়া প্রমাণিত হয়।" },
        { label: "ঘ", marks: 4, question_bn: "পৃথিবীর আহ্নিক গতি হঠাৎ থেমে গেলে আমাদের জীবনে কী ঘটত বলে তুমি মনে করো?", hint_bn: "এক পাশে চিরদিন দিন ও প্রচণ্ড গরম, অন্য পাশে চিরদিন রাত ও বরফ।", answer_bn: "আহ্নিক গতি থেমে গেলে পৃথিবীর এক পাশে সবসময় সূর্যের আলো থাকত এবং প্রচণ্ড তাপে প্রাণী ও উদ্ভিদ বাঁচতে পারত না। অপর পাশে চিরস্থায়ী অন্ধকার ও হিমশীতল ঠাণ্ডা বিরাজ করত। ফলে পৃথিবী বসবাসের অযোগ্য হয়ে যেত।" },
      ],
    },
  }),

  "ohms-law": makeLessonContent({
    summary_bn:
      "তড়িৎ প্রবাহ (I), বিভব পার্থক্য (V) এবং রোধ (R)-এর মধ্যকার জাদুকরী সম্পর্কই হলো ওহমের সূত্র (V = IR)। লাইভ সার্কিট স্লাইডার টেনে ভোল্টেজ ও রোধ বদলে দেখো কারেন্ট কীভাবে পরিবর্তিত হয়!",
    textbook_alignment_bn: "নবম-দশম শ্রেণি · পদার্থবিজ্ঞান · অধ্যায় ১১ (চল তড়িৎ) · পৃষ্ঠা ৩০৮–৩২২",
    key_points_bn: [
      "নির্দিষ্ট তাপমাত্রায় পরিবাহীর মধ্য দিয়ে প্রবাহিত তড়িৎ প্রবাহ দুই প্রান্তের বিভব পার্থক্যের সমানুপাতিক: I = V / R।",
      "তড়িৎ প্রবাহের একক অ্যাম্পিয়ার (A), বিভব পার্থক্যের একক ভোল্ট (V) এবং রোধের একক ওহম (Ω)।",
      "শ্রেণি বর্তনীতে (Series) তুল্য রোধ R_s = R₁ + R₂ এবং সমান্তরাল বর্তনীতে (Parallel) 1/R_p = 1/R₁ + 1/R₂।",
      "বাড়ির বৈদ্যুতিক সংযোগ সমান্তরাল বর্তনীতে দেওয়া হয় যাতে প্রতিটি যন্ত্র সমান ভোল্টেজ (২২০V) পায়।",
    ],
    scene_type: "ohms_law",
    video_title: "তারের ভেতরে ইলেকট্রনের দৌড় ও ওহমের সূত্র",
    video_steps: [
      {
        title_bn: "১. বিভব পার্থক্য (ভোল্টেজ): ধাক্কার শক্তি",
        duration_sec: 5,
        subtitle_bn: "ব্যাটারির দুই প্রান্তের বিভব পার্থক্য ইলেকট্রনগুলোকে তারের ভেতর দিয়ে ঠেলে নিয়ে যায়।",
        narration_bn: "উঁচু ট্যাংক থেকে নিচে পানি নামার মতোই উচ্চ বিভব থেকে নিম্ন বিভবে তড়িৎ প্রবাহিত হয়।",
        visual_focus: "voltage",
        highlight_fact: "ভোল্টেজ বাড়লে তড়িৎ প্রবাহ আনুপাতিক হারে বাড়ে।",
      },
      {
        title_bn: "২. রোধ (Resistance): পথের বাধা",
        duration_sec: 5,
        subtitle_bn: "তারের পরমাণুর সাথে ইলেকট্রনের ধাক্কায় যে বাধা সৃষ্টি হয়, তা-ই রোধ (R)।",
        narration_bn: "সরু বা লম্বা তারে রোধ বেশি হয়; রোধ বাড়লে কারেন্ট কমে যায়।",
        visual_focus: "resistance",
        highlight_fact: "তামা ও রুপার রোধ খুব কম বলে বৈদ্যুতিক তারে ব্যবহৃত হয়।",
      },
      {
        title_bn: "৩. V = I × R সমীকরণ",
        duration_sec: 6,
        subtitle_bn: "ভোল্টেজ ১২V এবং রোধ ৪Ω হলে বর্তনীতে কারেন্ট হবে I = ১২/৪ = ৩ অ্যাম্পিয়ার।",
        narration_bn: "এই একটিমাত্র সূত্র দিয়ে মোবাইল চার্জার থেকে ঘরের ফ্যান — সব হিসাব করা যায়!",
        visual_focus: "formula",
        highlight_fact: "বৈদ্যুতিক ক্ষমতা P = V × I = I²R।",
      },
    ],
    model_type: "atom_bohr",
    model_title: "পরিবাহী পরমাণু ও মুক্ত ইলেকট্রনের ৩ডি মডেল",
    hotspots: [
      { id: "nucleus", name_bn: "নিউক্লিয়াস (প্রোটন + নিউট্রন)", role_bn: "ধনাত্মক চার্জযুক্ত কেন্দ্র যা ইলেকট্রনকে আকর্ষণ করে।", color: "#C85A24" },
      { id: "inner", name_bn: "ভেতরের কক্ষপথ", role_bn: "স্থিতিশীল ইলেকট্রনসমূহ শক্তভাবে আবদ্ধ থাকে।", color: "#1E466E" },
      { id: "valence", name_bn: "মুক্ত (যোজ্যতা) ইলেকট্রন", role_bn: "বাইরের কক্ষপথের এই ইলেকট্রনগুলোই তড়িৎ প্রবাহ সৃষ্টি করে!", color: "#0F6E56" },
    ],
    chart_title: "বিভিন্ন পদার্থের তড়িৎ পরিবাহিতা তুলনা",
    chart_subtitle: "কোন পদার্থ কত সহজে তড়িৎ প্রবাহিত হতে দেয় (আপেক্ষিক স্কেল)",
    chart_unit: "%",
    chart_points: [
      { label: "রুপা (Ag)", value: 100, color: "#0F6E56", note_bn: "সর্বোচ্চ পরিবাহী ধাতু" },
      { label: "তামা (Cu)", value: 94, color: "#C85A24", note_bn: "সাশ্রয়ী ও দারুণ পরিবাহী — ঘরের তারে ব্যবহৃত" },
      { label: "অ্যালুমিনিয়াম", value: 61, color: "#3B82A6", note_bn: "হালকা বলে হাই-ভোল্টেজ লাইনে ব্যবহৃত" },
      { label: "নাইক্রোম", value: 12, color: "#D9822B", note_bn: "উচ্চ রোধ — হিটার ও ইস্ত্রিতে তাপ তৈরি করে" },
    ],
    chart_takeaway: "কম রোধের তামা বিদ্যুৎ পরিবহনে এবং উচ্চ রোধের নাইক্রোম তাপ উৎপাদনে ব্যবহৃত হয়।",
    activity: {
      title_bn: "ভার্চুয়াল ল্যাব: ওহমের সূত্র পরীক্ষা করো (I = V / R)",
      instruction_bn: "নিচের স্লাইডার টেনে ভোল্টেজ (V) ও রোধ (Ω) পরিবর্তন করো এবং তড়িৎ প্রবাহ (A) ও ক্ষমতা (W) সরাসরি দেখো।",
      kind: "slider_lab",
      slider: {
        param1_label: "বিভব পার্থক্য (V)",
        param1_unit: "V",
        param1_min: 1,
        param1_max: 24,
        param1_default: 12,
        param2_label: "রোধ (R)",
        param2_unit: "Ω",
        param2_min: 1,
        param2_max: 20,
        param2_default: 4,
        formula_kind: "ohms_law",
        output_label: "তড়িৎ প্রবাহ (I)",
        output_unit: "A",
        insight_bn: "খেয়াল করো: ভোল্টেজ দ্বিগুণ করলে কারেন্ট দ্বিগুণ হয়, আর রোধ দ্বিগুণ করলে কারেন্ট অর্ধেক হয়ে যায়!",
      },
    },
    mcq: [
      {
        id: "ohm1",
        question_bn: "একটি পরিবাহীর দুই প্রান্তের বিভব পার্থক্য ২০V এবং রোধ ৫Ω হলে তড়িৎ প্রবাহ কত?",
        options: ["২ A", "৪ A", "২৫ A", "১০০ A"],
        correct_index: 1,
        hint_bn: "সূত্র ব্যবহার করো: I = V / R",
        explanation_bn: "I = V / R = ২০ / ৫ = ৪ অ্যাম্পিয়ার।",
      },
      {
        id: "ohm2",
        question_bn: "বাসাবাড়ির বৈদ্যুতিক যন্ত্রপাতি কোন সমবায়ে যুক্ত করা হয়?",
        options: ["শ্রেণি সমবায়", "সমান্তরাল সমবায়", "মিশ্র সমবায়", "কোনোটিই নয়"],
        correct_index: 1,
        hint_bn: "একটি বাতি বন্ধ করলে যেন পাখা বন্ধ না হয়।",
        explanation_bn: "সমান্তরাল সমবায়ে প্রতিটি যন্ত্রের জন্য আলাদা সুইচ ব্যবহার করা যায় এবং সবাই সমান ভোল্টেজ পায়।",
      },
    ],
    short: [
      {
        id: "ohms1",
        question_bn: "কোনো পরিবাহীর রোধ কোন কোন বিষয়ের ওপর নির্ভর করে?",
        hint_bn: "দৈর্ঘ্য, প্রস্থচ্ছেদের ক্ষেত্রফল, উপাদান ও তাপমাত্রা।",
        answer_bn: "পরিবাহীর রোধ ৪টি বিষয়ের ওপর নির্ভর করে: ১) দৈর্ঘ্য (L), ২) প্রস্থচ্ছেদের ক্ষেত্রফল (A), ৩) উপাদান এবং ৪) তাপমাত্রা।",
      },
    ],
    creative: {
      stem_bn: "একটি ১২V ব্যাটারির সাথে ৬Ω এবং ৩Ω মানের দুটি রোধ প্রথমে শ্রেণি সমবায়ে এবং পরে সমান্তরাল সমবায়ে যুক্ত করা হলো।",
      parts: [
        { label: "ক", marks: 1, question_bn: "তড়িৎ প্রবাহের একক কী?", hint_bn: "A দিয়ে প্রকাশ করা হয়।", answer_bn: "তড়িৎ প্রবাহের এসআই একক অ্যাম্পিয়ার (A)।" },
        { label: "খ", marks: 2, question_bn: "পরিবাহীর তাপমাত্রা বাড়ালে রোধ বাড়ে কেন?", hint_bn: "পরমাণুর কম্পন ও ইলেকট্রনের সংঘর্ষ।", answer_bn: "তাপমাত্রা বাড়লে পরিবাহীর পরমাণুগুলোর কম্পন বেড়ে যায়। ফলে মুক্ত ইলেকট্রন চলার পথে বেশি বাধার সম্মুখীন হয় এবং রোধ বৃদ্ধি পায়।" },
        { label: "গ", marks: 3, question_bn: "শ্রেণি সমবায়ে বর্তনীর মোট তড়িৎ প্রবাহ নির্ণয় করো।", hint_bn: "প্রথমে R_s = R₁ + R₂ বের করো, তারপর I = V / R_s।", answer_bn: "শ্রেণি সমবায়ে তুল্য রোধ R_s = ৬ + ৩ = ৯Ω। অতএব মোট তড়িৎ প্রবাহ I = V / R_s = ১২ / ৯ = ১.৩৩ অ্যাম্পিয়ার।" },
        { label: "ঘ", marks: 4, question_bn: "কোন সমবায়ে বর্তনীতে বেশি তড়িৎ প্রবাহিত হবে? গাণিতিক যুক্তিসহ বিশ্লেষণ করো।", hint_bn: "সমান্তরাল তুল্য রোধ বের করে কারেন্ট তুলনা করো।", answer_bn: "সমান্তরাল সমবায়ে 1/R_p = 1/6 + 1/3 = 3/6 = 1/2, অর্থাৎ R_p = ২Ω। ফলে তড়িৎ প্রবাহ I_p = ১২ / ২ = ৬ অ্যাম্পিয়ার। যেহেতু ৬A > ১.৩৩A, তাই সমান্তরাল সমবায়ে বেশি তড়িৎ প্রবাহিত হবে।" },
      ],
    },
  }),

  "photosynthesis": makeLessonContent({
    summary_bn:
      "সূর্যের আলো, পানি আর বাতাসের কার্বন ডাই-অক্সাইড ব্যবহার করে সবুজ উদ্ভিদ কীভাবে শর্করা খাদ্য ও আমাদের শ্বাস নেওয়ার অক্সিজেন তৈরি করে — ইন্টারঅ্যাকটিভ সিমুলেটরে আলো ও CO₂ কমিয়ে-বাড়িয়ে পরীক্ষা করো।",
    textbook_alignment_bn: "অষ্টম শ্রেণি · বিজ্ঞান · অধ্যায় ৪ (উদ্ভিদে খাদ্য তৈরি ও পুষ্টি) · পৃষ্ঠা ৩৬–৪৪",
    key_points_bn: [
      "সমীকরণ: 6CO₂ + 6H₂O + সূর্যালোক (ক্লোরোফিল) → C₆H₁₂O₆ (গ্লুকোজ) + 6O₂।",
      "পাতার পত্ররন্ধ্র (Stomata) দিয়ে CO₂ প্রবেশ করে এবং O₂ বাইরে বের হয়।",
      "সূর্যের আলোর তীব্রতা ও পানির পরিমাণ সালোকসংশ্লেষণের হার নিয়ন্ত্রণ করে।",
      "সবুজ উদ্ভিদ পৃথিবীর একমাত্র প্রাথমিক খাদ্য উৎপাদক।",
    ],
    scene_type: "photosynthesis",
    video_title: "পাতার ভেতর সূর্যের আলোয় রান্না!",
    video_steps: [
      {
        title_bn: "১. মূল দিয়ে পানি শোষণ",
        duration_sec: 5,
        subtitle_bn: "মাটির নিচ থেকে মূলরোম পানি শুষে জাইলেম নালির মাধ্যমে পাতায় পৌঁছে দেয়।",
        narration_bn: "গাছের কাণ্ডের ভেতরে আছে সূক্ষ্ম পানির পাইপলাইন — যার নাম জাইলেম।",
        visual_focus: "water",
        highlight_fact: "শোষিত পানির মাত্র ১% সালোকসংশ্লেষণে ব্যবহৃত হয়।",
      },
      {
        title_bn: "২. সূর্যালোক ও CO₂ গ্রহণ",
        duration_sec: 5,
        subtitle_bn: "পাতার সবুজ ক্লোরোফিল সূর্যের ফোটন শক্তি শোষণ করে এবং পত্ররন্ধ্র দিয়ে CO₂ ঢোকে।",
        narration_bn: "দিনের বেলায় আলোর উপস্থিতিতে পত্ররন্ধ্রের রক্ষীকোষ খুলে যায়।",
        visual_focus: "sunlight",
        highlight_fact: "লাল ও নীল আলোতে সালোকসংশ্লেষণ সবচেয়ে ভালো হয়।",
      },
      {
        title_bn: "৩. গ্লুকোজ ও অক্সিজেন মুক্তি",
        duration_sec: 5,
        subtitle_bn: "তৈরি হয় গ্লুকোজ খাদ্য এবং উপজাত হিসেবে মুক্ত হয় জীবনদায়ী অক্সিজেন!",
        narration_bn: "একটি বড় গাছ বছরে প্রায় ৪ জন মানুষের প্রয়োজনীয় অক্সিজেন জোগান দেয়।",
        visual_focus: "oxygen",
        highlight_fact: "উৎপন্ন অক্সিজেনের উৎস হলো পানি (H₂O)।",
      },
    ],
    model_type: "plant_cell",
    model_title: "ক্লোরোপ্লাস্ট সমৃদ্ধ পাতার কোষের ৩ডি মডেল",
    hotspots: [
      { id: "chloroplast", name_bn: "ক্লোরোপ্লাস্ট", role_bn: "এখানেই ক্লোরোফিল থাকে এবং আলোক ও অন্ধকার পর্যায় ঘটে।", color: "#0F6E56" },
      { id: "vacuole", name_bn: "পানি ভাণ্ডার (কোষগহ্বর)", role_bn: "বিক্রিয়ার জন্য প্রয়োজনীয় পানি ধরে রাখে।", color: "#3B82A6" },
      { id: "nucleus", name_bn: "নিউক্লিয়াস", role_bn: "এনজাইম তৈরির নির্দেশনা দেয়।", color: "#C85A24" },
    ],
    chart_title: "বিভিন্ন রঙের আলোতে সালোকসংশ্লেষণের হার",
    chart_subtitle: "সূর্যের বর্ণালির কোন রঙে ক্লোরোফিল সবচেয়ে বেশি আলো শোষণ করে (%)",
    chart_unit: "%",
    chart_points: [
      { label: "লাল আলো", value: 92, color: "#C85A24", note_bn: "সর্বোচ্চ সালোকসংশ্লেষণ ঘটে" },
      { label: "নীল আলো", value: 86, color: "#1E466E", note_bn: "দ্বিতীয় সর্বোচ্চ শোষণ" },
      { label: "হলুদ আলো", value: 38, color: "#D9822B", note_bn: "মাঝারি মাত্রার শোষণ" },
      { label: "সবুজ আলো", value: 14, color: "#0F6E56", note_bn: "বেশিরভাগ প্রতিফলিত হয় বলেই পাতা সবুজ দেখায়" },
    ],
    chart_takeaway: "ক্লোরোফিল সবুজ আলো প্রতিফলিত করে এবং লাল ও নীল আলো শোষণ করে সর্বোচ্চ খাদ্য তৈরি করে।",
    activity: {
      title_bn: "পরীক্ষাগার: সালোকসংশ্লেষণ সিমুলেটর",
      instruction_bn: "সূর্যের আলোর তীব্রতা ও CO₂-এর ঘনত্ব পরিবর্তন করে অক্সিজেন বুদবুদের হার দেখো!",
      kind: "slider_lab",
      slider: {
        param1_label: "সূর্যের আলোর তীব্রতা",
        param1_unit: "%",
        param1_min: 0,
        param1_max: 100,
        param1_default: 70,
        param2_label: "কার্বন ডাই-অক্সাইড (CO₂)",
        param2_unit: "%",
        param2_min: 10,
        param2_max: 100,
        param2_default: 60,
        formula_kind: "photosynthesis",
        output_label: "অক্সিজেন উৎপাদন হার",
        output_unit: " বুদবুদ/মিনিট",
        insight_bn: "আলো ০% হলে রাতের বেলা সালোকসংশ্লেষণ সম্পূর্ণ বন্ধ হয়ে যায়!",
      },
    },
    mcq: [
      {
        id: "ph1",
        question_bn: "সালোকসংশ্লেষণ প্রক্রিয়ায় উপজাত হিসেবে কোন গ্যাস নির্গত হয়?",
        options: ["নাইট্রোজেন", "অক্সিজেন", "হাইড্রোজেন", "মিথেন"],
        correct_index: 1,
        hint_bn: "আমরা শ্বাস নেওয়ার সময় এই গ্যাস গ্রহণ করি।",
        explanation_bn: "পানি ভেঙে সালোকসংশ্লেষণে অক্সিজেন গ্যাস উপজাত হিসেবে মুক্ত হয়।",
      },
      {
        id: "ph2",
        question_bn: "কোন রঙের আলোতে সালোকসংশ্লেষণ সবচেয়ে বেশি হয়?",
        options: ["সবুজ", "লাল ও নীল", "বেগুনি", "কমলা"],
        correct_index: 1,
        hint_bn: "সবুজ আলো পাতা থেকে প্রতিফলিত হয়ে ফিরে আসে।",
        explanation_bn: "ক্লোরোফিল লাল ও নীল আলো সবচেয়ে বেশি শোষণ করে।",
      },
    ],
    short: [
      {
        id: "phs1",
        question_bn: "রাতে বড় গাছের নিচে ঘুমানো উচিত নয় কেন?",
        hint_bn: "রাতে সালোকসংশ্লেষণ বন্ধ থাকলেও শ্বসন চালু থাকে।",
        answer_bn: "রাতে সূর্যের আলো না থাকায় সালোকসংশ্লেষণ বন্ধ থাকে, কিন্তু উদ্ভিদ শ্বসন চালিয়ে কার্বন ডাই-অক্সাইড ত্যাগ করে। ফলে গাছের নিচে CO₂-এর পরিমাণ কিছুটা বেড়ে যায়।",
      },
    ],
    creative: {
      stem_bn: "নাদিয়া একটি কাচের বিকারে জলজ উদ্ভিদ হাইড্রিলা রেখে ফানেল দিয়ে ঢেকে রোদে রাখল। কিছুক্ষণ পর সে দেখতে পেল টেস্টটিউবের ওপরের দিকে গ্যাসের বুদবুদ জমছে।",
      parts: [
        { label: "ক", marks: 1, question_bn: "সালোকসংশ্লেষণ কী?", hint_bn: "সবুজ উদ্ভিদের খাদ্য তৈরির প্রক্রিয়া।", answer_bn: "যে জৈব রাসায়নিক প্রক্রিয়ায় সবুজ উদ্ভিদ সূর্যালোক ও ক্লোরোফিলের সাহায্যে পানি ও CO₂ থেকে শর্করা খাদ্য তৈরি করে, তাকে সালোকসংশ্লেষণ বলে।" },
        { label: "খ", marks: 2, question_bn: "পাতাকে সালোকসংশ্লেষণের প্রধান স্থান বলা হয় কেন?", hint_bn: "চ্যাপ্টা আকৃতি, ক্লোরোপ্লাস্ট ও পত্ররন্ধ্র।", answer_bn: "পাতা চ্যাপ্টা ও প্রসারিত হওয়ায় বেশি সূর্যালোক ও CO₂ শোষণ করতে পারে এবং এতে প্রচুর ক্লোরোপ্লাস্ট ও পত্ররন্ধ্র থাকে।" },
        { label: "গ", marks: 3, question_bn: "নাদিয়ার পরীক্ষায় জমা গ্যাসটি কী এবং কীভাবে এটি শনাক্ত করা যাবে?", hint_bn: "নিভন্ত কাঠি ধরলে দপ করে জ্বলে উঠবে।", answer_bn: "জমা গ্যাসটি অক্সিজেন। টেস্টটিউবের মুখে একটি জ্বলন্ত বা স্ফুলিঙ্গযুক্ত শলাকা ধরলে সেটি উজ্জ্বল শিখায় জ্বলে উঠবে, যা অক্সিজেনের উপস্থিতি প্রমাণ করে।" },
        { label: "ঘ", marks: 4, question_bn: "বিকারটিকে অন্ধকার ঘরে রাখলে পরীক্ষার ফলাফলে কী পরিবর্তন ঘটত — বিশ্লেষণ করো।", hint_bn: "সূর্যালোকের অনুপস্থিতিতে বিক্রিয়ার কী হবে?", answer_bn: "অন্ধকার ঘরে সূর্যের আলো না থাকায় হাইড্রিলা উদ্ভিদ সালোকসংশ্লেষণ করতে পারত না। ফলে কোনো অক্সিজেন বুদবুদ উৎপন্ন হতো না।" },
      ],
    },
  }),

  "dna-helix": makeLessonContent({
    summary_bn:
      "বংশগতির বাহক DNA-এর দ্বি-সর্পিল (Double Helix) গঠন, অ্যাডেনিন-থাইমিন ও গুয়ানিন-সাইটোসিন জোড় বাঁধা এবং কীভাবে পিতামাতার বৈশিষ্ট্য সন্তানে সঞ্চারিত হয় — ৩ডি ঘূর্ণায়মান DNA মডেলে দেখো।",
    textbook_alignment_bn: "নবম-দশম শ্রেণি · জীববিজ্ঞান · অধ্যায় ১২ (জীবের বংশগতি ও বিবর্তন) · পৃষ্ঠা ২৬০–২৬৮",
    key_points_bn: [
      "১৯৫৩ সালে ওয়াটসন ও ক্রিক DNA-এর দ্বি-সর্পিল (Double Helix) মডেল প্রস্তাব করেন।",
      "DNA-এর চারটি নাইট্রোজেন বেস: অ্যাডেনিন (A), থাইমিন (T), গুয়ানিন (G) ও সাইটোসিন (C)।",
      "সবসময় A যুক্ত হয় T-এর সাথে (২টি হাইড্রোজেন বন্ধন) এবং G যুক্ত হয় C-এর সাথে (৩টি হাইড্রোজেন বন্ধন)।",
      "একটি পূর্ণ ঘূর্ণনের দৈর্ঘ্য ৩৪ অ্যাংস্ট্রম (Å) এবং এতে ১০ জোড়া নিউক্লিওটাইড থাকে।",
    ],
    scene_type: "dna_helix",
    video_title: "জীবনের নকশা: DNA-এর গোপন সংকেত",
    video_steps: [
      {
        title_bn: "১. প্যাঁচানো সিঁড়ি (Double Helix)",
        duration_sec: 5,
        subtitle_bn: "DNA দেখতে অনেকটা প্যাঁচানো দড়ির মইয়ের মতো — যার দুই পাশ শর্করা ও ফসফেট দিয়ে তৈরি।",
        narration_bn: "প্রতিটি কোষের নিউক্লিয়াসে প্রায় ২ মিটার লম্বা DNA অতি সূক্ষ্মভাবে গুটিয়ে রাখা আছে!",
        visual_focus: "helix",
        highlight_fact: "DNA-এর পূর্ণরূপ Deoxyribonucleic Acid।",
      },
      {
        title_bn: "২. চারটি অক্ষরের বর্ণমালা (A-T, G-C)",
        duration_sec: 6,
        subtitle_bn: "মইয়ের ধাপগুলো তৈরি হয় A-T এবং G-C ক্ষারক জোড় দিয়ে — এটাই জীবনের জেনেটিক কোড!",
        narration_bn: "তোমার চোখের রঙ, উচ্চতা থেকে শুরু করে সব বৈশিষ্ট্যের সংকেত লেখা আছে এই ৪ অক্ষরে।",
        visual_focus: "pairs",
        highlight_fact: "A=T দ্বিবন্ধন এবং G≡C ত্রিবন্ধনে যুক্ত থাকে।",
      },
      {
        title_bn: "৩. অনুলিপন (Replication)",
        duration_sec: 5,
        subtitle_bn: "কোষ বিভাজনের আগে DNA-এর চেইন খুলে গিয়ে হুবহু দুটি নতুন DNA তৈরি করে।",
        narration_bn: "এই প্রক্রিয়াতেই প্রজন্ম থেকে প্রজন্মে বংশগতির ধারা অব্যাহত থাকে।",
        visual_focus: "replication",
        highlight_fact: "মানবদেহে ২৩ জোড়া অর্থাৎ ৪৬টি ক্রোমোজোম রয়েছে।",
      },
    ],
    model_type: "dna_helix",
    model_title: "DNA দ্বি-সর্পিল ৩ডি মডেল",
    hotspots: [
      { id: "backbone", name_bn: "সুগার-ফসফেট মেরুদণ্ড", role_bn: "ডি-অক্সিরাইবোজ শর্করা ও ফসফেট মিলে বাইরের দুটি সূত্র গঠন করে।", color: "#1E466E" },
      { id: "at", name_bn: "অ্যাডেনিন (A) – থাইমিন (T)", role_bn: "দুটি হাইড্রোজেন বন্ধন দ্বারা পরস্পর যুক্ত থাকে।", color: "#0F6E56" },
      { id: "gc", name_bn: "গুয়ানিন (G) – সাইটোসিন (C)", role_bn: "তিনটি হাইড্রোজেন বন্ধন দ্বারা দৃঢ়ভাবে যুক্ত থাকে।", color: "#C85A24" },
    ],
    chart_title: "DNA গঠন উপাদানের গাণিতিক পরিমাপ",
    chart_subtitle: "ওয়াটসন ও ক্রিক মডেল অনুযায়ী DNA-এর গুরুত্বপূর্ণ মাত্রা (অ্যাংস্ট্রম Å এককে)",
    chart_unit: " Å",
    chart_points: [
      { label: "একটি পূর্ণ প্যাঁচ", value: 34, color: "#0F6E56", note_bn: "প্রতি পূর্ণ ঘূর্ণনে ১০ জোড়া বেস থাকে" },
      { label: "হেলিক্সের ব্যাস", value: 20, color: "#1E466E", note_bn: "সর্বত্র সমান ২০ Å ব্যাস" },
      { label: "পাশাপাশি ২ ধাপের দূরত্ব", value: 3.4, color: "#C85A24", note_bn: "প্রতিটি নিউক্লিওটাইড ধাপের ব্যবধান ৩.৪ Å" },
    ],
    chart_takeaway: "চারগাফের সূত্র অনুযায়ী DNA-তে অ্যাডেনিন ও থাইমিনের পরিমাণ সবসময় সমান হয় (A = T, G = C)।",
    activity: {
      title_bn: "খেলা: DNA ক্ষারক জোড় মেলাও",
      instruction_bn: "বাম দিকের জেনেটিক উপাদানের সাথে ডান দিকের সঠিক জোড়া নির্বাচন করো।",
      kind: "match_pairs",
      pairs: [
        { left: "অ্যাডেনিন (A)", right: "থাইমিন (T) — ২টি H-বন্ধন" },
        { left: "গুয়ানিন (G)", right: "সাইটোসিন (C) — ৩টি H-বন্ধন" },
        { left: "ওয়াটসন ও ক্রিক", right: "DNA ডাবল হেলিক্স মডেল (১৯৫৩)" },
        { left: "জিন (Gene)", right: "বংশগতির কার্যকরী একক" },
      ],
    },
    mcq: [
      {
        id: "dna1",
        question_bn: "DNA অণুতে গুয়ানিন (G) ও সাইটোসিন (C)-এর মধ্যে কয়টি হাইড্রোজেন বন্ধন থাকে?",
        options: ["১টি", "২টি", "৩টি", "৪টি"],
        correct_index: 2,
        hint_bn: "A=T তে ২টি এবং G≡C তে তার চেয়ে ১টি বেশি।",
        explanation_bn: "গুয়ানিন ও সাইটোসিন তিনটি হাইড্রোজেন বন্ধন দ্বারা যুক্ত থাকে।",
      },
      {
        id: "dna2",
        question_bn: "DNA-এর একটি পূর্ণ প্যাঁচের দৈর্ঘ্য কত?",
        options: ["১০ Å", "২০ Å", "৩৪ Å", "৫০ Å"],
        correct_index: 2,
        hint_bn: "১০ জোড়া নিউক্লিওটাইড × ৩.৪ Å।",
        explanation_bn: "DNA ডাবল হেলিক্সের প্রতিটি পূর্ণ ঘূর্ণনের দৈর্ঘ্য ৩৪ অ্যাংস্ট্রম।",
      },
    ],
    short: [
      {
        id: "dnas1",
        question_bn: "DNA এবং RNA-এর মধ্যে দুটি পার্থক্য লেখো।",
        hint_bn: "সূত্রের সংখ্যা এবং থাইমিন/ইউরাসিল বেস উল্লেখ করো।",
        answer_bn: "১) DNA দ্বিসূত্রক (Double-stranded), আর RNA একসূত্রক (Single-stranded)। ২) DNA-তে থাইমিন (T) থাকে, কিন্তু RNA-তে থাইমিনের পরিবর্তে ইউরাসিল (U) থাকে।",
      },
    ],
    creative: {
      stem_bn: "জিনতত্ত্বের ক্লাসে শিক্ষক একটি প্যাঁচানো সিঁড়ির মতো জৈব অণুর মডেল দেখিয়ে বললেন, 'এই অণুটিই অপরাধী শনাক্তকরণ ও পিতৃত্ব নির্ণয়ে সবচেয়ে নির্ভরযোগ্য প্রমাণ দেয়।'",
      parts: [
        { label: "ক", marks: 1, question_bn: "লোকাস কী?", hint_bn: "ক্রোমোজোমে জিনের অবস্থান।", answer_bn: "ক্রোমোজোমের যে নির্দিষ্ট স্থানে কোনো জিন অবস্থান করে, তাকে লোকাস বলে।" },
        { label: "খ", marks: 2, question_bn: "ক্রোমোজোমকে বংশগতির ভৌত ভিত্তি বলা হয় কেন?", hint_bn: "জিন ধারণ ও পরবর্তী প্রজন্মে বহন।", answer_bn: "ক্রোমোজোম বংশগতির ধারক ও বাহক DNA তথা জিনকে ধারণ করে এবং জনন কোষের মাধ্যমে পিতামাতা থেকে সন্তানে সঞ্চারিত করে।" },
        { label: "গ", marks: 3, question_bn: "উদ্দীপকের জৈব অণুটির রাসায়নিক ও ভৌত গঠন বর্ণনা করো।", hint_bn: "দ্বিসূত্রক, ৫-কার্বন শর্করা, ফসফেট ও ৪টি ক্ষারক।", answer_bn: "অণুটি হলো DNA। এটি দুটি বিপরীতমুখী পলি-নিউক্লিওটাইড সূত্রের সর্পিল গঠন। এতে ডি-অক্সিরাইবোজ শর্করা, ফসফেট গ্রুপ এবং A, T, G, C নাইট্রোজেন ক্ষারক থাকে।" },
        { label: "ঘ", marks: 4, question_bn: "উদ্দীপকে উল্লিখিত শিক্ষকের শেষ উক্তিটির যথার্থতা বিশ্লেষণ করো।", hint_bn: "DNA টেস্ট বা ফিঙ্গারপ্রিন্টিং-এর অনন্যতা।", answer_bn: "পৃথিবীর প্রতিটি মানুষের (অভিন্ন যমজ ছাড়া) DNA-এর ক্ষারক বিন্যাস সম্পূর্ণ অনন্য। তাই রক্ত, চুল বা লালার নমুনা থেকে DNA প্রোফাইলিং করে নিখুঁতভাবে পিতৃত্ব নির্ণয় ও অপরাধী শনাক্ত করা সম্ভব।" },
      ],
    },
  }),

  "fractions-primary": makeLessonContent({
    summary_bn:
      "একটি আস্ত পিঠা বা তরমুজকে সমান ভাগ করে বন্ধুদের মাঝে ভাগ করে নেওয়াই হলো ভগ্নাংশ! স্লাইডার ঘুরিয়ে লব ও হর বদলে দেখো কীভাবে ১/২, ১/৪ বা ৩/৪ অংশ তৈরি হয়।",
    textbook_alignment_bn: "চতুর্থ শ্রেণি · প্রাথমিক গণিত · অধ্যায় ৮ (সাধারণ ভগ্নাংশ) · পৃষ্ঠা ৮৭–৯৮",
    key_points_bn: [
      "কোনো পূর্ণ বস্তুকে সমান কয়েকটি ভাগে ভাগ করে তার কিছু অংশ নিলে তাকে ভগ্নাংশ বলে।",
      "ভগ্নাংশের ওপরের সংখ্যাকে 'লব' এবং নিচের সংখ্যাকে 'হর' বলে।",
      "যে ভগ্নাংশের লব হরের চেয়ে ছোট তাকে প্রকৃত ভগ্নাংশ বলে (যেমন: ৩/৫)।",
      "সমহর বিশিষ্ট ভগ্নাংশের যেটির লব বড়, সেই ভগ্নাংশটিই বড়!",
    ],
    scene_type: "fractions",
    video_title: "পিঠা ভাগের গল্পে ভগ্নাংশ শিখি!",
    video_steps: [
      {
        title_bn: "১. একটি আস্ত পিঠা = ১",
        duration_sec: 4,
        subtitle_bn: "মা ভাপা পিঠা বানিয়েছেন। মিনা আর রাজু দুজনই সমান ভাগ খেতে চায়!",
        narration_bn: "একটি আস্ত পিঠাকে ঠিক মাঝখান দিয়ে সমান দুই টুকরো করলে প্রতিটি টুকরো হয় অর্ধেক বা ১/২।",
        visual_focus: "half",
        highlight_fact: "দুটি ১/২ মিলে আবার ১টি পূর্ণ পিঠা হয়!",
      },
      {
        title_bn: "২. লব আর হর চেনা",
        duration_sec: 5,
        subtitle_bn: "মোট ৪ টুকরোর মধ্যে ৩ টুকরো নিলে হয় ৩/৪ — এখানে ৩ হলো লব, ৪ হলো হর।",
        narration_bn: "সহজ ছন্দ: 'লব থাকে ওপরে, হর থাকে নিচে'!",
        visual_focus: "parts",
        highlight_fact: "হর কখনো ০ হতে পারে না।",
      },
      {
        title_bn: "৩. সমতুল ভগ্নাংশের জাদু",
        duration_sec: 5,
        subtitle_bn: "১/২ আর ২/৪ দেখতে আলাদা হলেও পিঠার পরিমাণ কিন্তু একদম সমান!",
        narration_bn: "লব ও হরকে একই সংখ্যা দিয়ে গুণ করলে সমতুল ভগ্নাংশ পাওয়া যায়।",
        visual_focus: "equivalent",
        highlight_fact: "১/২ = ২/৪ = ৩/৬ = ৪/৮।",
      },
    ],
    model_type: "geometric_solids",
    model_title: "৩ডি জ্যামিতিক আকার ও সমান ভাগ",
    hotspots: [
      { id: "cube", name_bn: "ঘনক (Cube)", role_bn: "৬টি সমান বর্গাকার তল নিয়ে তৈরি।", color: "#D96B27" },
      { id: "sphere", name_bn: "গোলক (Sphere)", role_bn: "ফুটবল বা কমলার মতো গোল ৩ডি আকার।", color: "#0F6E56" },
      { id: "cylinder", name_bn: "সিলিন্ডার (বেলন)", role_bn: "গ্লাস বা বাঁশের মতো গোল স্তম্ভ।", color: "#1E466E" },
    ],
    chart_title: "ভগ্নাংশের মান তুলনা (শতকরা হিসেবে)",
    chart_subtitle: "একটি পূর্ণ রুটির কোন ভগ্নাংশ কত শতাংশ জায়গা নেয় (%)",
    chart_unit: "%",
    chart_points: [
      { label: "১/৪ (এক চতুর্থাংশ)", value: 25, color: "#D9822B", note_bn: "চার ভাগের এক ভাগ = ২৫%" },
      { label: "১/২ (অর্ধেক)", value: 50, color: "#0F6E56", note_bn: "দুই ভাগের এক ভাগ = ৫০%" },
      { label: "৩/৪ (তিন চতুর্থাংশ)", value: 75, color: "#C85A24", note_bn: "চার ভাগের তিন ভাগ = ৭৫%" },
      { label: "৪/৪ (পূর্ণ ১)", value: 100, color: "#1E466E", note_bn: "সম্পূর্ণ অংশ = ১০০%" },
    ],
    chart_takeaway: "লব ও হর সমান হলে সেই ভগ্নাংশের মান হয় পূর্ণ ১ (১০০%)।",
    activity: {
      title_bn: "খেলা: নিজের ভগ্নাংশ পিঠা বানাও!",
      instruction_bn: "স্লাইডার টেনে মোট টুকরো (হর) আর নেওয়া টুকরো (লব) বদলে দেখো শতকরা কত অংশ পেলে!",
      kind: "slider_lab",
      slider: {
        param1_label: "নেওয়া টুকরো (লব)",
        param1_unit: "টি",
        param1_min: 1,
        param1_max: 8,
        param1_default: 3,
        param2_label: "মোট সমান টুকরো (হর)",
        param2_unit: "টি",
        param2_min: 2,
        param2_max: 8,
        param2_default: 4,
        formula_kind: "fraction_pie",
        output_label: "পূর্ণ অংশের শতকরা হার",
        output_unit: "%",
        insight_bn: "যখন লব আর হর সমান হয়, তখন তুমি পুরো ১০০% বা ১টি পূর্ণ পিঠা পেয়ে যাও!",
      },
    },
    mcq: [
      {
        id: "fr1",
        question_bn: "৫/৮ ভগ্নাংশটিতে 'লব' কোনটি?",
        options: ["৫", "৮", "১৩", "৩"],
        correct_index: 0,
        hint_bn: "লব থাকে ভগ্নাংশের ওপরের দিকে।",
        explanation_bn: "৫/৮ ভগ্নাংশে ওপরে থাকা ৫ হলো লব এবং নিচে থাকা ৮ হলো হর।",
      },
      {
        id: "fr2",
        question_bn: "১/২-এর সমতুল ভগ্নাংশ নিচের কোনটি?",
        options: ["২/৩", "৩/৬", "২/৫", "৪/৬"],
        correct_index: 1,
        hint_bn: "লব ও হরকে ৩ দিয়ে গুণ করে দেখো।",
        explanation_bn: "(১×৩)/(২×৩) = ৩/৬, তাই ৩/৬ হলো ১/২-এর সমতুল ভগ্নাংশ।",
      },
    ],
    short: [
      {
        id: "frs1",
        question_bn: "প্রকৃত ভগ্নাংশ কাকে বলে? দুটি উদাহরণ দাও।",
        hint_bn: "লব ছোট, হর বড়।",
        answer_bn: "যে ভগ্নাংশের লব হরের চেয়ে ছোট তাকে প্রকৃত ভগ্নাংশ বলে। উদাহরণ: ২/৫, ৩/৭।",
      },
    ],
    creative: {
      stem_bn: "একটি কেক সমান ৮ টুকরো করা হলো। রানা খেল ২ টুকরো এবং তার বোন তিশা খেল ৩ টুকরো।",
      parts: [
        { label: "ক", marks: 1, question_bn: "রানা কেকের কত অংশ খেল?", hint_bn: "৮ ভাগের ২ ভাগ।", answer_bn: "রানা কেকের ২/৮ (বা ১/৪) অংশ খেল।" },
        { label: "খ", marks: 2, question_bn: "তিশা ও রানার মধ্যে কে বেশি কেক খেল?", hint_bn: "৩/৮ এবং ২/৮ তুলনা করো।", answer_bn: "সমহর বিশিষ্ট ভগ্নাংশে যেটির লব বড় সেটি বড়। যেহেতু ৩ > ২, তাই তিশা (৩/৮) বেশি কেক খেল।" },
        { label: "গ", marks: 3, question_bn: "দুজনে মিলে মোট কেকের কত অংশ খেল?", hint_bn: "২/৮ + ৩/৮ যোগ করো।", answer_bn: "মোট খেল = ২/৮ + ৩/৮ = (২+৩)/৮ = ৫/৮ অংশ।" },
        { label: "ঘ", marks: 4, question_bn: "কেকের কত অংশ অবশিষ্ট রইল?", hint_bn: "১ থেকে ৫/৮ বিয়োগ করো।", answer_bn: "অবশিষ্ট রইল = ১ - ৫/৮ = ৮/৮ - ৫/৮ = ৩/৮ অংশ।" },
      ],
    },
  }),

  "prism-optics": makeLessonContent({
    summary_bn:
      "সাদা সূর্যালোক কাচের প্রিজমের মধ্য দিয়ে গেলে কেন সাতটি রঙের রংধনু (বেনীআসহকলা) তৈরি করে? আলোর প্রতিসরণ, স্নেলের সূত্র এবং বিচ্ছুরণ ৩ডি প্রিজমে ঘুরিয়ে দেখো।",
    textbook_alignment_bn: "একাদশ-দ্বাদশ শ্রেণি · পদার্থবিজ্ঞান প্রথম পত্র · অধ্যায় ৬ (জ্যামিতিক আলোকবিজ্ঞান) · পৃষ্ঠা ২৪৫–২৬০",
    key_points_bn: [
      "সাদা আলো প্রিজমের ভেতর দিয়ে গেলে ৭টি বর্ণে বিশ্লিষ্ট হয় — একে আলোর বিচ্ছুরণ বলে।",
      "লাল আলোর তরঙ্গদৈর্ঘ্য সবচেয়ে বেশি বলে এর বিচ্যুতি (Deviation) সবচেয়ে কম।",
      "বেগুনি আলোর তরঙ্গদৈর্ঘ্য সবচেয়ে কম বলে এর বিচ্যুতি ও প্রতিসরাঙ্ক সবচেয়ে বেশি।",
      "ন্যূনতম বিচ্যুতি কোণের শর্তে প্রিজমের প্রতিসরাঙ্ক: μ = sin((A + δ_m)/2) / sin(A/2)।",
    ],
    scene_type: "prism_optics",
    video_title: "সাদা আলোর ভেতরে লুকানো সাত রঙ!",
    video_steps: [
      {
        title_bn: "১. সাদা আলোর আপতন",
        duration_sec: 5,
        subtitle_bn: "সূর্যের সাদা আলো আসলে সাতটি ভিন্ন তরঙ্গদৈর্ঘ্যের আলোর সমষ্টি।",
        narration_bn: "বায়ু মাধ্যমে সব রঙের আলোর বেগ সমান বলে আমরা তাদের একসাথে সাদা দেখি।",
        visual_focus: "incident",
        highlight_fact: "১৬৬৬ সালে আইজ্যাক নিউটন প্রিজমের এই ধর্ম আবিষ্কার করেন।",
      },
      {
        title_bn: "২. কাচের ভেতরে ভিন্ন বেগ ও প্রতিসরণ",
        duration_sec: 5,
        subtitle_bn: "কাচ মাধ্যমে লাল আলো দ্রুত চলে আর বেগুনি আলো ধীর হয়ে বেশি বেঁকে যায়।",
        narration_bn: "প্রতিটি রঙের জন্য কাচের প্রতিসরাঙ্ক আলাদা হওয়ায় তারা আলাদা পথে ভাগ হয়ে যায়।",
        visual_focus: "dispersion",
        highlight_fact: "ক্রম: বে-নী-আ-স-হ-ক-লা (VIBGYOR)।",
      },
      {
        title_bn: "৩. প্রকৃতির প্রিজম: রংধনু",
        duration_sec: 5,
        subtitle_bn: "বৃষ্টির কোটি কোটি জলকণা ক্ষুদ্র প্রিজমের মতো কাজ করে আকাশে রংধনু আঁকে।",
        narration_bn: "প্রতিসরণ ও অভ্যন্তরীণ পূর্ণ প্রতিফলনের মিলিত জাদুই হলো বৃষ্টির পরের রংধনু!",
        visual_focus: "rainbow",
        highlight_fact: "রংধনু সবসময় সূর্যের বিপরীত আকাশে দেখা যায়।",
      },
    ],
    model_type: "prism_optics",
    model_title: "কাচের ত্রিভুজাকার প্রিজমের ৩ডি মডেল",
    hotspots: [
      { id: "apex", name_bn: "প্রিজম কোণ (A)", role_bn: "দুটি প্রতিসারক তলের মধ্যবর্তী কোণ (সাধারণত ৬০°)।", color: "#1E466E" },
      { id: "face", name_bn: "প্রতিসারক তল", role_bn: "এই মসৃণ কাচতলে আলোর প্রতিসরণ ও বিচ্ছুরণ শুরু হয়।", color: "#0F6E56" },
      { id: "spectrum", name_bn: "বর্ণালি (Spectrum)", role_bn: "লাল থেকে বেগুনি পর্যন্ত ৭ রঙের পটি।", color: "#C85A24" },
    ],
    chart_title: "দৃশ্যমান আলোর তরঙ্গদৈর্ঘ্য (ন্যানোমিটার)",
    chart_subtitle: "বেনীআসহকলার প্রতিটি রঙের গড় তরঙ্গদৈর্ঘ্য (nm)",
    chart_unit: " nm",
    chart_points: [
      { label: "বেগুনি", value: 410, color: "#4C51BF", note_bn: "সর্বনিম্ন তরঙ্গদৈর্ঘ্য, সর্বাধিক বিচ্যুতি" },
      { label: "নীল", value: 470, color: "#1E466E", note_bn: "আকাশ নীল দেখানোর প্রধান তরঙ্গ" },
      { label: "সবুজ", value: 530, color: "#0F6E56", note_bn: "মানুষের চোখ এই আলোতে সবচেয়ে সংবেদনশীল" },
      { label: "হলুদ", value: 580, color: "#D9822B", note_bn: "বর্ণালির মধ্যম রশ্মি" },
      { label: "লাল", value: 680, color: "#C85A24", note_bn: "সর্বোচ্চ তরঙ্গদৈর্ঘ্য, দূর থেকে স্পষ্ট দেখা যায়" },
    ],
    chart_takeaway: "তরঙ্গদৈর্ঘ্য যত বেশি (লাল), প্রিজমে আলোর বিচ্যুতি তত কম হয়।",
    activity: {
      title_bn: "পরীক্ষা: বল ও ত্বরণ / নিউটনের সূত্র ল্যাব (F = m × a)",
      instruction_bn: "বস্তুর ভর (kg) এবং ত্বরণ (m/s²) পরিবর্তন করে প্রযুক্ত বল (নিউটন) হিসাব করো।",
      kind: "slider_lab",
      slider: {
        param1_label: "বস্তুর ভর (m)",
        param1_unit: "kg",
        param1_min: 1,
        param1_max: 50,
        param1_default: 10,
        param2_label: "ত্বরণ (a)",
        param2_unit: "m/s²",
        param2_min: 1,
        param2_max: 20,
        param2_default: 5,
        formula_kind: "newton_force",
        output_label: "প্রযুক্ত বল (F)",
        output_unit: " N",
        insight_bn: "একই বল প্রয়োগ করলে হালকা বস্তু ভারী বস্তুর চেয়ে অনেক বেশি ত্বরণে ছুটে চলে!",
      },
    },
    mcq: [
      {
        id: "pr1",
        question_bn: "প্রিজমের ভেতর দিয়ে সাদা আলো গেলে কোন রঙের আলোর বিচ্যুতি সবচেয়ে কম হয়?",
        options: ["বেগুনি", "নীল", "সবুজ", "লাল"],
        correct_index: 3,
        hint_bn: "যে রঙের তরঙ্গদৈর্ঘ্য সবচেয়ে বেশি।",
        explanation_bn: "লাল আলোর তরঙ্গদৈর্ঘ্য সর্বাধিক হওয়ায় কাচে এর প্রতিসরাঙ্ক ও বিচ্যুতি সর্বনিম্ন।",
      },
      {
        id: "pr2",
        question_bn: "একটি সমবাহু প্রিজমের প্রিজম কোণ A কত ডিগ্রি?",
        options: ["৩০°", "৪৫°", "৬০°", "৯০°"],
        correct_index: 2,
        hint_bn: "সমবাহু ত্রিভুজের প্রতিটি কোণ সমান।",
        explanation_bn: "সমবাহু প্রিজমের প্রস্থচ্ছেদ সমবাহু ত্রিভুজ, তাই প্রিজম কোণ ৬০°।",
      },
    ],
    short: [
      {
        id: "prs1",
        question_bn: "বিপদ সংকেতে লাল আলো ব্যবহার করা হয় কেন?",
        hint_bn: "লাল আলোর তরঙ্গদৈর্ঘ্য ও বিক্ষেপণ।",
        answer_bn: "লাল আলোর তরঙ্গদৈর্ঘ্য সবচেয়ে বেশি হওয়ায় বাতাসের ধূলিকণা ও কুয়াশায় এটি সবচেয়ে কম বিক্ষিপ্ত হয় এবং অনেক দূর থেকেও স্পষ্ট দেখা যায়।",
      },
    ],
    creative: {
      stem_bn: "পদার্থবিজ্ঞান ল্যাবে ৬০° প্রিজম কোণবিশিষ্ট একটি কাচের প্রিজমে আলোকরশ্মি আপতিত হয়ে ন্যূনতম বিচ্যুতি কোণ ৩০° উৎপন্ন করল।",
      parts: [
        { label: "ক", marks: 1, question_bn: "আলোর বিচ্ছুরণ কাকে বলে?", hint_bn: "যৌগিক আলোর মৌলিক বর্ণে বিভক্তি।", answer_bn: "সাদা বা যৌগিক আলো প্রিজমের মধ্য দিয়ে প্রতিসৃত হয়ে মূল সাতটি বর্ণে বিভক্ত হওয়ার ঘটনাকে আলোর বিচ্ছুরণ বলে।" },
        { label: "খ", marks: 2, question_bn: "একটি কাচের স্ল্যাবে আলোর বিচ্ছুরণ স্পষ্ট দেখা যায় না কেন?", hint_bn: "দুটি সমান্তরাল তল বিপরীতমুখী প্রিজমের মতো কাজ করে।", answer_bn: "কাচের স্ল্যাবের বিপরীত তল দুটি সমান্তরাল হওয়ায় প্রথম তলে বিশ্লিষ্ট বর্ণগুলো দ্বিতীয় তলে পুনরায় মিলিত হয়ে সাদা আলো হিসেবে নির্গত হয়।" },
        { label: "গ", marks: 3, question_bn: "উদ্দীপকের প্রিজমের উপাদানের প্রতিসরাঙ্ক নির্ণয় করো।", hint_bn: "μ = sin((60°+30°)/2) / sin(60°/2)", answer_bn: "μ = sin((60° + 30°)/2) / sin(60°/2) = sin(45°) / sin(30°) = (1/√2) / (1/2) = √2 ≈ ১.৪১৪।" },
        { label: "ঘ", marks: 4, question_bn: "প্রিজমটিকে ১.৩৩ প্রতিসরাঙ্কের পানিতে ডুবালে ন্যূনতম বিচ্যুতি কোণের কী পরিবর্তন হবে — গাণিতিকভাবে বিশ্লেষণ করো।", hint_bn: "পানির সাপেক্ষে কাচের আপেক্ষিক প্রতিসরাঙ্ক কমে যাবে।", answer_bn: "পানির সাপেক্ষে কাচের প্রতিসরাঙ্ক = ১.৪১৪ / ১.৩৩ ≈ ১.০৬৩, যা বায়ুর সাপেক্ষে (১.৪১৪) অনেক কম। ফলে প্রতিসরণ কম হবে এবং ন্যূনতম বিচ্যুতি কোণ ৩০° থেকে কমে প্রায় ৪.২° হবে।" },
      ],
    },
  }),

  "water-cycle": makeLessonContent({
    summary_bn:
      "নদী-সমুদ্রের পানি কীভাবে রোদে বাষ্প হয়ে আকাশে মেঘ জমায়, তারপর বৃষ্টি হয়ে আবার আমাদের মাঠে-ঘাটে ফিরে আসে — পুরো পানি চক্রের জীবন্ত অ্যানিমেশন দেখো।",
    textbook_alignment_bn: "পঞ্চম শ্রেণি · প্রাথমিক বিজ্ঞান · অধ্যায় ৩ (জীবনের জন্য পানি) · পৃষ্ঠা ১৫–২১",
    key_points_bn: [
      "সূর্যের তাপে পানি বাষ্প হয়ে ওপরে ওঠাকে বাষ্পীভবন বলে।",
      "জলীয় বাষ্প ঠাণ্ডা হয়ে ক্ষুদ্র পানিকণা বা মেঘে পরিণত হওয়াকে ঘনীভবন বলে।",
      "মেঘের পানিকণা ভারী হয়ে ভূপৃষ্ঠে ঝরে পড়লে তাকে বৃষ্টি বলে।",
      "পৃথিবীর মোট পানির মাত্র ১% আমাদের পান করার উপযোগী মিঠা পানি — তাই পানির অপচয় রোধ জরুরি।",
    ],
    scene_type: "water_cycle",
    video_title: "নদী থেকে মেঘ, মেঘ থেকে বৃষ্টি!",
    video_steps: [
      {
        title_bn: "১. বাষ্পীভবন (Evaporation)",
        duration_sec: 5,
        subtitle_bn: "সূর্যের উষ্ণ রোদে নদী, পুকুর ও সাগরের পানি অদৃশ্য বাষ্প হয়ে আকাশে উড়ে যায়।",
        narration_bn: "ভেজা কাপড় রোদে শুকানোর সময় পানি ঠিক এভাবেই বাষ্প হয়ে বাতাসে মিশে যায়।",
        visual_focus: "evap",
        highlight_fact: "গাছের পাতা থেকেও প্রস্বেদনের মাধ্যমে বাষ্প আকাশে ওঠে।",
      },
      {
        title_bn: "২. ঘনীভবন ও মেঘ সৃষ্টি",
        duration_sec: 5,
        subtitle_bn: "আকাশের ওপরে ঠাণ্ডা বাতাসে জলীয় বাষ্প জমে সাদা-কালো মেঘ তৈরি হয়।",
        narration_bn: "ঠাণ্ডা পানির গ্লাসের বাইরে যেমন বিন্দু জমে, মেঘও ঠিক তেমনই ঘনীভবনের ফল!",
        visual_focus: "condense",
        highlight_fact: "মেঘের ভেতরে কোটি কোটি অতি ক্ষুদ্র পানিকণা ভেসে থাকে।",
      },
      {
        title_bn: "৩. বৃষ্টি ও নদীতে ফিরে আসা",
        duration_sec: 5,
        subtitle_bn: "পানিকণাগুলো বড় ও ভারী হয়ে বৃষ্টি হয়ে ঝরে পড়ে এবং আবার নদী-সাগরে ফিরে যায়।",
        narration_bn: "এই অবিরাম চক্রের কারণেই বাংলাদেশে প্রতি বছর বর্ষা নামে ও ফসল ফলে!",
        visual_focus: "rain",
        highlight_fact: "পানি চক্র কখনো থামে না — কোটি বছর ধরে চলছে।",
      },
    ],
    model_type: "water_molecule",
    model_title: "পানির অণু (H₂O)-এর ৩ডি গঠন",
    hotspots: [
      { id: "oxygen", name_bn: "অক্সিজেন পরমাণু (O)", role_bn: "পানির অণুর কেন্দ্রের লাল পরমাণু, যা দুটি হাইড্রোজেনকে ধরে রাখে।", color: "#C85A24" },
      { id: "hydrogen", name_bn: "দুটি হাইড্রোজেন পরমাণু (H₂)", role_bn: "১০৪.৫° কোণে যুক্ত হয়ে পানির অণুকে অনন্য ধর্ম দেয়।", color: "#3B82A6" },
    ],
    chart_title: "পৃথিবীতে পানির বণ্টন",
    chart_subtitle: "সমুদ্র, বরফ ও ব্যবহারযোগ্য মিঠা পানির শতকরা হিসাব (%)",
    chart_unit: "%",
    chart_points: [
      { label: "সমুদ্রের লোনা পানি", value: 97, color: "#1E466E", note_bn: "সরাসরি পান করা যায় না" },
      { label: "মেরু অঞ্চলের বরফ", value: 2, color: "#3B82A6", note_bn: "বরফ হয়ে জমাট বাঁধা" },
      { label: "নদী ও ভূগর্ভস্থ মিঠা পানি", value: 1, color: "#0F6E56", note_bn: "মাত্র ১% পানি মানুষ ও প্রাণীর ব্যবহার্য!" },
    ],
    chart_takeaway: "পৃথিবীতে পানির অভাব না থাকলেও নিরাপদ মিঠা পানি মাত্র ১% — তাই প্রতিটি ফোঁটা মূল্যবান।",
    activity: {
      title_bn: "খেলা: পানি চক্রের ধাপগুলো মেলাও",
      instruction_bn: "বাম দিকের প্রক্রিয়ার সাথে ডান দিকের সঠিক ব্যাখ্যা মেলাও।",
      kind: "match_pairs",
      pairs: [
        { left: "বাষ্পীভবন", right: "তাপে তরল পানি বাষ্পে পরিণত হওয়া" },
        { left: "ঘনীভবন", right: "ঠাণ্ডায় বাষ্প থেকে পানিকণা বা মেঘ হওয়া" },
        { left: "পানির রাসায়নিক সংকেত", right: "H₂O (২টি হাইড্রোজেন, ১টি অক্সিজেন)" },
        { left: "নিরাপদ পানি শোধন", right: "২০ মিনিট ফুটিয়ে জীবাণুমুক্ত করা" },
      ],
    },
    mcq: [
      {
        id: "wc1",
        question_bn: "জলীয় বাষ্প ঠাণ্ডা হয়ে পানির বিন্দুতে পরিণত হওয়ার প্রক্রিয়াকে কী বলে?",
        options: ["বাষ্পীভবন", "ঘনীভবন", "স্ফুটন", "গলন"],
        correct_index: 1,
        hint_bn: "মেঘ তৈরি হয় এই প্রক্রিয়ায়।",
        explanation_bn: "তাপ হারিয়ে জলীয় বাষ্প তরল পানিকণায় রূপান্তরিত হওয়াকে ঘনীভবন বলে।",
      },
    ],
    short: [
      {
        id: "wcs1",
        question_bn: "নিরাপদ পানির দুটি প্রধান উৎস এবং পানি বিশুদ্ধ করার দুটি উপায় লেখো।",
        hint_bn: "গভীর নলকূপ, বৃষ্টির পানি; ফুটানো, ছাঁকন।",
        answer_bn: "উৎস: গভীর নলকূপ ও শোধিত বৃষ্টির পানি। বিশুদ্ধকরণ উপায়: ১) পানি ২০ মিনিট ধরে ফুটিয়ে নেওয়া, ২) ফিটকিরি বা পানি বিশুদ্ধকরণ ট্যাবলেট ব্যবহার করা।",
      },
    ],
    creative: {
      stem_bn: "গরমের দুপুরে তানিয়া ফ্রিজ থেকে ঠাণ্ডা পানির বোতল টেবিলে রাখল। পাঁচ মিনিট পর সে দেখল বোতলের বাইরের গায়ে ছোট ছোট পানির ফোঁটা জমেছে।",
      parts: [
        { label: "ক", marks: 1, question_bn: "পানি চক্র কী?", hint_bn: "পানির আবর্তন।", answer_bn: "যে প্রক্রিয়ায় পানি বিভিন্ন অবস্থায় পরিবর্তিত হয়ে ভূপৃষ্ঠ ও বায়ুমণ্ডলের মধ্যে সর্বত্র ছড়িয়ে পড়ে এবং আবার ফিরে আসে, তাকে পানি চক্র বলে।" },
        { label: "খ", marks: 2, question_bn: "বরফ পানিতে ভাসে কেন?", hint_bn: "ঘনত্বের পার্থক্য।", answer_bn: "পানি জমে বরফ হলে এর আয়তন কিছুটা বেড়ে যায় এবং ঘনত্ব তরল পানির চেয়ে কমে যায়। তাই বরফ পানিতে ভাসে।" },
        { label: "গ", marks: 3, question_bn: "তানিয়ার বোতলের গায়ে পানির ফোঁটা কোথা থেকে এলো ব্যাখ্যা করো।", hint_bn: "বাতাসের জলীয় বাষ্পের ঘনীভবন।", answer_bn: "আমাদের চারপাশের বাতাসে অদৃশ্য জলীয় বাষ্প থাকে। ঠাণ্ডা বোতলের সংস্পর্শে এসে সেই জলীয় বাষ্প ঘনীভবন প্রক্রিয়ায় ঠাণ্ডা হয়ে পানির ফোঁটায় পরিণত হয়েছে।" },
        { label: "ঘ", marks: 4, question_bn: "সূর্যের তাপ না থাকলে পানি চক্র ও বাংলাদেশের কৃষিকাজে কী প্রভাব পড়ত?", hint_bn: "বাষ্পীভবন, বৃষ্টি ও ফসল উৎপাদন।", answer_bn: "সূর্যের তাপ না থাকলে বাষ্পীভবন ঘটত না, ফলে মেঘ ও বৃষ্টি হতো না। বৃষ্টি না হলে নদী-খাল শুকিয়ে যেত এবং বাংলাদেশের ধানসহ সব ফসল উৎপাদন সম্পূর্ণ ব্যাহত হতো।" },
      ],
    },
  }),

  "triangle-geometry": makeLessonContent({
    summary_bn:
      "ত্রিভুজের তিন কোণের সমষ্টি কেন সবসময় ১৮০° হয় এবং ভূমি ও উচ্চতা বদলালে ক্ষেত্রফল কীভাবে বদলায় — ৩ডি জ্যামিতিক মডেল ও লাইভ ক্যালকুলেটরে হাতে-কলমে শিখো।",
    textbook_alignment_bn: "ষষ্ঠ-অষ্টম শ্রেণি · গণিত · জ্যামিতি ও পরিমিতি",
    key_points_bn: [
      "তিনটি রেখাংশ দ্বারা আবদ্ধ চিত্রকে ত্রিভুজ বলে; ত্রিভুজের তিন কোণের সমষ্টি ১৮০° (২ সমকোণ)।",
      "ত্রিভুজের ক্ষেত্রফল = ½ × ভূমি × উচ্চতা।",
      "সমকোণী ত্রিভুজে পিথাগোরাসের উপপাদ্য: অতিভুজ² = ভূমি² + লম্ব²।",
      "বাহুভেদে ত্রিভুজ ৩ প্রকার: সমবাহু, সমদ্বিবাহু ও বিষমবাহু।",
    ],
    scene_type: "triangle_geometry",
    video_title: "ত্রিভুজের তিন কোণ মিলে ১৮০° কেন?",
    video_steps: [
      {
        title_bn: "১. ত্রিভুজের তিনটি কোণ",
        duration_sec: 5,
        subtitle_bn: "যেকোনো আকারের ত্রিভুজ আঁকো — ছোট, বড়, বা চ্যাপ্টা!",
        narration_bn: "ত্রিভুজের তিনটি কোণকে কেটে পাশাপাশি বসালে কী ঘটবে জানো?",
        visual_focus: "angles",
        highlight_fact: "প্রতিটি ত্রিভুজের ৩টি বাহু, ৩টি কোণ ও ৩টি শীর্ষবিন্দু থাকে।",
      },
      {
        title_bn: "২. এক সরলরেখা = ১৮০°",
        duration_sec: 5,
        subtitle_bn: "তিনটি কোণ একসাথে বসালে নিখুঁত এক সরলকোণ অর্থাৎ ১৮০° তৈরি করে!",
        narration_bn: "তাই দুটি কোণ জানা থাকলে তৃতীয় কোণ ১৮০° থেকে বিয়োগ করেই বের করা যায়।",
        visual_focus: "straight",
        highlight_fact: "সমবাহু ত্রিভুজের প্রতিটি কোণ ১৮০° ÷ ৩ = ৬০°।",
      },
      {
        title_bn: "৩. পিথাগোরাসের ৩-৪-৫ জাদু",
        duration_sec: 5,
        subtitle_bn: "ভূমি ৩ এবং লম্ব ৪ হলে অতিভুজ সবসময় ৫ হয় (৩² + ৪² = ৯ + ১৬ = ২৫ = ৫²)।",
        narration_bn: "ঘরবাড়ি ও সেতু বানানোর সময় মিস্ত্রিরা আজও ৩-৪-৫ নিয়ম দিয়ে নিখুঁত সমকোণ মাপেন!",
        visual_focus: "pythagoras",
        highlight_fact: "অতিভুজ সমকোণী ত্রিভুজের বৃহত্তম বাহু।",
      },
    ],
    model_type: "geometric_solids",
    model_title: "জ্যামিতিক ঘনবস্তুর ৩ডি মডেল",
    hotspots: [
      { id: "prism", name_bn: "পিরামিড ও ত্রিভুজাকার তল", role_bn: "স্থাপত্যে ত্রিভুজ সবচেয়ে মজবুত কাঠামো দেয়।", color: "#0F6E56" },
      { id: "cube", name_bn: "ঘনক (৬টি সমকোণী তল)", role_bn: "প্রতিটি কোণ ৯০° এবং ১২টি সমান ধার আছে।", color: "#C85A24" },
      { id: "sphere", name_bn: "গোলক", role_bn: "কেন্দ্র থেকে পৃষ্ঠের সব বিন্দু সমান দূরত্বে থাকে।", color: "#1E466E" },
    ],
    chart_title: "বহুভুজের অন্তঃকোণের সমষ্টি",
    chart_subtitle: "বাহুর সংখ্যা বাড়লে কোণের সমষ্টি কীভাবে বাড়ে: (n - 2) × 180°",
    chart_unit: "°",
    chart_points: [
      { label: "ত্রিভুজ (৩ বাহু)", value: 180, color: "#0F6E56", note_bn: "(৩-২)×১৮০° = ১৮০°" },
      { label: "চতুর্ভুজ (৪ বাহু)", value: 360, color: "#C85A24", note_bn: "(৪-২)×১৮০° = ৩৬০°" },
      { label: "পঞ্চভুজ (৫ বাহু)", value: 540, color: "#D9822B", note_bn: "(৫-২)×১৮০° = ৫৪০°" },
      { label: "ষড়ভুজ (৬ বাহু)", value: 720, color: "#1E466E", note_bn: "(৬-২)×১৮০° = ৭২০°" },
    ],
    chart_takeaway: "যেকোনো বহুভুজকে ত্রিভুজে ভাগ করে তার মোট কোণ ও ক্ষেত্রফল সহজেই নির্ণয় করা যায়।",
    activity: {
      title_bn: "জ্যামিতি ল্যাব: ত্রিভুজের ক্ষেত্রফল হিসাব করো",
      instruction_bn: "ভূমি ও উচ্চতা পরিবর্তন করে ত্রিভুজের ক্ষেত্রফল (½ × ভূমি × উচ্চতা) দেখো।",
      kind: "slider_lab",
      slider: {
        param1_label: "ভূমি (b)",
        param1_unit: " সেমি",
        param1_min: 2,
        param1_max: 30,
        param1_default: 10,
        param2_label: "উচ্চতা (h)",
        param2_unit: " সেমি",
        param2_min: 2,
        param2_max: 24,
        param2_default: 8,
        formula_kind: "triangle_area",
        output_label: "ত্রিভুজের ক্ষেত্রফল",
        output_unit: " বর্গ সেমি",
        insight_bn: "একই ভূমি ও উচ্চতার আয়তক্ষেত্রের ঠিক অর্ধেক হলো ত্রিভুজের ক্ষেত্রফল!",
      },
    },
    mcq: [
      {
        id: "tr1",
        question_bn: "একটি ত্রিভুজের দুটি কোণ ৫০° ও ৬০° হলে তৃতীয় কোণটি কত?",
        options: ["৬০°", "৭০°", "৮০°", "৯০°"],
        correct_index: 1,
        hint_bn: "১৮০° থেকে (৫০° + ৬০°) বিয়োগ করো।",
        explanation_bn: "১৮০° - ১১০° = ৭০°।",
      },
    ],
    short: [
      {
        id: "trs1",
        question_bn: "কোনো ত্রিভুজের ভূমি ১২ সেমি এবং উচ্চতা ৫ সেমি হলে ক্ষেত্রফল কত?",
        hint_bn: "½ × ভূমি × উচ্চতা।",
        answer_bn: "ক্ষেত্রফল = ½ × ১২ × ৫ = ৩০ বর্গ সেন্টিমিটার।",
      },
    ],
    creative: {
      stem_bn: "একটি সমকোণী ত্রিভুজাকৃতি জমির ভূমি ৮ মিটার এবং লম্ব ৬ মিটার।",
      parts: [
        { label: "ক", marks: 1, question_bn: "সমকোণী ত্রিভুজ কাকে বলে?", hint_bn: "একটি কোণ ৯০°।", answer_bn: "যে ত্রিভুজের একটি কোণ সমকোণ বা ৯০°, তাকে সমকোণী ত্রিভুজ বলে।" },
        { label: "খ", marks: 2, question_bn: "জমিটির ক্ষেত্রফল নির্ণয় করো।", hint_bn: "½ × ৮ × ৬।", answer_bn: "ক্ষেত্রফল = ½ × ৮ × ৬ = ২৪ বর্গমিটার।" },
        { label: "গ", marks: 3, question_bn: "পিথাগোরাসের উপপাদ্য ব্যবহার করে জমিটির অতিভুজের দৈর্ঘ্য নির্ণয় করো।", hint_bn: "√(৮² + ৬²)।", answer_bn: "অতিভুজ = √(৮² + ৬²) = √(৬৪ + ৩৬) = √১০০ = ১০ মিটার।" },
        { label: "ঘ", marks: 4, question_bn: "জমিটির চারদিকে প্রতি মিটার ৫০ টাকা দরে বেড়া দিতে মোট কত টাকা খরচ হবে?", hint_bn: "পরিসীমা = ৮ + ৬ + ১০।", answer_bn: "জমিটির পরিসীমা = ৮ + ৬ + ১০ = ২৪ মিটার। প্রতি মিটার ৫০ টাকা দরে মোট খরচ = ২৪ × ৫০ = ১২০০ টাকা।" },
      ],
    },
  }),

  "bengali-primary": makeLessonContent({
    summary_bn:
      "ছন্দে ছন্দে বাংলা স্বরবর্ণ, ব্যঞ্জনবর্ণ ও প্রকৃতির ছড়া শেখা! ছোটদের জন্য বড় অক্ষর, রঙিন দৃশ্য ও মজার মিলানোর খেলা।",
    textbook_alignment_bn: "প্রথম শ্রেণি · আমার বাংলা বই · পাঠ ১–৫ (বর্ণমালা ও ছড়া)",
    key_points_bn: [
      "বাংলা বর্ণমালায় মোট ৫০টি বর্ণ আছে — ১১টি স্বরবর্ণ ও ৩৯টি ব্যঞ্জনবর্ণ।",
      "অ, আ, ই, ঈ, উ, ঊ, ঋ, এ, ঐ, ও, ঔ — এই ১১টি স্বরবর্ণ নিজেই উচ্চারিত হয়।",
      "সঠিক উচ্চারণ ও ছন্দে পড়লে বাংলা পড়া দ্রুত ও আনন্দদায়ক হয়।",
    ],
    scene_type: "bengali_story",
    video_title: "ছন্দে ছন্দে বাংলা বর্ণমালা ও প্রকৃতি",
    video_steps: [
      {
        title_bn: "১. ভোরের পাখি ও অ-আ",
        duration_sec: 4,
        subtitle_bn: "অ-তে অজগর আসছে তেড়ে, আ-তে আমটি আমি খাব পেড়ে!",
        narration_bn: "সকালের মিষ্টি রোদে পাখির গানের সাথে চলো আমরা বাংলা বর্ণ শিখি।",
        visual_focus: "vowels",
        highlight_fact: "স্বরবর্ণ মোট ১১টি।",
      },
      {
        title_bn: "২. ইলিশ ও ঈগল",
        duration_sec: 4,
        subtitle_bn: "ই-তে ইলিশ ভাজা খেতে মজা, ঈ-তে ঈগল পাখি আকাশে ওড়ে!",
        narration_bn: "বাংলাদেশের জাতীয় মাছ ইলিশ আর আমাদের নদীমাতৃক প্রকৃতি!",
        visual_focus: "nature",
        highlight_fact: "২১শে ফেব্রুয়ারি আমাদের আন্তর্জাতিক মাতৃভাষা দিবস।",
      },
      {
        title_bn: "৩. শব্দ গড়ি মজা করে",
        duration_sec: 4,
        subtitle_bn: "ব + ই = বই, ক + ল + ম = কলম, পা + খি = পাখি!",
        narration_bn: "পাশাপাশি বর্ণ বসিয়েই তৈরি হয় সুন্দর সুন্দর বাংলা শব্দ।",
        visual_focus: "words",
        highlight_fact: "প্রতিদিন ১০ মিনিট জোরে জোরে বাংলা পড়লে উচ্চারণ সুন্দর হয়।",
      },
    ],
    model_type: "geometric_solids",
    model_title: "রঙিন ব্লক ও আকারের ৩ডি খেলাঘর",
    hotspots: [
      { id: "cube", name_bn: "চারকোনা বাক্স (ঘনক)", role_bn: "লুডুর ছক্কা বা বইয়ের বাক্সের মতো আকার।", color: "#D96B27" },
      { id: "sphere", name_bn: "গোল বল (গোলক)", role_bn: "মার্বেল ও ফুটবলের মতো গোল।", color: "#0F6E56" },
      { id: "cylinder", name_bn: "গোল ঢোল (সিলিন্ডার)", role_bn: "পেন্সিল বক্স বা জলের বোতলের মতো আকার।", color: "#1E466E" },
    ],
    chart_title: "বাংলা বর্ণমালার পরিবার",
    chart_subtitle: "মোট ৫০টি বর্ণের মধ্যে স্বরবর্ণ ও ব্যঞ্জনবর্ণের সংখ্যা",
    chart_unit: "টি",
    chart_points: [
      { label: "স্বরবর্ণ", value: 11, color: "#D96B27", note_bn: "অ থেকে ঔ পর্যন্ত ১১টি" },
      { label: "ব্যঞ্জনবর্ণ", value: 39, color: "#0F6E56", note_bn: "ক থেকে ঁ পর্যন্ত ৩৯টি" },
      { label: "মোট বর্ণমালা", value: 50, color: "#1E466E", note_bn: "১১ + ৩৯ = ৫০টি বাংলা বর্ণ" },
    ],
    chart_takeaway: "১১টি স্বরবর্ণ ও ৩৯টি ব্যঞ্জনবর্ণ মিলেই আমাদের প্রাণের বাংলা বর্ণমালা!",
    activity: {
      title_bn: "খেলা: বর্ণ দিয়ে শব্দ মেলাও!",
      instruction_bn: "বাম দিকের বর্ণের সাথে ডান দিকের সঠিক শব্দটি মেলাও।",
      kind: "match_pairs",
      pairs: [
        { left: "আ", right: "আম — মিষ্টি ফলের রাজা" },
        { left: "ই", right: "ইলিশ — বাংলাদেশের জাতীয় মাছ" },
        { left: "শ", right: "শাপলা — আমাদের জাতীয় ফুল" },
        { left: "দ", right: "দোয়েল — আমাদের জাতীয় পাখি" },
      ],
    },
    mcq: [
      {
        id: "bn1",
        question_bn: "বাংলা বর্ণমালায় মোট কয়টি স্বরবর্ণ আছে?",
        options: ["৯টি", "১০টি", "১১টি", "১২টি"],
        correct_index: 2,
        hint_bn: "অ, আ, ই, ঈ, উ, ঊ, ঋ, এ, ঐ, ও, ঔ — গুনে দেখো!",
        explanation_bn: "বাংলা বর্ণমালায় মোট ১১টি স্বরবর্ণ আছে।",
      },
    ],
    short: [
      {
        id: "bns1",
        question_bn: "বাংলাদেশের জাতীয় ফুল ও জাতীয় পাখির নাম লেখো।",
        hint_bn: "পুকুরে ফোটে সাদা ফুল, আর সাদা-কালো মিষ্টি গানের পাখি।",
        answer_bn: "বাংলাদেশের জাতীয় ফুল শাপলা এবং জাতীয় পাখি দোয়েল।",
      },
    ],
    creative: {
      stem_bn: "সকালবেলা মিনা বাগানে গিয়ে দেখল লাল গোলাপ ফুটেছে, গাছে দোয়েল ডাকছে আর পুকুরে সাদা শাপলা ভাসছে।",
      parts: [
        { label: "ক", marks: 1, question_bn: "মিনা কখন বাগানে গেল?", hint_bn: "দিনের শুরুতে।", answer_bn: "মিনা সকালবেলা বাগানে গেল।" },
        { label: "খ", marks: 2, question_bn: "বাগানে মিনা কী কী ফুল ও পাখি দেখল?", hint_bn: "গল্পের লাইনটা আবার পড়ো।", answer_bn: "মিনা লাল গোলাপ, সাদা শাপলা ফুল এবং দোয়েল পাখি দেখল।" },
        { label: "গ", marks: 3, question_bn: "তোমার প্রিয় একটি ফুল সম্পর্কে তিনটি সুন্দর বাক্য লেখো।", hint_bn: "রঙ, গন্ধ ও কোথায় ফোটে লেখো।", answer_bn: "আমার প্রিয় ফুল শাপলা। এটি পুকুর ও বিলের পানিতে ফোটে। শাপলা আমাদের দেশের জাতীয় ফুল।" },
        { label: "ঘ", marks: 4, question_bn: "গাছ ও পাখি রক্ষা করা আমাদের কেন উচিত?", hint_bn: "প্রকৃতির সৌন্দর্য ও অক্সিজেন।", answer_bn: "গাছ আমাদের ছায়া, ফল ও অক্সিজেন দেয় এবং পাখি আমাদের প্রকৃতিকে সুন্দর রাখে ও ক্ষতিকর পোকা খায়। তাই আমাদের গাছ লাগানো ও পাখিদের ভালোবাসা উচিত।" },
      ],
    },
  }),
};

// Complete Grades (Class 1 to 12 across streams)
const GRADES_DATA = [
  { slug: "class-1", name_bn: "প্রথম শ্রেণি", short_label: "১ম", stream: "general", age_group: "primary", order_index: 1, accent_color: "#D96B27" },
  { slug: "class-2", name_bn: "দ্বিতীয় শ্রেণি", short_label: "২য়", stream: "general", age_group: "primary", order_index: 2, accent_color: "#D9822B" },
  { slug: "class-3", name_bn: "তৃতীয় শ্রেণি", short_label: "৩য়", stream: "general", age_group: "primary", order_index: 3, accent_color: "#C85A24" },
  { slug: "class-4", name_bn: "চতুর্থ শ্রেণি", short_label: "৪র্থ", stream: "general", age_group: "primary", order_index: 4, accent_color: "#B86B27" },
  { slug: "class-5", name_bn: "পঞ্চম শ্রেণি", short_label: "৫ম", stream: "general", age_group: "primary", order_index: 5, accent_color: "#0F6E56" },
  { slug: "class-6", name_bn: "ষষ্ঠ শ্রেণি", short_label: "৬ষ্ঠ", stream: "general", age_group: "junior", order_index: 6, accent_color: "#0F6E56" },
  { slug: "class-7", name_bn: "সপ্তম শ্রেণি", short_label: "৭ম", stream: "general", age_group: "junior", order_index: 7, accent_color: "#0D7C66" },
  { slug: "class-8", name_bn: "অষ্টম শ্রেণি", short_label: "৮ম", stream: "general", age_group: "junior", order_index: 8, accent_color: "#1B6B73" },
  { slug: "class-9-10", name_bn: "নবম-দশম শ্রেণি", short_label: "৯ম-১০ম", stream: "general", age_group: "secondary", order_index: 9, accent_color: "#1E466E" },
  { slug: "class-11-12", name_bn: "একাদশ-দ্বাদশ শ্রেণি", short_label: "১১শ-১২শ", stream: "general", age_group: "secondary", order_index: 10, accent_color: "#2B3A67" },
];

// Authentic NCTB Books across all 10 Grade Groups + English Version & Technical tracks
const BOOKS_DATA = [
  // Class 1
  {
    grade_slug: "class-1", slug: "amar-bangla-boi-1", title_bn: "আমার বাংলা বই", subject_bn: "বাংলা", stream: "general",
    cover_bg: "#C85A24", cover_accent: "#F7DFC2", cover_pattern: "motif",
    description_bn: "স্বরবর্ণ, ব্যঞ্জনবর্ণ, ছন্দে ছন্দে ছড়া আর ছবির গল্পে বাংলা শেখার প্রথম ধাপ।", is_featured: false,
    chapters: [
      { num: 1, title: "পাঠ ১–৫: বর্ণমালা ও ছড়ার জগত", summary: "ছন্দে ছন্দে স্বরবর্ণ ও শব্দ গঠন।", lessons: [{ slug: "class1-bangla-bornomala", title: "স্বরবর্ণ, ছড়া ও জাতীয় প্রতীক", template: "bengali-primary", is_free: true }] },
      { num: 2, title: "পাঠ ৬–১০: আমাদের প্রকৃতি ও পাখি", summary: "পাখি, ফুল ও ঋতুর মজার গল্প।", lessons: [{ slug: "class1-bangla-prokriti", title: "ভোরের পাখি ও শাপলা পুকুর", template: "bengali-primary", is_free: true }] },
    ],
  },
  {
    grade_slug: "class-1", slug: "prathomik-gonit-1", title_bn: "প্রাথমিক গণিত (১ম শ্রেণি)", subject_bn: "গণিত", stream: "general",
    cover_bg: "#0F6E56", cover_accent: "#D9F2E6", cover_pattern: "dots",
    description_bn: "১ থেকে ১০০ সংখ্যা গণনা, যোগ-বিয়োগ ও জ্যামিতিক আকারের রঙিন খেলা।", is_featured: false,
    chapters: [
      { num: 1, title: "অধ্যায় ১: সংখ্যার মজা ও তুলনা", summary: "ছবি গুনে সংখ্যা চেনা ও যোগ শেখা।", lessons: [{ slug: "class1-math-numbers", title: "সংখ্যার গল্প ও সমান ভাগ", template: "fractions-primary", is_free: true }] },
    ],
  },
  // Class 2
  {
    grade_slug: "class-2", slug: "amar-bangla-boi-2", title_bn: "আমার বাংলা বই (২য় শ্রেণি)", subject_bn: "বাংলা", stream: "general",
    cover_bg: "#B54A28", cover_accent: "#FDE7D4", cover_pattern: "motif",
    description_bn: "জলপরী ও কাঠুরে, আমাদের ছোট নদী ও মুক্তিযুদ্ধের গল্পে সাজানো পাঠ্যবই।", is_featured: false,
    chapters: [
      { num: 1, title: "পাঠ ১: আমাদের ছোট নদী ও ছড়া", summary: "রবীন্দ্রনাথের ছড়া ও বাংলার প্রকৃতি।", lessons: [{ slug: "class2-bangla-nodi", title: "ছন্দ ও শব্দার্থের খেলা", template: "bengali-primary", is_free: true }] },
    ],
  },
  {
    grade_slug: "class-2", slug: "prathomik-gonit-2", title_bn: "প্রাথমিক গণিত (২য় শ্রেণি)", subject_bn: "গণিত", stream: "general",
    cover_bg: "#1B6B73", cover_accent: "#D4F0F2", cover_pattern: "dots",
    description_bn: "স্থানীয় মান, গুণ-ভাগের নামতা এবং দৈনন্দিন হিসাবের সহজ অনুশীলন।", is_featured: false,
    chapters: [
      { num: 1, title: "অধ্যায় ১: ভগ্নাংশ ও জ্যামিতিক আকার", summary: "অর্ধেক, চার ভাগের এক ভাগ ও জ্যামিতি।", lessons: [{ slug: "class2-math-shapes", title: "অর্ধেক ও চার ভাগের এক ভাগ", template: "fractions-primary", is_free: true }] },
    ],
  },
  // Class 3
  {
    grade_slug: "class-3", slug: "prathomik-biggan-3", title_bn: "প্রাথমিক বিজ্ঞান (৩য় শ্রেণি)", subject_bn: "বিজ্ঞান", stream: "general",
    cover_bg: "#16654E", cover_accent: "#D7F3E3", cover_pattern: "leaf",
    description_bn: "আমাদের পরিবেশ, জীব ও জড়, পানি এবং মাটির রহস্য হাতে-কলমে জানা।", is_featured: false,
    chapters: [
      { num: 1, title: "অধ্যায় ৪: জীবনের জন্য পানি", summary: "পানির উৎস, ব্যবহার ও সংরক্ষণ।", lessons: [{ slug: "class3-sci-water", title: "পানির উৎস ও বাষ্প-মেঘের খেলা", template: "water-cycle", is_free: true }] },
    ],
  },
  {
    grade_slug: "class-3", slug: "prathomik-gonit-3", title_bn: "প্রাথমিক গণিত (৩য় শ্রেণি)", subject_bn: "গণিত", stream: "general",
    cover_bg: "#C4711E", cover_accent: "#FFF0D6", cover_pattern: "dots",
    description_bn: "যোগ, বিয়োগ, গুণ, ভাগ, বাংলাদেশি মুদ্রা ও সাধারণ ভগ্নাংশের সহজ পাঠ।", is_featured: false,
    chapters: [
      { num: 1, title: "অধ্যায় ৮: ভগ্নাংশ", summary: "লব, হর ও ভগ্নাংশের যোগ।", lessons: [{ slug: "class3-math-fractions", title: "রঙিন ফিতায় ভগ্নাংশ চিনি", template: "fractions-primary", is_free: true }] },
    ],
  },
  // Class 4
  {
    grade_slug: "class-4", slug: "prathomik-gonit-4", title_bn: "প্রাথমিক গণিত (৪র্থ শ্রেণি)", subject_bn: "গণিত", stream: "general",
    cover_bg: "#D96B27", cover_accent: "#FDEBD6", cover_pattern: "dots",
    description_bn: "সাধারণ ও দশমিক ভগ্নাংশ, গুণিতক-গুণনীয়ক এবং কোণ ও ত্রিভুজের জীবন্ত পাঠ।", is_featured: true,
    chapters: [
      { num: 8, title: "অধ্যায় ৮: সাধারণ ভগ্নাংশ", summary: "প্রকৃত, অপ্রকৃত, সমতুল ভগ্নাংশ ও ভগ্নাংশের তুলনা।", lessons: [{ slug: "class4-math-fractions", title: "পিঠা ভাগের গল্পে সাধারণ ভগ্নাংশ", template: "fractions-primary", is_free: true }] },
      { num: 13, title: "অধ্যায় ১৩: রেখা ও কোণ", summary: "সমকোণ, সূক্ষ্মকোণ ও ত্রিভুজ।", lessons: [{ slug: "class4-math-triangles", title: "কোণ ও ত্রিভুজের মজার জগৎ", template: "triangle-geometry", is_free: false }] },
    ],
  },
  {
    grade_slug: "class-4", slug: "prathomik-biggan-4", title_bn: "প্রাথমিক বিজ্ঞান (৪র্থ শ্রেণি)", subject_bn: "বিজ্ঞান", stream: "general",
    cover_bg: "#0F6E56", cover_accent: "#D9F2E6", cover_pattern: "leaf",
    description_bn: "উদ্ভিদ ও প্রাণী, আবহাওয়া ও জলবায়ু, এবং মহাবিশ্বের প্রাথমিক পরিচয়।", is_featured: false,
    chapters: [
      { num: 1, title: "অধ্যায় ১: জীব ও পরিবেশ", summary: "খাদ্যের জন্য উদ্ভিদের ওপর প্রাণীর নির্ভরতা।", lessons: [{ slug: "class4-sci-plants", title: "সবুজ পাতার খাদ্য তৈরির রহস্য", template: "photosynthesis", is_free: true }] },
    ],
  },
  // Class 5
  {
    grade_slug: "class-5", slug: "prathomik-biggan-5", title_bn: "প্রাথমিক বিজ্ঞান (৫ম শ্রেণি)", subject_bn: "বিজ্ঞান", stream: "general",
    cover_bg: "#125E5A", cover_accent: "#D2F2EE", cover_pattern: "orbit",
    description_bn: "মহাবিশ্ব, পানি চক্র, পরিবেশ দূষণ এবং আমাদের জীবনে তথ্য ও প্রযুক্তির অ্যানিমেশন।", is_featured: true,
    chapters: [
      { num: 3, title: "অধ্যায় ৩: জীবনের জন্য পানি", summary: "পানি চক্র, বাষ্পীভবন, ঘনীভবন ও নিরাপদ পানি।", lessons: [{ slug: "class5-sci-water-cycle", title: "পানি চক্র: নদী থেকে মেঘ ও বৃষ্টি", template: "water-cycle", is_free: true }] },
      { num: 8, title: "অধ্যায় ৮: মহাবিশ্ব ও সৌরজগৎ", summary: "আহ্নিক গতি, বার্ষিক গতি, চাঁদের দশা ও গ্রহ।", lessons: [{ slug: "class5-sci-solar-system", title: "সৌরজগৎ, দিন-রাত ও ঋতু পরিবর্তন", template: "solar-system", is_free: true }] },
    ],
  },
  {
    grade_slug: "class-5", slug: "prathomik-gonit-5", title_bn: "প্রাথমিক গণিত (৫ম শ্রেণি)", subject_bn: "গণিত", stream: "general",
    cover_bg: "#B85C24", cover_accent: "#FCE6D4", cover_pattern: "dots",
    description_bn: "শতকরা, গড়, জ্যামিতি, আয়তক্ষেত্র ও ত্রিভুজের ক্ষেত্রফলের হাতে-কলমে অনুশীলন।", is_featured: false,
    chapters: [
      { num: 11, title: "অধ্যায় ১১: পরিমাপ ও ক্ষেত্রফল", summary: "ত্রিভুজ ও চতুর্ভুজের ক্ষেত্রফল নির্ণয়।", lessons: [{ slug: "class5-math-area", title: "ত্রিভুজের ক্ষেত্রফল ও জ্যামিতি ল্যাব", template: "triangle-geometry", is_free: true }] },
    ],
  },
  // Class 6
  {
    grade_slug: "class-6", slug: "biggan-6", title_bn: "বিজ্ঞান (৬ষ্ঠ শ্রেণি)", subject_bn: "বিজ্ঞান", stream: "general",
    cover_bg: "#0F6E56", cover_accent: "#D9F2E6", cover_pattern: "leaf",
    description_bn: "উদ্ভিদ ও প্রাণীর কোষীয় সংগঠন, সালোকসংশ্লেষণ এবং আলোর ঘটনার ৩ডি পাঠ।", is_featured: true,
    chapters: [
      { num: 3, title: "অধ্যায় ৩: উদ্ভিদ ও প্রাণীর কোষীয় সংগঠন", summary: "কোষপ্রাচীর, নিউক্লিয়াস, ক্লোরোপ্লাস্ট ও মাইটোকন্ড্রিয়া।", lessons: [{ slug: "class6-sci-plant-cell", title: "উদ্ভিদ কোষ ও অঙ্গাণুসমূহের ৩ডি ভ্রমণ", template: "plant-cell", is_free: true }] },
      { num: 5, title: "অধ্যায় ৫: সালোকসংশ্লেষণ", summary: "উদ্ভিদ কীভাবে খাদ্য ও অক্সিজেন তৈরি করে।", lessons: [{ slug: "class6-sci-photosynthesis", title: "সূর্যের আলোয় পাতার খাদ্য তৈরি", template: "photosynthesis", is_free: false }] },
    ],
  },
  {
    grade_slug: "class-6", slug: "gonit-6", title_bn: "গণিত (৬ষ্ঠ শ্রেণি)", subject_bn: "গণিত", stream: "general",
    cover_bg: "#1E466E", cover_accent: "#D7E8FA", cover_pattern: "dots",
    description_bn: "বীজগণিতীয় রাশি, সরল সমীকরণ ও জ্যামিতির মৌলিক ধারণা।", is_featured: false,
    chapters: [
      { num: 6, title: "অধ্যায় ৬: জ্যামিতির মৌলিক ধারণা", summary: "কোণ, ত্রিভুজ ও ঘনবস্তু।", lessons: [{ slug: "class6-math-geometry", title: "ত্রিভুজের তিন কোণ ও ঘনবস্তু", template: "triangle-geometry", is_free: true }] },
    ],
  },
  {
    grade_slug: "class-6", slug: "science-ev-6", title_bn: "Science (Class 6 · English Version)", subject_bn: "Science (EV)", stream: "english_version",
    cover_bg: "#19535F", cover_accent: "#D4F1F4", cover_pattern: "leaf",
    description_bn: "NCTB English Version Science with bilingual Bengali-English interactive explanations & 3D cell models.", is_featured: false,
    chapters: [
      { num: 3, title: "Chapter 3: Cellular Organization of Plants & Animals", summary: "3D Plant cell organelles explained clearly.", lessons: [{ slug: "class6-ev-cell", title: "Plant Cell & Organelles (দ্বিভাষিক পাঠ)", template: "plant-cell", is_free: true }] },
    ],
  },
  // Class 7
  {
    grade_slug: "class-7", slug: "biggan-7", title_bn: "বিজ্ঞান (৭ম শ্রেণি)", subject_bn: "বিজ্ঞান", stream: "general",
    cover_bg: "#0D7C66", cover_accent: "#D4F5EC", cover_pattern: "leaf",
    description_bn: "নিম্নশ্রেণির জীব, ভাইরাস-ব্যাকটেরিয়া, শ্বসন, তাপ ও তড়িৎ প্রবাহের অ্যানিমেটেড পাঠ।", is_featured: true,
    chapters: [
      { num: 1, title: "অধ্যায় ১: নিম্নশ্রেণির জীব ও রোগপ্রতিরোধ", summary: "ভাইরাস, ব্যাকটেরিয়া ও মশা কামড়ালে দেহে কী ঘটে।", lessons: [{ slug: "class7-sci-mosquito", title: "মশা কামড়ালে দেহে কী ঘটে?", template: "mosquito-immunity", is_free: true }] },
      { num: 10, title: "অধ্যায় ১০: বিদ্যুৎ ও চুম্বকের ঘটনা", summary: "তড়িৎ প্রবাহ ও সরল বর্তনী।", lessons: [{ slug: "class7-sci-electricity", title: "তারের ভেতর তড়িৎ প্রবাহ ও বর্তনী", template: "ohms-law", is_free: false }] },
    ],
  },
  {
    grade_slug: "class-7", slug: "gonit-7", title_bn: "গণিত (৭ম শ্রেণি)", subject_bn: "গণিত", stream: "general",
    cover_bg: "#264653", cover_accent: "#D6EDF2", cover_pattern: "dots",
    description_bn: "মূলদ সংখ্যা, বীজগণিতীয় সূত্রাবলি এবং ত্রিভুজের সর্বসমতা।", is_featured: false,
    chapters: [
      { num: 9, title: "অধ্যায় ৯: ত্রিভুজ", summary: "ত্রিভুজের তিন কোণের সমষ্টি ও সর্বসমতা।", lessons: [{ slug: "class7-math-triangle", title: "ত্রিভুজের তিন কোণের সমষ্টি ১৮০° প্রমাণ", template: "triangle-geometry", is_free: true }] },
    ],
  },
  // Class 8
  {
    grade_slug: "class-8", slug: "biggan-8", title_bn: "বিজ্ঞান (৮ম শ্রেণি)", subject_bn: "বিজ্ঞান", stream: "general",
    cover_bg: "#1B6B73", cover_accent: "#D4F2F5", cover_pattern: "orbit",
    description_bn: "পরমাণুর গঠন, সালোকসংশ্লেষণ, মহাকর্ষ ও আলোর প্রতিসরণের ৩ডি বিজ্ঞান ল্যাব।", is_featured: true,
    chapters: [
      { num: 4, title: "অধ্যায় ৪: উদ্ভিদে খাদ্য তৈরি ও সালোকসংশ্লেষণ", summary: "সালোকসংশ্লেষণের প্রক্রিয়া ও আলোর ভূমিকা।", lessons: [{ slug: "class8-sci-photosynthesis", title: "সালোকসংশ্লেষণ ও অক্সিজেন উৎপাদন ল্যাব", template: "photosynthesis", is_free: true }] },
      { num: 6, title: "অধ্যায় ৬: পরমাণুর গঠন", summary: "ইলেকট্রন, প্রোটন, নিউট্রন ও বোর মডেল।", lessons: [{ slug: "class8-sci-atom", title: "পরমাণুর গঠন ও মুক্ত ইলেকট্রন", template: "ohms-law", is_free: false }] },
    ],
  },
  {
    grade_slug: "class-8", slug: "gonit-8", title_bn: "গণিত (৮ম শ্রেণি)", subject_bn: "গণিত", stream: "general",
    cover_bg: "#3D405B", cover_accent: "#E3E5F2", cover_pattern: "dots",
    description_bn: "প্যাটার্ন, মুনাফা, পিথাগোরাসের উপপাদ্য এবং বৃত্তের উপপাদ্যসমূহ।", is_featured: false,
    chapters: [
      { num: 9, title: "অধ্যায় ৯: পিথাগোরাসের উপপাদ্য", summary: "সমকোণী ত্রিভুজের বাহুগুলোর সম্পর্ক ও প্রয়োগ।", lessons: [{ slug: "class8-math-pythagoras", title: "পিথাগোরাসের উপপাদ্য ও ৩-৪-৫ সূত্র", template: "triangle-geometry", is_free: true }] },
    ],
  },
  // Class 9-10
  {
    grade_slug: "class-9-10", slug: "physics-9-10", title_bn: "পদার্থবিজ্ঞান (নবম-দশম)", subject_bn: "পদার্থবিজ্ঞান", stream: "general",
    cover_bg: "#1E466E", cover_accent: "#D6E8FA", cover_pattern: "orbit",
    description_bn: "গতি, বল, আলোর প্রতিসরণ ও চল তড়িতের বোর্ড পরীক্ষামুখী ৩ডি ল্যাব ও সৃজনশীল প্রশ্ন।", is_featured: true,
    chapters: [
      { num: 11, title: "অধ্যায় ১১: চল তড়িৎ ও ওহমের সূত্র", summary: "বিভব পার্থক্য, রোধ, শ্রেণি ও সমান্তরাল বর্তনী।", lessons: [{ slug: "ssc-physics-ohms-law", title: "ওহমের সূত্র (V = IR) ও বর্তনী ল্যাব", template: "ohms-law", is_free: true }] },
      { num: 9, title: "অধ্যায় ৯: আলোর প্রতিসরণ ও প্রিজম", summary: "স্নেলের সূত্র ও বর্ণালি বিচ্ছুরণ।", lessons: [{ slug: "ssc-physics-prism", title: "আলোর প্রতিসরণ ও প্রিজমে বিচ্ছুরণ", template: "prism-optics", is_free: false }] },
    ],
  },
  {
    grade_slug: "class-9-10", slug: "biology-9-10", title_bn: "জীববিজ্ঞান (নবম-দশম)", subject_bn: "জীববিজ্ঞান", stream: "general",
    cover_bg: "#0F6E56", cover_accent: "#D7F4E8", cover_pattern: "leaf",
    description_bn: "জীবকোষ, জীবনীশক্তি, বংশগতি ও DNA-এর ৩ডি মডেলসহ পূর্ণাঙ্গ SSC প্রস্তুতি।", is_featured: true,
    chapters: [
      { num: 12, title: "অধ্যায় ১২: জীবের বংশগতি ও বিবর্তন", summary: "ক্রোমোজোম, DNA ডাবল হেলিক্স ও অনুলিপন।", lessons: [{ slug: "ssc-biology-dna", title: "DNA-এর দ্বি-সর্পিল গঠন ও জেনেটিক কোড", template: "dna-helix", is_free: true }] },
      { num: 2, title: "অধ্যায় ২: জীবকোষ ও টিস্যু", summary: "উদ্ভিদ ও প্রাণী কোষের সূক্ষ্ম গঠন।", lessons: [{ slug: "ssc-biology-cell", title: "ইলেকট্রন অণুবীক্ষণে উদ্ভিদ কোষ", template: "plant-cell", is_free: false }] },
    ],
  },
  {
    grade_slug: "class-9-10", slug: "chemistry-9-10", title_bn: "রসায়ন (নবম-দশম)", subject_bn: "রসায়ন", stream: "general",
    cover_bg: "#8C3B2B", cover_accent: "#FADCD5", cover_pattern: "orbit",
    description_bn: "পদার্থের গঠন, পর্যায় সারণি, রাসায়নিক বন্ধন ও মোলের ধারণা।", is_featured: false,
    chapters: [
      { num: 3, title: "অধ্যায় ৩: পদার্থের গঠন", summary: "বোর পরমাণু মডেল, ইলেকট্রন বিন্যাস ও আইসোটোপ।", lessons: [{ slug: "ssc-chemistry-atom", title: "বোর পরমাণু মডেল ও ইলেকট্রন কক্ষপথ", template: "ohms-law", is_free: true }] },
      { num: 5, title: "অধ্যায় ৫: রাসায়নিক বন্ধন", summary: "আয়নিক ও সমযোজী বন্ধন (H₂O অণু)।", lessons: [{ slug: "ssc-chemistry-water-bond", title: "সমযোজী বন্ধন ও H₂O অণুর জ্যামিতি", template: "water-cycle", is_free: false }] },
    ],
  },
  {
    grade_slug: "class-9-10", slug: "math-9-10", title_bn: "গণিত (নবম-দশম)", subject_bn: "গণিত", stream: "general",
    cover_bg: "#2F4858", cover_accent: "#D9EAF2", cover_pattern: "dots",
    description_bn: "সেট-ফাংশন, ত্রিকোণমিতিক অনুপাত, পরিমিতি ও জ্যামিতির ধাপে ধাপে সমাধান।", is_featured: false,
    chapters: [
      { num: 9, title: "অধ্যায় ৯: ত্রিকোণমিতিক অনুপাত", summary: "সমকোণী ত্রিভুজ ও পিথাগোরাসের প্রয়োগ।", lessons: [{ slug: "ssc-math-trig", title: "সমকোণী ত্রিভুজ ও পিথাগোরাস প্রয়োগ", template: "triangle-geometry", is_free: true }] },
    ],
  },
  {
    grade_slug: "class-9-10", slug: "technical-electrical-9-10", title_bn: "জেনারেল ইলেকট্রিক্যাল ওয়ার্কস (কারিগরি)", subject_bn: "কারিগরি", stream: "technical",
    cover_bg: "#9A5B13", cover_accent: "#FDECC8", cover_pattern: "orbit",
    description_bn: "এসএসসি ভোকেশনাল শিক্ষার্থীদের জন্য ব্যবহারিক সার্কিট, ওহমের সূত্র ও হাউস ওয়্যারিং।", is_featured: false,
    chapters: [
      { num: 1, title: "অধ্যায় ১: বৈদ্যুতিক বর্তনী ও ওহমের সূত্র", summary: "ভোল্টেজ, কারেন্ট, রোধ ও নিরাপদ ওয়্যারিং।", lessons: [{ slug: "voc-electrical-ohms", title: "ব্যবহারিক সার্কিট ও ওহমের সূত্র ল্যাব", template: "ohms-law", is_free: true }] },
    ],
  },
  // Class 11-12
  {
    grade_slug: "class-11-12", slug: "physics-1st-11-12", title_bn: "পদার্থবিজ্ঞান প্রথম পত্র", subject_bn: "পদার্থবিজ্ঞান", stream: "general",
    cover_bg: "#1D3557", cover_accent: "#D6E5F7", cover_pattern: "orbit",
    description_bn: "ভেক্টর, নিউটনীয় বলবিদ্যা, প্রিজম ও আলোকবিজ্ঞানের উচ্চমাধ্যমিক ৩ডি সংস্করণ।", is_featured: true,
    chapters: [
      { num: 6, title: "অধ্যায় ৬: জ্যামিতিক আলোকবিজ্ঞান ও প্রিজম", summary: "ন্যূনতম বিচ্যুতি কোণ, প্রতিসরাঙ্ক ও বর্ণালি বিচ্ছুরণ।", lessons: [{ slug: "hsc-physics-prism", title: "প্রিজমে আলোর বিচ্ছুরণ ও ন্যূনতম বিচ্যুতি", template: "prism-optics", is_free: true }] },
    ],
  },
  {
    grade_slug: "class-11-12", slug: "chemistry-1st-11-12", title_bn: "রসায়ন প্রথম পত্র", subject_bn: "রসায়ন", stream: "general",
    cover_bg: "#7A2E2E", cover_accent: "#F9DADA", cover_pattern: "orbit",
    description_bn: "গুণগত রসায়ন, বোর মডেল, কোয়ান্টাম সংখ্যা ও রাসায়নিক বন্ধন।", is_featured: false,
    chapters: [
      { num: 2, title: "অধ্যায় ২: গুণগত রসায়ন ও পরমাণু মডেল", summary: "রাদারফোর্ড-বোর মডেল ও পারমাণবিক বর্ণালি।", lessons: [{ slug: "hsc-chem-bohr", title: "বোর পরমাণু মডেল ও বর্ণালি রেখা", template: "prism-optics", is_free: true }] },
    ],
  },
  {
    grade_slug: "class-11-12", slug: "biology-1st-11-12", title_bn: "জীববিজ্ঞান প্রথম পত্র", subject_bn: "জীববিজ্ঞান", stream: "general",
    cover_bg: "#145A4A", cover_accent: "#D3F2E9", cover_pattern: "leaf",
    description_bn: "কোষ ও এর গঠন, DNA অনুলিপন এবং অনুজীব (ভাইরাস ও ব্যাকটেরিওফাজ)-এর ৩ডি পাঠ।", is_featured: true,
    chapters: [
      { num: 1, title: "অধ্যায় ১: কোষ ও এর গঠন (DNA)", summary: "নিউক্লিক অ্যাসিড, DNA ডাবল হেলিক্স ও ট্রান্সক্রিপশন।", lessons: [{ slug: "hsc-bio-dna", title: "DNA গঠন, ওয়াটসন-ক্রিক মডেল ও অনুলিপন", template: "dna-helix", is_free: true }] },
      { num: 4, title: "অধ্যায় ৪: অণুজীব (ভাইরাস ও ব্যাকটেরিওফাজ)", summary: "T2 ব্যাকটেরিওফাজ ও ডেঙ্গু ভাইরাসের গঠন।", lessons: [{ slug: "hsc-bio-virus", title: "ভাইরাসের গঠন ও দেহের প্রতিরোধ ব্যবস্থা", template: "mosquito-immunity", is_free: false }] },
    ],
  },
];

async function seed() {
  await createSchema();

  // 1. Seed platform settings
  const settings = [
    ["paywall_enabled", "false"],
    ["free_lessons_per_book", "2"],
    ["bkash_merchant_number", "01700-123456"],
    ["nagad_merchant_number", "01800-123456"],
    ["announcement_bn", "এখন প্রথম থেকে দ্বাদশ শ্রেণির সব পাঠ সম্পূর্ণ বিনামূল্যে! প্রতি সপ্তাহে নতুন অধ্যায় ও ৩ডি মডেল যোগ হচ্ছে।"],
  ];
  for (const [k, v] of settings) {
    await sql.query(
      `INSERT INTO platform_settings (key, value) VALUES ($1, $2) ON CONFLICT (key) DO NOTHING`,
      [k, v]
    );
  }
  console.log("✓ Platform settings seeded");

  // 2. Seed subscription plans (free + ৳30 monthly + ৳80 quarterly + ৳300 yearly)
  const plans = [
    {
      code: "free",
      name_bn: "ফ্রি শিক্ষার্থী",
      duration_days: 3650,
      price_bdt: 0,
      badge_bn: "বর্তমানে সবার জন্য উন্মুক্ত",
      features_bn: [
        "প্রথম থেকে দ্বাদশ শ্রেণির বইয়ের তাক",
        "অ্যানিমেটেড ভিডিও-দৃশ্য ও বাংলা উপশিরোনাম",
        "প্রতিটি বইয়ের প্রাথমিক অধ্যায় ও কুইজ",
        "কমিউনিটি ভিডিও দেখা ও জমা দেওয়া",
      ],
    },
    {
      code: "monthly",
      name_bn: "মাসিক আলো পাস",
      duration_days: 30,
      price_bdt: 30,
      badge_bn: "সবচেয়ে জনপ্রিয়",
      features_bn: [
        "সব শ্রেণির সব অধ্যায় ও প্রিমিয়াম ৩ডি মডেল",
        "বোর্ড পরীক্ষার সৃজনশীল (CQ) ও ব্যাখ্যাসহ কুইজ",
        "সব ভার্চুয়াল বিজ্ঞান ও গণিত ল্যাব আনলক",
        "অগ্রগতি ট্র্যাকার ও অটো-রিকারিং ছাড়া প্রিপেইড সুবিধা",
      ],
    },
    {
      code: "quarterly",
      name_bn: "ত্রৈমাসিক পাস (৩ মাস)",
      duration_days: 90,
      price_bdt: 80,
      badge_bn: "৳১০ সাশ্রয়",
      features_bn: [
        "মাসিক পাসের সব সুবিধা টানা ৩ মাস",
        "পরীক্ষার আগে মেয়াদ শেষের রিমাইন্ডার",
        "বিকাশ, নগদ বা রকেটে এককালীন প্রিপেইড পেমেন্ট",
        "অফলাইন রিভিশন নোট ও সূত্রের তালিকা",
      ],
    },
    {
      code: "yearly",
      name_bn: "বার্ষিক মেধাবী পাস (১ বছর)",
      duration_days: 365,
      price_bdt: 300,
      badge_bn: "২ মাস ফ্রি",
      features_bn: [
        "পুরো শিক্ষাবর্ষে (১২ মাস) আনলিমিটেড অ্যাক্সেস",
        "মাসে মাত্র ৳২৫ — এক কাপ চায়ের চেয়েও কম",
        "সকল নতুন অধ্যায় ও ৩ডি ল্যাব স্বয়ংক্রিয়ভাবে যুক্ত",
        "অভিভাবক প্রোগ্রেস রিপোর্ট ও সাপোর্ট",
      ],
    },
  ];
  for (const p of plans) {
    await sql.query(
      `INSERT INTO subscription_plans (code, name_bn, duration_days, price_bdt, badge_bn, features_bn)
       VALUES ($1, $2, $3, $4, $5, $6::jsonb)
       ON CONFLICT (code) DO NOTHING`,
      [p.code, p.name_bn, p.duration_days, p.price_bdt, p.badge_bn, JSON.stringify(p.features_bn)]
    );
  }
  console.log("✓ Subscription plans seeded");

  // 3. Seed Grades
  const gradeIdBySlug = {};
  for (const g of GRADES_DATA) {
    const rows = await sql.query(
      `INSERT INTO grades (slug, name_bn, short_label, stream, age_group, order_index, accent_color)
       VALUES ($1, $2, $3, $4, $5, $6, $7)
       ON CONFLICT (slug) DO UPDATE SET name_bn = EXCLUDED.name_bn, accent_color = EXCLUDED.accent_color
       RETURNING id`,
      [g.slug, g.name_bn, g.short_label, g.stream, g.age_group, g.order_index, g.accent_color]
    );
    gradeIdBySlug[g.slug] = rows[0].id;
  }
  console.log(`✓ ${GRADES_DATA.length} grades seeded`);

  // 4. Seed Books, Chapters, Lessons
  const lessonIdBySlug = {};
  let chapterCount = 0;
  let lessonCount = 0;

  for (const b of BOOKS_DATA) {
    const gradeId = gradeIdBySlug[b.grade_slug];
    const bookRows = await sql.query(
      `INSERT INTO books (grade_id, slug, title_bn, subject_bn, stream, cover_bg, cover_accent, cover_pattern, description_bn, is_featured)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
       ON CONFLICT (slug) DO UPDATE SET title_bn = EXCLUDED.title_bn, description_bn = EXCLUDED.description_bn
       RETURNING id`,
      [gradeId, b.slug, b.title_bn, b.subject_bn, b.stream, b.cover_bg, b.cover_accent, b.cover_pattern, b.description_bn, b.is_featured]
    );
    const bookId = bookRows[0].id;

    for (const ch of b.chapters) {
      const chRows = await sql.query(
        `INSERT INTO chapters (book_id, chapter_number, title_bn, summary_bn)
         VALUES ($1, $2, $3, $4)
         ON CONFLICT (book_id, chapter_number) DO UPDATE SET title_bn = EXCLUDED.title_bn
         RETURNING id`,
        [bookId, ch.num, ch.title, ch.summary]
      );
      const chapterId = chRows[0].id;
      chapterCount++;

      let lIdx = 1;
      for (const ls of ch.lessons) {
        const contentObj = RICH_LESSONS[ls.template];
        const lRows = await sql.query(
          `INSERT INTO lessons (chapter_id, lesson_number, slug, title_bn, duration_minutes, is_free, content)
           VALUES ($1, $2, $3, $4, $5, $6, $7::jsonb)
           ON CONFLICT (slug) DO UPDATE SET title_bn = EXCLUDED.title_bn, content = EXCLUDED.content
           RETURNING id`,
          [chapterId, lIdx, ls.slug, ls.title, 8 + (lIdx % 4), ls.is_free, JSON.stringify(contentObj)]
        );
        lessonIdBySlug[ls.slug] = lRows[0].id;
        lIdx++;
        lessonCount++;
      }
    }
  }
  console.log(`✓ ${BOOKS_DATA.length} books, ${chapterCount} chapters, ${lessonCount} interactive lessons seeded`);

  // 5. Seed Demo Users (Admin + Student)
  const adminHash = hashPassword("admin1234");
  const studentHash = hashPassword("student1234");

  await sql.query(
    `INSERT INTO users (name, phone, email, password_hash, role, grade_slug, plan, subscription_expires_at)
     VALUES ($1, $2, $3, $4, 'admin', 'class-9-10', 'yearly', NOW() + INTERVAL '365 days')
     ON CONFLICT (phone) DO NOTHING`,
    ["মোঃ খালেদ (অ্যাডমিন)", "01700000000", "admin@alokpath.bd", adminHash]
  );

  const studentRows = await sql.query(
    `INSERT INTO users (name, phone, email, password_hash, role, grade_slug, plan)
     VALUES ($1, $2, $3, $4, 'student', 'class-9-10', 'free')
     ON CONFLICT (phone) DO UPDATE SET name = EXCLUDED.name
     RETURNING id`,
    ["মায়া আক্তার (শিক্ষার্থী)", "01711111111", "maya@alokpath.bd", studentHash]
  );
  const studentId = studentRows[0].id;

  // Seed some progress for Maya
  for (const slug of ["class7-sci-mosquito", "ssc-physics-ohms-law", "class6-sci-plant-cell"]) {
    if (lessonIdBySlug[slug]) {
      await sql.query(
        `INSERT INTO user_progress (user_id, lesson_id, completed, quiz_score)
         VALUES ($1, $2, TRUE, 100)
         ON CONFLICT (user_id, lesson_id) DO NOTHING`,
        [studentId, lessonIdBySlug[slug]]
      );
    }
  }
  console.log("✓ Demo admin & student accounts seeded");

  // 6. Seed Community Videos (8 Approved + 2 Pending for Admin Moderation Queue)
  const existingCv = await sql.query(`SELECT COUNT(*)::int AS cnt FROM community_videos`);
  if (existingCv[0].cnt === 0) {
    const communityVideos = [
      {
        lesson_slug: "class7-sci-mosquito",
        author_name: "তানভীর আহমেদ",
        author_district: "রাজশাহী",
        author_role: "বিশ্ববিদ্যালয় শিক্ষার্থী",
        title_bn: "মশা কামড়ালে শ্বেত রক্তকণিকার লড়াই — বাংলা অ্যানিমেশন",
        video_url: "https://www.youtube.com/watch?v=alokpath-demo-1",
        script_summary_bn: "রক্তনালির ভেতরে ডেঙ্গু ভাইরাস ঢুকলে কীভাবে ফ্যাগোসাইট ও অ্যান্টিবডি কাজ করে তার ৩ মিনিটের সহজ ভিজ্যুয়াল গল্প।",
        duration_label: "৩:২৫",
        tool_used: "Claude Code + Remotion",
        status: "approved",
        views_count: 1420,
      },
      {
        lesson_slug: "ssc-physics-ohms-law",
        author_name: "নুসরাত জাহান",
        author_district: "সিলেট",
        author_role: "পদার্থবিজ্ঞান শিক্ষক",
        title_bn: "পানির ট্যাংক দিয়ে ওহমের সূত্র (V=IR) বোঝার সহজ কৌশল",
        video_url: "https://www.youtube.com/watch?v=alokpath-demo-2",
        script_summary_bn: "ভোল্টেজকে পানির চাপ এবং রোধকে সরু পাইপের সাথে তুলনা করে নবম-দশম শ্রেণির শিক্ষার্থীদের জন্য দারুণ ব্যাখ্যা।",
        duration_label: "৪:১০",
        tool_used: "Claude Code + Manim",
        status: "approved",
        views_count: 2380,
      },
      {
        lesson_slug: "class6-sci-plant-cell",
        author_name: "মাহমুদুল হাসান",
        author_district: "খুলনা",
        author_role: "মেডিকেল শিক্ষার্থী",
        title_bn: "একটি উদ্ভিদ কোষ যেন ছোট্ট এক শহর",
        video_url: "https://www.youtube.com/watch?v=alokpath-demo-3",
        script_summary_bn: "কোষপ্রাচীর, ক্লোরোপ্লাস্ট আর মাইটোকন্ড্রিয়াকে শহরের দুর্গ, রান্নাঘর আর বিদ্যুৎকেন্দ্র হিসেবে দেখানো হয়েছে।",
        duration_label: "৩:৫০",
        tool_used: "Claude Code + Three.js",
        status: "approved",
        views_count: 1890,
      },
      {
        lesson_slug: "ssc-biology-dna",
        author_name: "সাদিয়া আফরিন",
        author_district: "চট্টগ্রাম",
        author_role: "জীববিজ্ঞান শিক্ষার্থী",
        title_bn: "DNA-এর প্যাঁচানো মই: A-T আর G-C এর গোপন বন্ধুত্ব",
        video_url: "https://www.youtube.com/watch?v=alokpath-demo-4",
        script_summary_bn: "ওয়াটসন-ক্রিক মডেলের ৩৪ অ্যাংস্ট্রম প্যাঁচ ও হাইড্রোজেন বন্ধন মনে রাখার সহজ ভিজ্যুয়াল কৌশল।",
        duration_label: "৪:৪৫",
        tool_used: "Claude Code + SVG",
        status: "approved",
        views_count: 1640,
      },
      {
        lesson_slug: "class5-sci-solar-system",
        author_name: "রাশেদুল ইসলাম",
        author_district: "বগুড়া",
        author_role: "প্রাথমিক শিক্ষক",
        title_bn: "বাংলাদেশে সকাল হলে আমেরিকায় রাত কেন?",
        video_url: "https://www.youtube.com/watch?v=alokpath-demo-5",
        script_summary_bn: "পঞ্চম শ্রেণির ছোট বন্ধুদের জন্য টর্চলাইট ও গ্লোব দিয়ে আহ্নিক গতির মজার অ্যানিমেশন।",
        duration_label: "২:৫৫",
        tool_used: "Claude Code + Canvas",
        status: "approved",
        views_count: 2910,
      },
      {
        lesson_slug: "hsc-physics-prism",
        author_name: "আরিফুল হক",
        author_district: "ঢাকা",
        author_role: "বুয়েট শিক্ষার্থী",
        title_bn: "প্রিজমে সাদা আলোর সাত রঙ ও ন্যূনতম বিচ্যুতি কোণ",
        video_url: "https://www.youtube.com/watch?v=alokpath-demo-6",
        script_summary_bn: "HSC বোর্ড পরীক্ষায় বারবার আসা প্রিজমের প্রতিসরাঙ্ক নির্ণয়ের গাণিতিক ও ভিজ্যুয়াল ব্যাখ্যা।",
        duration_label: "৫:১৫",
        tool_used: "Claude Code + Manim",
        status: "approved",
        views_count: 1120,
      },
      {
        lesson_slug: "class8-sci-photosynthesis",
        author_name: "ফারহানা ইয়াসমিন",
        author_district: "রংপুর",
        author_role: "বিজ্ঞান শিক্ষক",
        title_bn: "গাছের পাতায় সূর্যের আলোয় রান্নাঘর — সালোকসংশ্লেষণ",
        video_url: "https://www.youtube.com/watch?v=alokpath-demo-7",
        script_summary_bn: "পত্ররন্ধ্র, ক্লোরোফিল আর অক্সিজেন বুদবুদের পরীক্ষা অ্যানিমেশনে দেখানো হয়েছে।",
        duration_label: "৩:৩০",
        tool_used: "Claude Code + Remotion",
        status: "approved",
        views_count: 1750,
      },
      {
        lesson_slug: "class4-math-fractions",
        author_name: "কামরুল হাসান",
        author_district: "ময়মনসিংহ",
        author_role: "অভিভাবক ও প্রকৌশলী",
        title_bn: "ভাপা পিঠা ভাগ করে ভগ্নাংশ শেখা (৪র্থ শ্রেণি)",
        video_url: "https://www.youtube.com/watch?v=alokpath-demo-8",
        script_summary_bn: "মেয়ের সাথে গল্প করতে করতে বানানো লব, হর ও সমতুল ভগ্নাংশের রঙিন ভিডিও।",
        duration_label: "২:৪০",
        tool_used: "Claude Code + SVG",
        status: "approved",
        views_count: 2140,
      },
      {
        lesson_slug: "class8-math-pythagoras",
        author_name: "শাকিল মাহমুদ",
        author_district: "কুমিল্লা",
        author_role: "গণিত শিক্ষার্থী",
        title_bn: "পিথাগোরাসের উপপাদ্যের জ্যামিতিক প্রমাণ (পানি ঢেলে পরীক্ষা)",
        video_url: "https://www.youtube.com/watch?v=alokpath-pending-1",
        script_summary_bn: "৩-৪-৫ সমকোণী ত্রিভুজের বাহুর ওপর আঁকা বর্গক্ষেত্রের ক্ষেত্রফলের দারুণ ভিজ্যুয়াল প্রমাণ।",
        duration_label: "৩:১২",
        tool_used: "Claude Code + Remotion",
        status: "pending",
        views_count: 0,
      },
      {
        lesson_slug: "class5-sci-water-cycle",
        author_name: "তাসনিম তাবাসসুম",
        author_district: "বরিশাল",
        author_role: "শিক্ষক",
        title_bn: "নদীর পানির আকাশ ভ্রমণ: পানি চক্রের গল্প",
        video_url: "https://www.youtube.com/watch?v=alokpath-pending-2",
        script_summary_bn: "পঞ্চম শ্রেণির শিক্ষার্থীদের জন্য বাষ্পীভবন ও ঘনীভবনের সহজ বাংলা উপশিরোনামসহ অ্যানিমেশন।",
        duration_label: "৩:০৫",
        tool_used: "Claude Code + Lottie",
        status: "pending",
        views_count: 0,
      },
    ];

    for (const cv of communityVideos) {
      await sql.query(
        `INSERT INTO community_videos (lesson_id, author_name, author_district, author_role, title_bn, video_url, script_summary_bn, duration_label, tool_used, status, views_count)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)`,
        [
          lessonIdBySlug[cv.lesson_slug] ?? null,
          cv.author_name,
          cv.author_district,
          cv.author_role,
          cv.title_bn,
          cv.video_url,
          cv.script_summary_bn,
          cv.duration_label,
          cv.tool_used,
          cv.status,
          cv.views_count,
        ]
      );
    }
    console.log("✓ 10 community videos seeded (8 approved + 2 pending moderation)");
  }

  console.log("🎉 Alokpath Neon database fully seeded!");
}

seed().catch((err) => {
  console.error("Seed error:", err);
  process.exit(1);
});
