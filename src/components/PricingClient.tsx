"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Check, CreditCard, ShieldCheck, Sparkles, X } from "lucide-react";
import type { SubscriptionPlan, UserSession } from "@/lib/types";
import { formatBdt, formatBnDate, toBn } from "@/lib/bn";

interface Props {
  plans: SubscriptionPlan[];
  user: UserSession | null;
  paywallEnabled: boolean;
  bkashNumber: string;
  nagadNumber: string;
}

export default function PricingClient({
  plans,
  user,
  paywallEnabled,
  bkashNumber,
  nagadNumber,
}: Props) {
  const router = useRouter();
  const [selectedPlan, setSelectedPlan] = useState<SubscriptionPlan | null>(null);
  const [provider, setProvider] = useState<"bkash" | "nagad" | "rocket">("bkash");
  const [senderPhone, setSenderPhone] = useState(user?.phone ?? "");
  const [trxId, setTrxId] = useState("");
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState<{ type: "ok" | "err"; text: string } | null>(null);

  const submitPayment = async (demoInstant: boolean) => {
    if (!selectedPlan) return;
    if (!user) {
      router.push("/auth?next=/pricing");
      return;
    }
    setLoading(true);
    setMessage(null);
    try {
      const res = await fetch("/api/payments", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          planCode: selectedPlan.code,
          provider,
          senderPhone,
          trxId,
          demoInstant,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setMessage({ type: "err", text: data.error || "পেমেন্ট জমা হয়নি।" });
      } else {
        setMessage({ type: "ok", text: data.message });
        setTrxId("");
        router.refresh();
      }
    } catch {
      setMessage({ type: "err", text: "নেটওয়ার্ক সমস্যা হয়েছে।" });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div>
      {/* Status Banner */}
      <div
        className="card card-pad"
        style={{
          marginBottom: 28,
          background: paywallEnabled ? "var(--brand-ochre-soft)" : "var(--brand-emerald-soft)",
          borderColor: paywallEnabled ? "#f0d3ae" : "#bfe0d4",
          display: "flex",
          flexWrap: "wrap",
          alignItems: "center",
          justifyContent: "space-between",
          gap: 14,
        }}
      >
        <div>
          <strong style={{ fontSize: 17, display: "block", marginBottom: 4 }}>
            {paywallEnabled
              ? "প্রিপেইড সাবস্ক্রিপশন মোড চালু আছে — প্রতিটি বইয়ের ফ্রি পাঠের পাশাপাশি সব অধ্যায় আনলক করুন!"
              : "এখন ফ্রি লঞ্চ পর্ব চলছে — প্রথম থেকে দ্বাদশ শ্রেণির সব পাঠ সবার জন্য সম্পূর্ণ বিনামূল্যে!"}
          </strong>
          <span style={{ fontSize: 14.5, color: "var(--ink-secondary)" }}>
            ভবিষ্যতে স্বয়ংক্রিয় চার্জ বা কার্ডের ঝামেলা ছাড়াই প্রিপেইড বিকাশ/নগদ/রকেটে মাসে মাত্র ৩০–৫০ টাকায় সব সুবিধা চালু রাখা যাবে।
          </span>
        </div>
        {user && (
          <div className="badge badge-navy" style={{ padding: "8px 14px", fontSize: 13.5 }}>
            তোমার বর্তমান প্ল্যান: {user.plan === "free" ? "ফ্রি" : user.plan}{" "}
            {user.subscription_expires_at ? `(মেয়াদ: ${formatBnDate(user.subscription_expires_at)})` : ""}
          </div>
        )}
      </div>

      {/* Pricing Cards */}
      <div className="pricing-grid">
        {plans.map((plan) => {
          const isPopular = plan.code === "monthly";
          const isCurrent = user?.plan === plan.code;
          return (
            <div key={plan.code} className={`card plan-card ${isPopular ? "popular" : ""}`}>
              <div>
                <div style={{ minHeight: 28, marginBottom: 8 }}>
                  {plan.badge_bn && (
                    <span className={`badge ${isPopular ? "badge-green" : "badge-amber"}`}>
                      {plan.badge_bn}
                    </span>
                  )}
                </div>
                <h2 style={{ fontSize: 20, marginBottom: 12 }}>{plan.name_bn}</h2>

                <div style={{ marginBottom: 18 }}>
                  <span style={{ fontFamily: "var(--font-display)", fontSize: 38, fontWeight: 700, color: "var(--ink-primary)" }}>
                    {formatBdt(plan.price_bdt)}
                  </span>
                  <span style={{ fontSize: 14, color: "var(--ink-muted)", marginLeft: 6 }}>
                    {plan.price_bdt === 0
                      ? "/ চিরকাল"
                      : `/ ${toBn(plan.duration_days)} দিন`}
                  </span>
                </div>

                <ul style={{ listStyle: "none", padding: 0, margin: "0 0 22px", display: "flex", flexDirection: "column", gap: 10 }}>
                  {plan.features_bn.map((f) => (
                    <li key={f} style={{ display: "flex", alignItems: "flex-start", gap: 8, fontSize: 14.5, color: "var(--ink-secondary)" }}>
                      <Check size={16} color="#0F6E56" style={{ flexShrink: 0, marginTop: 4 }} />
                      <span>{f}</span>
                    </li>
                  ))}
                </ul>
              </div>

              {plan.price_bdt === 0 ? (
                <Link href="/books" className="btn btn-secondary" style={{ width: "100%", whiteSpace: "nowrap" }}>
                  {isCurrent ? "পড়া শুরু করো" : "ফ্রি পড়া শুরু করো"}
                </Link>
              ) : (
                <button
                  type="button"
                  className={`btn ${isPopular ? "btn-primary" : "btn-secondary"}`}
                  style={{ width: "100%", whiteSpace: "nowrap" }}
                  onClick={() => {
                    setSelectedPlan(plan);
                    setMessage(null);
                  }}
                >
                  <CreditCard size={16} />
                  <span>বিকাশ / নগদে নাও</span>
                </button>
              )}
            </div>
          );
        })}
      </div>

      {/* Bangladesh Prepaid Payment Transparency Note */}
      <div className="card card-pad" style={{ marginTop: 32 }}>
        <h3 style={{ fontSize: 20, marginBottom: 10, display: "flex", alignItems: "center", gap: 8 }}>
          <ShieldCheck size={20} color="#0F6E56" />
          <span>কেন অটো-রিকারিং নয়, বরং প্রিপেইড পাস?</span>
        </h3>
        <p style={{ margin: 0, color: "var(--ink-secondary)", fontSize: 15 }}>
          বাংলাদেশের বাস্তবতায় বেশিরভাগ শিক্ষার্থী ও অভিভাবকের ক্রেডিট কার্ড নেই এবং স্বয়ংক্রিয় টাকা কাটা নিয়ে দ্বিধা থাকে। তাই আলোকপাঠে কোনো গোপন অটো-চার্জ নেই — তুমি যতদিনের পাস নেবে (১ মাস, ৩ মাস বা ১ বছর), শুধু ততদিনের জন্যই এককালীন বিকাশ/নগদ/রকেটে পেমেন্ট করবে। মেয়াদ শেষ হওয়ার আগে আমরা রিমাইন্ডার পাঠাবো।
        </p>
      </div>

      {/* Checkout Modal */}
      {selectedPlan && (
        <div className="modal-backdrop" onClick={() => setSelectedPlan(null)} role="dialog" aria-modal="true">
          <div className="modal-box" onClick={(e) => e.stopPropagation()}>
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 16 }}>
              <div>
                <h3 style={{ fontSize: 21 }}>{selectedPlan.name_bn} — প্রিপেইড চেকআউট</h3>
                <p style={{ margin: "2px 0 0", fontSize: 14, color: "var(--ink-muted)" }}>
                  মোট পরিশোধযোগ্য: <strong style={{ color: "var(--brand-emerald)" }}>{formatBdt(selectedPlan.price_bdt)}</strong> ({toBn(selectedPlan.duration_days)} দিন)
                </p>
              </div>
              <button type="button" className="icon-btn" onClick={() => setSelectedPlan(null)}>
                <X size={16} />
              </button>
            </div>

            {!user ? (
              <div style={{ textAlign: "center", padding: "20px 0" }}>
                <p style={{ marginBottom: 16 }}>প্রিপেইড পাস সক্রিয় করতে আগে তোমার মোবাইল নম্বর দিয়ে ফ্রি অ্যাকাউন্টে লগইন করো।</p>
                <Link href="/auth?next=/pricing" className="btn btn-primary">
                  লগইন / অ্যাকাউন্ট তৈরি করো
                </Link>
              </div>
            ) : (
              <>
                <div className="form-group">
                  <label className="form-label">পেমেন্ট মাধ্যম বাছাই করো</label>
                  <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 10 }}>
                    {[
                      { id: "bkash", label: "bKash (বিকাশ)", color: "#D12053" },
                      { id: "nagad", label: "Nagad (নগদ)", color: "#ED1C24" },
                      { id: "rocket", label: "Rocket (রকেট)", color: "#8B2C8E" },
                    ].map((p) => (
                      <button
                        key={p.id}
                        type="button"
                        onClick={() => setProvider(p.id as typeof provider)}
                        className="quiz-option"
                        style={{
                          justifyContent: "center",
                          borderColor: provider === p.id ? p.color : undefined,
                          background: provider === p.id ? `${p.color}12` : undefined,
                          fontWeight: provider === p.id ? 700 : 500,
                        }}
                      >
                        {p.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div style={{ padding: 14, borderRadius: 12, background: "var(--bg-warm)", marginBottom: 16, fontSize: 14 }}>
                  <div>
                    <strong>মার্চেন্ট / পেমেন্ট নম্বর ({provider.toUpperCase()}):</strong>{" "}
                    <span style={{ fontFamily: "monospace", fontSize: 15, fontWeight: 700 }}>
                      {provider === "nagad" ? nagadNumber : bkashNumber}
                    </span>
                  </div>
                  <div style={{ color: "var(--ink-secondary)", marginTop: 4 }}>
                    {formatBdt(selectedPlan.price_bdt)} সেন্ড মানি / পেমেন্ট করে নিচে তোমার নম্বর ও TrxID দাও — অথবা নিচের ডেমো বাটনে ক্লিক করে সাথে সাথে টেস্ট করো!
                  </div>
                </div>

                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
                  <div className="form-group">
                    <label className="form-label">যে নম্বর থেকে পাঠিয়েছ</label>
                    <input
                      className="form-input"
                      placeholder="017XXXXXXXX"
                      value={senderPhone}
                      onChange={(e) => setSenderPhone(e.target.value)}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Transaction ID (TrxID)</label>
                    <input
                      className="form-input"
                      placeholder="যেমন: BKA8X92KL"
                      value={trxId}
                      onChange={(e) => setTrxId(e.target.value)}
                    />
                  </div>
                </div>

                {message && (
                  <div
                    style={{
                      padding: "12px 14px",
                      borderRadius: 10,
                      marginBottom: 14,
                      background: message.type === "ok" ? "#e6f4ef" : "#fdeceb",
                      color: message.type === "ok" ? "#0a5240" : "#9e271b",
                      fontSize: 14,
                      fontWeight: 600,
                    }}
                  >
                    {message.text}
                  </div>
                )}

                <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
                  <button
                    type="button"
                    className="btn btn-primary"
                    disabled={loading}
                    onClick={() => submitPayment(false)}
                    style={{ width: "100%" }}
                  >
                    {loading ? "প্রক্রিয়াধীন..." : "TrxID জমা দিয়ে ভেরিফিকেশনে পাঠাও"}
                  </button>

                  <button
                    type="button"
                    className="btn btn-amber"
                    disabled={loading}
                    onClick={() => submitPayment(true)}
                    style={{ width: "100%" }}
                  >
                    <Sparkles size={16} />
                    <span>ডেমো {provider.toUpperCase()} পেমেন্ট (তাৎক্ষণিক সক্রিয়করণ টেস্ট)</span>
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
