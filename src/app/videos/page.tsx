import Link from "next/link";
import { ArrowRight, Eye, MapPin, Terminal, Video } from "lucide-react";
import { getCommunityVideos } from "@/lib/queries";
import { toBn } from "@/lib/bn";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "বানানো ভিডিও গ্যালারি — আলোকপাঠ",
  description: "সারা বাংলাদেশের শিক্ষার্থী ও শিক্ষকদের তৈরি বাংলা শিক্ষামূলক অ্যানিমেশন ভিডিও।",
};

export default async function VideosGalleryPage() {
  const videos = await getCommunityVideos({ status: "approved" });

  return (
    <section className="section" style={{ paddingTop: 40 }}>
      <div className="container">
        <div className="section-header" style={{ maxWidth: 740 }}>
          <span className="section-eyebrow">কমিউনিটি ভিডিও লাইব্রেরি</span>
          <h1 className="section-title">শিক্ষার্থী ও শিক্ষকদের বানানো ভিডিও ({toBn(videos.length)})</h1>
          <p className="section-subtitle">
            প্রতিটি ভিডিও দেশের বিভিন্ন জেলার শিক্ষার্থী, শিক্ষক ও স্বেচ্ছাসেবীদের তৈরি এবং শিক্ষক রিভিউয়ের পর প্রকাশিত। তুমিও যেকোনো পাঠের নিচে “ভিডিও জেনারেট করুন” চাপে অবদান রাখতে পারো!
          </p>
        </div>

        <div
          className="card"
          style={{
            padding: 24,
            marginBottom: 32,
            background: "linear-gradient(135deg, #182b25 0%, #233f36 100%)",
            color: "#fff",
            display: "flex",
            flexWrap: "wrap",
            alignItems: "center",
            justifyContent: "space-between",
            gap: 18,
          }}
        >
          <div style={{ maxWidth: 640 }}>
            <div style={{ display: "inline-flex", alignItems: "center", gap: 6, color: "#f6c97a", fontSize: 13.5, fontWeight: 700, marginBottom: 6 }}>
              <Terminal size={15} />
              <span>কিভাবে ভিডিও বানাবো?</span>
            </div>
            <h2 style={{ color: "#fff", fontSize: 22, marginBottom: 6 }}>
              Claude Code বা AI টুল দিয়ে নিজের কম্পিউটারেই বানাও বাংলা শিক্ষামূলক ভিডিও
            </h2>
            <p style={{ margin: 0, color: "#c4d9d1", fontSize: 14.5 }}>
              ১) যেকোনো পাঠ খোলো → ২) নিচে “ভিডিও জেনারেট করুন” বাটনে চাপ দাও → ৩) প্রস্তুত প্রম্পট কপি করে ভিডিও বানিয়ে জমা দাও।
            </p>
          </div>
          <Link href="/lessons/class7-sci-mosquito#community-video" className="btn btn-amber">
            <span>প্রথম ভিডিও জমা দাও</span>
            <ArrowRight size={16} />
          </Link>
        </div>

        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(320px, 1fr))", gap: 20 }}>
          {videos.map((v) => (
            <article key={v.id} className="card card-hover" style={{ padding: 22, display: "flex", flexDirection: "column", justifyContent: "space-between", gap: 14 }}>
              <div>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8, marginBottom: 12 }}>
                  <span className="badge badge-green">
                    <Video size={12} /> {v.duration_label}
                  </span>
                  <span style={{ fontSize: 12.5, color: "var(--ink-muted)" }}>{v.tool_used}</span>
                </div>

                {v.grade_name_bn && (
                  <div style={{ fontSize: 12.5, fontWeight: 600, color: "var(--brand-amber)", marginBottom: 4 }}>
                    {v.grade_name_bn} · {v.book_title_bn}
                  </div>
                )}

                <h3 style={{ fontSize: 19, marginBottom: 8 }}>{v.title_bn}</h3>
                <p style={{ margin: 0, fontSize: 14.5, color: "var(--ink-secondary)", lineHeight: 1.6 }}>
                  {v.script_summary_bn}
                </p>
              </div>

              <div style={{ paddingTop: 12, borderTop: "1px solid var(--border-soft)", display: "flex", alignItems: "center", justifyContent: "space-between", gap: 10, fontSize: 13 }}>
                <div>
                  <div style={{ fontWeight: 700, color: "var(--ink-primary)" }}>{v.author_name}</div>
                  <div style={{ color: "var(--ink-muted)", display: "flex", alignItems: "center", gap: 4 }}>
                    <MapPin size={12} />
                    <span>{v.author_district} · {v.author_role}</span>
                  </div>
                </div>
                <span style={{ display: "inline-flex", alignItems: "center", gap: 4, color: "var(--ink-muted)", fontWeight: 600 }}>
                  <Eye size={13} />
                  {toBn(v.views_count)}
                </span>
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
