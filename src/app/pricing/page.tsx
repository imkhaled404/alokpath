import { getCurrentUser, getPlatformSettings } from "@/lib/auth";
import { getPaymentGateways } from "@/lib/gateways";
import { getSubscriptionPlans } from "@/lib/queries";
import PricingClient from "@/components/PricingClient";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "প্ল্যান ও পেমেন্ট গেটওয়ে — আলোকপাঠ",
  description: "বাংলাদেশের শিক্ষার্থীদের জন্য সাশ্রয়ী প্রিপেইড প্ল্যান — bKash, Nagad, SSLCommerz ও Rocket পেমেন্ট।",
};

export default async function PricingPage() {
  const [plans, gateways, user, settings] = await Promise.all([
    getSubscriptionPlans(),
    getPaymentGateways(true),
    getCurrentUser(),
    getPlatformSettings(),
  ]);

  return (
    <section className="section" style={{ paddingTop: 40 }}>
      <div className="container">
        <div className="section-header" style={{ maxWidth: 700 }}>
          <span className="section-eyebrow">স্বচ্ছ প্রিপেইড পাস ও ইনভয়েস</span>
          <h1 className="section-title">সবার নাগালে আধুনিক বাংলা শিক্ষা</h1>
          <p className="section-subtitle">
            বিনামূল্যে ইউজার আইডি খুলুন, আর প্রয়োজন হলে bKash, Nagad, SSLCommerz বা Rocket-এর মাধ্যমে প্রিপেইড পাস নিন। সব গেটওয়ে ও মূল্য অ্যাডমিন প্যানেল থেকে নিয়ন্ত্রণ করা যায়।
          </p>
        </div>

        <PricingClient
          plans={plans}
          gateways={gateways}
          user={user}
          paywallEnabled={settings.paywall_enabled === "true"}
          sandboxEnabled={settings.sandbox_instant_enabled !== "false"}
        />
      </div>
    </section>
  );
}
