import { getCurrentUser, getPlatformSettings } from "@/lib/auth";
import { getSubscriptionPlans } from "@/lib/queries";
import PricingClient from "@/components/PricingClient";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "প্ল্যান ও বিকাশ পেমেন্ট — আলোকপাঠ",
  description: "বাংলাদেশের শিক্ষার্থীদের জন্য সাশ্রয়ী প্রিপেইড প্ল্যান — মাসে মাত্র ৩০ টাকা থেকে।",
};

export default async function PricingPage() {
  const [plans, user, settings] = await Promise.all([
    getSubscriptionPlans(),
    getCurrentUser(),
    getPlatformSettings(),
  ]);

  return (
    <section className="section" style={{ paddingTop: 40 }}>
      <div className="container">
        <div className="section-header" style={{ maxWidth: 700 }}>
          <span className="section-eyebrow">স্বচ্ছ ও সাশ্রয়ী প্রিপেইড পাস</span>
          <h1 className="section-title">সবার নাগালে আধুনিক বাংলা শিক্ষা</h1>
          <p className="section-subtitle">
            বিনামূল্যে শুরু করো, আর প্রয়োজন হলে বিকাশ, নগদ বা রকেটের মাধ্যমে সাশ্রয়ী প্রিপেইড পাস নাও। অ্যাডমিন প্যানেল থেকে যেকোনো সময় মূল্য ও ফ্রি/পেইড মোড পরিবর্তন করা যায়।
          </p>
        </div>

        <PricingClient
          plans={plans}
          user={user}
          paywallEnabled={settings.paywall_enabled === "true"}
          bkashNumber={settings.bkash_merchant_number || "01700-123456"}
          nagadNumber={settings.nagad_merchant_number || "01800-123456"}
        />
      </div>
    </section>
  );
}
