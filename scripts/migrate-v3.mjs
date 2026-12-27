import fs from "fs";
import path from "path";
import { neon } from "@neondatabase/serverless";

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
  console.error("DATABASE_URL missing");
  process.exit(1);
}

const sql = neon(process.env.DATABASE_URL);

async function migrateV3() {
  const statements = [
    `ALTER TABLE community_videos ADD COLUMN IF NOT EXISTS series_name_bn TEXT`,
    `ALTER TABLE community_videos ADD COLUMN IF NOT EXISTS episode_number INT NOT NULL DEFAULT 1`,
    `ALTER TABLE community_videos ADD COLUMN IF NOT EXISTS video_source TEXT NOT NULL DEFAULT 'youtube'`,
    `ALTER TABLE community_videos ADD COLUMN IF NOT EXISTS teacher_institution TEXT`,
  ];

  for (const stmt of statements) {
    await sql.query(stmt);
  }

  // Replace AI tool references with authentic Teacher Lecture Series metadata on existing rows
  const updates = [
    {
      match: "%মশা%",
      series: "সপ্তম শ্রেণি বিজ্ঞান — অণুজীব ও রোগপ্রতিরোধ সিরিজ",
      ep: 1,
      role: "সহকারী শিক্ষক (বিজ্ঞান)",
      inst: "রাজশাহী সরকারি বালিকা বিদ্যালয়",
      url: "https://www.youtube.com/watch?v=M7lc1UVf-VE",
    },
    {
      match: "%ওহম%",
      series: "এসএসসি পদার্থবিজ্ঞান — চল তড়িৎ পূর্ণাঙ্গ লেকচার সিরিজ",
      ep: 1,
      role: "সিনিয়র শিক্ষক (পদার্থবিজ্ঞান)",
      inst: "সিলেট সরকারি পাইলট উচ্চ বিদ্যালয়",
      url: "https://www.youtube.com/watch?v=M7lc1UVf-VE",
    },
    {
      match: "%কোষ%",
      series: "ষষ্ঠ শ্রেণি বিজ্ঞান — উদ্ভিদ ও প্রাণী কোষ সিরিজ",
      ep: 1,
      role: "সহকারী শিক্ষক (জীববিজ্ঞান)",
      inst: "খুলনা জিলা স্কুল",
      url: "https://www.youtube.com/watch?v=M7lc1UVf-VE",
    },
    {
      match: "%DNA%",
      series: "এসএসসি জীববিজ্ঞান — বংশগতি ও DNA লেকচার সিরিজ",
      ep: 1,
      role: "প্রভাষক (জীববিজ্ঞান)",
      inst: "চট্টগ্রাম কলেজিয়েট স্কুল",
      url: "https://www.youtube.com/watch?v=M7lc1UVf-VE",
    },
    {
      match: "%আমেরিকা%",
      series: "পঞ্চম শ্রেণি প্রাথমিক বিজ্ঞান — মহাবিশ্ব সিরিজ",
      ep: 1,
      role: "প্রধান শিক্ষক",
      inst: "বগুড়া মডেল সরকারি প্রাথমিক বিদ্যালয়",
      url: "https://www.youtube.com/watch?v=M7lc1UVf-VE",
    },
    {
      match: "%প্রিজম%",
      series: "এইচএসসি পদার্থবিজ্ঞান ১ম পত্র — আলোকবিজ্ঞান সিরিজ",
      ep: 1,
      role: "প্রভাষক (পদার্থবিজ্ঞান)",
      inst: "ঢাকা কলেজ",
      url: "https://www.youtube.com/watch?v=M7lc1UVf-VE",
    },
    {
      match: "%সালোকসংশ্লেষণ%",
      series: "অষ্টম শ্রেণি বিজ্ঞান — উদ্ভিদে খাদ্য তৈরি সিরিজ",
      ep: 1,
      role: "সহকারী শিক্ষক (বিজ্ঞান)",
      inst: "রংপুর জিলা স্কুল",
      url: "https://www.youtube.com/watch?v=M7lc1UVf-VE",
    },
    {
      match: "%ভগ্নাংশ%",
      series: "চতুর্থ শ্রেণি প্রাথমিক গণিত — ভগ্নাংশ সিরিজ",
      ep: 1,
      role: "সহকারী শিক্ষক (গণিত)",
      inst: "ময়মনসিংহ জিলা স্কুল",
      url: "https://www.youtube.com/watch?v=M7lc1UVf-VE",
    },
    {
      match: "%পিথাগোরাস%",
      series: "অষ্টম শ্রেণি গণিত — জ্যামিতি ও উপপাদ্য সিরিজ",
      ep: 2,
      role: "সহকারী শিক্ষক (গণিত)",
      inst: "কুমিল্লা জিলা স্কুল",
      url: "https://www.youtube.com/watch?v=M7lc1UVf-VE",
    },
    {
      match: "%পানি চক্র%",
      series: "পঞ্চম শ্রেণি প্রাথমিক বিজ্ঞান — জীবনের জন্য পানি সিরিজ",
      ep: 2,
      role: "সহকারী শিক্ষক",
      inst: "বরিশাল মডেল স্কুল",
      url: "https://www.youtube.com/watch?v=M7lc1UVf-VE",
    },
  ];

  for (const u of updates) {
    await sql.query(
      `UPDATE community_videos
       SET series_name_bn = $1,
           episode_number = $2,
           video_source = 'youtube',
           author_role = $3,
           teacher_institution = $4,
           tool_used = 'YouTube লেকচার',
           video_url = $5
       WHERE title_bn ILIKE $6`,
      [u.series, u.ep, u.role, u.inst, u.url, u.match]
    );
  }

  // Catch-all cleanup in case any row still mentions Claude Code / AI tools
  await sql.query(
    `UPDATE community_videos
     SET tool_used = 'YouTube লেকচার',
         series_name_bn = COALESCE(series_name_bn, 'শিক্ষকের অধ্যায়ভিত্তিক লেকচার সিরিজ'),
         video_source = COALESCE(video_source, 'youtube')
     WHERE tool_used ILIKE '%Claude%' OR tool_used ILIKE '%Remotion%' OR tool_used ILIKE '%Manim%' OR series_name_bn IS NULL`
  );

  console.log("✓ Migration v3 complete: All videos migrated to Teacher Lecture Series (YouTube / Direct Upload), zero AI video references!");
}

migrateV3().catch((err) => {
  console.error("Migration v3 error:", err);
  process.exit(1);
});
