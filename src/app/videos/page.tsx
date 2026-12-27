import { GraduationCap, ShieldCheck } from "lucide-react";
import { getCommunityVideos } from "@/lib/queries";
import { toBn } from "@/lib/bn";
import LectureSeriesGallery from "@/components/LectureSeriesGallery";
import TeacherLectureModal from "@/components/lesson/TeacherLectureModal";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "শিক্ষকদের লেকচার সিরিজ — আলোকপাঠ",
  description: "সারা বাংলাদেশের অভিজ্ঞ শিক্ষকদের নিজস্ব রেকর্ড করা লেকচার সিরিজ — শুধুমাত্র আলোকপাঠের নিবন্ধিত শিক্ষার্থীদের জন্য।",
};

export default async function VideosGalleryPage() {
  // Never expose raw YouTube URLs in public HTML (played only via auth-gated /api/videos/[id]/playback)
  const videos = await getCommunityVideos({ status: "approved", maskUrl: true });

  return (
    <section className="section" style={{ paddingTop: 40 }}>
      <div className="container">
        <div className="section-header" style={{ maxWidth: 760 }}>
          <span className="section-eyebrow">শিক্ষকদের লেকচার লাইব্রেরি</span>
          <h1 className="section-title">অভিজ্ঞ শিক্ষকদের ক্লাস লেকচার সিরিজ ({toBn(videos.length)})</h1>
          <p className="section-subtitle">
            কোনো এআই ভিডিও নয় — দেশের অভিজ্ঞ শিক্ষকদের নিজস্ব রেকর্ড করা অধ্যায়ভিত্তিক লেকচার সিরিজ (পর্ব ১, ২, ৩...)। প্রতিটি ভিডিও সাইটের YouTube চ্যানেলে Unlisted ও লগইন-সুরক্ষিত, যাতে কেবল আলোকপাঠের শিক্ষার্থীরাই দেখতে পারে।
          </p>
        </div>

        <div
          id="submit-lecture"
          className="card"
          style={{
            padding: 24,
            marginBottom: 28,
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
              <GraduationCap size={16} />
              <span>শিক্ষক হিসেবে লেকচার সিরিজ প্রকাশ করুন</span>
            </div>
            <h2 style={{ color: "#fff", fontSize: 22, marginBottom: 6 }}>
              নিজের রেকর্ড করা ভিডিও ডিরেক্ট আপলোড দিন অথবা ইউটিউব লিংক যুক্ত করুন
            </h2>
            <p style={{ margin: 0, color: "#c4d9d1", fontSize: 14.5, display: "flex", alignItems: "center", gap: 6 }}>
              <ShieldCheck size={15} color="#7be0c3" style={{ flexShrink: 0 }} />
              <span>ডিরেক্ট আপলোড করলে তা সাইটের YouTube চ্যানেলে Unlisted হয়ে সেভ হয় এবং অ্যাডমিন অনুমোদনের পর কেবল নিবন্ধিত ইউজাররাই দেখতে পারে।</span>
            </p>
          </div>
          <TeacherLectureModal compact triggerLabel="নতুন লেকচার ভিডিও জমা দিন" />
        </div>

        <LectureSeriesGallery videos={videos} />
      </div>
    </section>
  );
}
