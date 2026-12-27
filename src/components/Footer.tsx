import Link from "next/link";
import { BookOpen } from "lucide-react";

export default function Footer() {
  return (
    <footer className="footer">
      <div className="container">
        <div className="footer-grid">
          <div>
            <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 14 }}>
              <span className="brand-mark">
                <BookOpen size={20} />
              </span>
              <div>
                <div style={{ fontFamily: "var(--font-display)", fontSize: 20, fontWeight: 700, color: "#fff" }}>
                  আলোকপাঠ
                </div>
                <div style={{ fontSize: 12, color: "#9eb5ac" }}>
                  অ্যানিমেশনে বাংলায় পাঠ্যবই
                </div>
              </div>
            </div>
            <p style={{ fontSize: 14.5, lineHeight: 1.7, margin: "0 0 14px", color: "#b6c7c0" }}>
              জাতীয় শিক্ষাক্রম ও পাঠ্যপুস্তক বোর্ডের (NCTB) বই অনুসরণ করে প্রথম থেকে দ্বাদশ শ্রেণির প্রতিটি অধ্যায় অ্যানিমেশন, ৩ডি মডেল, খেলা আর কুইজে সহজ বাংলায়। যার বাড়িতে গৃহশিক্ষক নেই, তার জন্যও একজন শিক্ষক।
            </p>
          </div>

          <div>
            <h4>প্রাথমিক স্তর</h4>
            <ul>
              <li><Link href="/books?grade=class-1">প্রথম শ্রেণি</Link></li>
              <li><Link href="/books?grade=class-2">দ্বিতীয় শ্রেণি</Link></li>
              <li><Link href="/books?grade=class-3">তৃতীয় শ্রেণি</Link></li>
              <li><Link href="/books?grade=class-4">চতুর্থ শ্রেণি</Link></li>
              <li><Link href="/books?grade=class-5">পঞ্চম শ্রেণি</Link></li>
            </ul>
          </div>

          <div>
            <h4>মাধ্যমিক ও উচ্চমাধ্যমিক</h4>
            <ul>
              <li><Link href="/books?grade=class-6">ষষ্ঠ শ্রেণি</Link></li>
              <li><Link href="/books?grade=class-7">সপ্তম শ্রেণি</Link></li>
              <li><Link href="/books?grade=class-8">অষ্টম শ্রেণি</Link></li>
              <li><Link href="/books?grade=class-9-10">নবম-দশম শ্রেণি</Link></li>
              <li><Link href="/books?grade=class-11-12">একাদশ-দ্বাদশ শ্রেণি</Link></li>
            </ul>
          </div>

          <div>
            <h4>প্ল্যাটফর্ম ও অ্যাকাউন্ট</h4>
            <ul>
              <li><Link href="/videos">শিক্ষকদের লেকচার সিরিজ</Link></li>
              <li><Link href="/how-to-learn">কীভাবে শিখবে</Link></li>
              <li><Link href="/parents-teachers">অভিভাবক ও শিক্ষকদের জন্য</Link></li>
              <li><Link href="/pricing">প্রিপেইড প্ল্যান (৳৩০ থেকে)</Link></li>
              <li><Link href="/dashboard">ড্যাশবোর্ড / লগইন</Link></li>
              <li><Link href="/admin">অ্যাডমিন ও মডারেশন</Link></li>
            </ul>
          </div>
        </div>

        <div className="disclaimer-box">
          <span>
            <strong>গুরুত্বপূর্ণ ডিসক্লেইমার:</strong> এটি জাতীয় শিক্ষাক্রম ও পাঠ্যপুস্তক বোর্ডের (NCTB) অফিসিয়াল ওয়েবসাইট নয়। পাঠ্যবইয়ের শিরোনাম, পাঠ্যক্রম ও সংশ্লিষ্ট বিষয়বস্তুর স্বত্ব সংশ্লিষ্ট কর্তৃপক্ষের।
          </span>
          <span style={{ opacity: 0.8 }}>স্বত্ব ২০২৬ আলোকপাঠ · Alokpath</span>
        </div>
      </div>
    </footer>
  );
}
