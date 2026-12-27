import type { Metadata } from "next";
import { Hind_Siliguri, Noto_Sans_Bengali } from "next/font/google";
import "./globals.css";
import { getCurrentUser, getPlatformSettings } from "@/lib/auth";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";

const hindSiliguri = Hind_Siliguri({
  subsets: ["bengali", "latin"],
  weight: ["500", "600", "700"],
  variable: "--font-hind",
  display: "swap",
});

const notoSansBengali = Noto_Sans_Bengali({
  subsets: ["bengali", "latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-noto-bn",
  display: "swap",
});

export const metadata: Metadata = {
  title: "আলোকপাঠ — অ্যানিমেশনে বাংলায় পাঠ্যবই (প্রথম থেকে দ্বাদশ শ্রেণি)",
  description:
    "প্রথম থেকে দ্বাদশ শ্রেণির NCTB পাঠ্যবইয়ের প্রতিটি অধ্যায় অ্যানিমেশন, ৩ডি মডেল, চার্ট, খেলা ও সৃজনশীল কুইজে সহজ বাংলায় শেখার প্ল্যাটফর্ম।",
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const [user, settings] = await Promise.all([
    getCurrentUser(),
    getPlatformSettings(),
  ]);

  const paywallEnabled = settings.paywall_enabled === "true";
  const announcement =
    settings.announcement_bn ||
    "প্রথম থেকে দ্বাদশ শ্রেণির পাঠ্যবই · সম্পূর্ণ বাংলায় · এখন বিনামূল্যে!";

  return (
    <html
      lang="bn"
      className={`${hindSiliguri.variable} ${notoSansBengali.variable}`}
    >
      <body>
        <div className="top-ribbon">
          <div className="container top-ribbon-inner">
            <span>{announcement}</span>
            {paywallEnabled ? (
              <a href="/pricing">প্রিপেইড পাস দেখুন (৳৩০/মাস থেকে)</a>
            ) : (
              <a href="/books">বইয়ের তাকে যাও →</a>
            )}
          </div>
        </div>
        <Navbar user={user} />
        <main>{children}</main>
        <Footer />
      </body>
    </html>
  );
}
