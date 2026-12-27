"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Check, CreditCard, ExternalLink, ShieldCheck, Sparkles, X } from "lucide-react";
import type { PaymentGateway, SubscriptionPlan, UserSession } from "@/lib/types";
import { formatBdt, formatBnDate, toBn } from "@/lib/bn";

interface Props {
  plans: SubscriptionPlan[];
  gateways: PaymentGateway[];
  user: UserSession | null;
  paywallEnabled: boolean;
  sandboxEnabled: boolean;
}

export default function PricingClient({
  plans,
  gateways,
  user,
  paywallEnabled,
  sandboxEnabled,
}: Props) {
  const router = useRouter();
  const [selectedPlan, setSelectedPlan] = useState<SubscriptionPlan | null>(null);
  const [provider, setProvider] = useState<string>(gateways[0]?.code ?? "bkash");
  const [senderPhone, setSenderPhone] = useState(user?.phone ?? "");
  const [trxId, setTrxId] = useState("");
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState<{ type: "ok" | "err"; text: string; invoiceNo?: string } | null>(null);

  const activeGateway = gateways.find((g) => g.code === provider) ?? gateways[0];

  const submitPayment = async (opts: { demoInstant?: boolean; gatewayCheckout?: boolean }) => {
    if (!selectedPlan || !activeGateway) return;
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
          provider: activeGateway.code,
          senderPhone,
          trxId,
          demoInstant: Boolean(opts.demoInstant),
          gatewayCheckout: Boolean(opts.gatewayCheckout),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setMessage({ type: "err", text: data.error || "পেমেন্ট জমা হয়নি।" });
      } else if (data.redirectUrl) {
        window.location.href = data.redirectUrl;
      } else {
        setMessage({ type: "ok", text: data.message, invoiceNo: data.invoiceNo });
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
              ? "প্রিপেইড সাবস্ক্রিপশন মোড চালু আছে — সব অধ্যায়, ৩ডি মডেল ও সৃজনশীল প্রশ্ন আনলক করুন!"
              : "এখন ফ্রি লঞ্চ পর্ব চলছে — ফ্রি ইউজার আইডি খুলে সব পাঠ বিনামূল্যে পড়তে পারবেন!"}
          </strong>
          <span style={{ fontSize: 14.5, color: "var(--ink-secondary)" }}>
            সক্রিয় পেমেন্ট গেটওয়ে: {gateways.map((g) => g.code.toUpperCase()).join(" · ") || "অ্যাডমিন প্যানেল থেকে চালু করুন"}। প্রতিটি পেমেন্টে স্বয়ংক্রিয় ইনভয়েস ও রসিদ ড্যাশবোর্ডে সংরক্ষিত থাকে।
          </span>
        </div>
        {user && (
          <div className="badge badge-navy" style={{ padding: "8px 14px", fontSize: 13.5 }}>
            আইডি: {user.user_uid} · প্ল্যান: {user.plan === "free" ? "ফ্রি" : user.plan}
            {user.subscription_expires_at ? ` (${formatBnDate(user.subscription_expires_at)})` : ""}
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
                    {plan.price_bdt === 0 ? "/ চিরকাল" : `/ ${toBn(plan.duration_days)} দিন`}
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
                <Link href={user ? "/books" : "/auth?mode=register"} className="btn btn-secondary" style={{ width: "100%", whiteSpace: "nowrap" }}>
                  {isCurrent ? "পড়া শুরু করো" : "ফ্রি ইউজার আইডি খুলুন"}
                </Link>
              ) : (
                <button
                  type="button"
                  className={`btn ${isPopular ? "btn-primary" : "btn-secondary"}`}
                  style={{ width: "100%", whiteSpace: "nowrap" }}
                  disabled={gateways.length === 0}
                  onClick={() => {
                    setSelectedPlan(plan);
                    setMessage(null);
                  }}
                >
                  <CreditCard size={16} />
                  <span>পেমেন্ট করুন</span>
                </button>
              )}
            </div>
          );
        })}
      </div>

      {/* Security & Prepaid Transparency Note */}
      <div className="card card-pad" style={{ marginTop: 32 }}>
        <h3 style={{ fontSize: 20, marginBottom: 10, display: "flex", alignItems: "center", gap: 8 }}>
          <ShieldCheck size={20} color="#0F6E56" />
          <span>নিরাপদ পেমেন্ট ও পূর্ণাঙ্গ বিলের রসিদ</span>
        </h3>
        <p style={{ margin: 0, color: "var(--ink-secondary)", fontSize: 15 }}>
          আলোকপাঠে কোনো গোপন অটো-চার্জ নেই — কেবল প্রিপেইড পাস (১ মাস, ৩ মাস বা ১ বছর)। প্রতিটি পেমেন্টের বিপরীতে ইউনিক ইনভয়েস নম্বর (`INV-2026-XXXX`) তৈরি হয় যা শিক্ষার্থী বা অভিভাবকের ড্যাশবোর্ড থেকে যেকোনো সময় দেখা ও প্রিন্ট করা যায়।
        </p>
      </div>

      {/* Checkout Modal */}
      {selectedPlan && (
        <div className="modal-backdrop" onClick={() => setSelectedPlan(null)} role="dialog" aria-modal="true">
          <div className="modal-box" onClick={(e) => e.stopPropagation()}>
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 16 }}>
              <div>
                <h3 style={{ fontSize: 21 }}>{selectedPlan.name_bn} — প্রিপেইড বিল চেকআউট</h3>
                <p style={{ margin: "2px 0 0", fontSize: 14, color: "var(--ink-muted)" }}>
                  মোট বিল: <strong style={{ color: "var(--brand-emerald)" }}>{formatBdt(selectedPlan.price_bdt)}</strong> · মেয়াদ {toBn(selectedPlan.duration_days)} দিন
                </p>
              </div>
              <button type="button" className="icon-btn" onClick={() => setSelectedPlan(null)} aria-label="বন্ধ করুন">
                <X size={16} />
              </button>
            </div>

            {!user ? (
              <div style={{ textAlign: "center", padding: "20px 0" }}>
                <p style={{ marginBottom: 16 }}>
                  বিল ও ইনভয়েস সংরক্ষণের জন্য আগে শিক্ষার্থী বা অভিভাবকের ইউজার আইডি তৈরি / লগইন করুন।
                </p>
                <Link href="/auth?mode=register&next=/pricing" className="btn btn-primary">
                  ইউজার আইডি তৈরি / লগইন করুন
                </Link>
              </div>
            ) : !activeGateway ? (
              <p style={{ color: "#9e271b" }}>বর্তমানে কোনো পেমেন্ট গেটওয়ে সক্রিয় নেই।</p>
            ) : (
              <>
                <div className="form-group">
                  <label className="form-label">পেমেন্ট গেটওয়ে বাছাই করুন</label>
                  <div className="grid-2-responsive" style={{ gap: 8 }}>
                    {gateways.map((gw) => (
                      <button
                        key={gw.code}
                        type="button"
                        onClick={() => setProvider(gw.code)}
                        className="quiz-option"
                        style={{
                          justifyContent: "space-between",
                          borderColor: activeGateway.code === gw.code ? "var(--brand-emerald)" : undefined,
                          background: activeGateway.code === gw.code ? "var(--brand-emerald-soft)" : undefined,
                          fontWeight: activeGateway.code === gw.code ? 700 : 500,
                        }}
                      >
                        <span>{gw.display_name_bn.split(" ")[0]}</span>
                        <span className="badge badge-navy" style={{ fontSize: 11 }}>
                          {gw.mode === "live" ? "Live" : "Sandbox"}
                        </span>
                      </button>
                    ))}
                  </div>
                </div>

                <div style={{ padding: 14, borderRadius: 12, background: "var(--bg-warm)", marginBottom: 16, fontSize: 14 }}>
                  <div style={{ fontWeight: 700, marginBottom: 4 }}>{activeGateway.display_name_bn}</div>
                  {activeGateway.merchant_number && (
                    <div style={{ marginBottom: 4 }}>
                      <strong>মার্চেন্ট নম্বর:</strong>{" "}
                      <span style={{ fontFamily: "monospace", fontSize: 15, fontWeight: 700 }}>
                        {activeGateway.merchant_number}
                      </span>
                    </div>
                  )}
                  <div style={{ color: "var(--ink-secondary)" }}>{activeGateway.instructions_bn}</div>
                </div>

                {activeGateway.code === "sslcommerz" ? (
                  <div style={{ marginBottom: 14 }}>
                    <button
                      type="button"
                      className="btn btn-primary"
                      disabled={loading}
                      onClick={() => submitPayment({ gatewayCheckout: true })}
                      style={{ width: "100%", marginBottom: 10 }}
                    >
                      <ExternalLink size={16} />
                      <span>
                        {loading ? "গেটওয়েতে সংযোগ হচ্ছে..." : "SSLCommerz নিরাপদ পেমেন্ট পেজে যান"}
                      </span>
                    </button>
                  </div>
                ) : (
                  <>
                    <div className="grid-2-responsive">
                      <div className="form-group">
                        <label className="form-label">যে নম্বর থেকে পাঠিয়েছেন</label>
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

                    <button
                      type="button"
                      className="btn btn-primary"
                      disabled={loading}
                      onClick={() => submitPayment({})}
                      style={{ width: "100%", marginBottom: 10 }}
                    >
                      {loading ? "প্রক্রিয়াধীন..." : "TrxID জমা দিয়ে বিল সাবমিট করুন"}
                    </button>
                  </>
                )}

                {sandboxEnabled && (
                  <button
                    type="button"
                    className="btn btn-amber"
                    disabled={loading}
                    onClick={() => submitPayment({ demoInstant: true })}
                    style={{ width: "100%" }}
                  >
                    <Sparkles size={16} />
                    <span>ডেমো স্যান্ডবক্স পেমেন্ট (তাৎক্ষণিক ইনভয়েস টেস্ট)</span>
                  </button>
                )}

                {message && (
                  <div
                    style={{
                      padding: "12px 14px",
                      borderRadius: 10,
                      marginTop: 14,
                      background: message.type === "ok" ? "#e6f4ef" : "#fdeceb",
                      color: message.type === "ok" ? "#0a5240" : "#9e271b",
                      fontSize: 14,
                      fontWeight: 600,
                    }}
                  >
                    <div>{message.text}</div>
                    {message.invoiceNo && (
                      <Link
                        href="/dashboard"
                        style={{ display: "inline-block", marginTop: 8, textDecoration: "underline", color: "#0F6E56" }}
                      >
                        ড্যাশবোর্ডে বিলের রসিদ দেখুন →
                      </Link>
                    )}
                  </div>
                )}
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
