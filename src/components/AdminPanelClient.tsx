"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Check, CreditCard, Settings, Video, X } from "lucide-react";
import type { CommunityVideo, PaymentRecord, SubscriptionPlan } from "@/lib/types";
import { formatBdt, formatBnDate, toBn } from "@/lib/bn";

interface Props {
  videos: CommunityVideo[];
  payments: PaymentRecord[];
  plans: SubscriptionPlan[];
  settings: Record<string, string>;
}

export default function AdminPanelClient({ videos, payments, plans, settings }: Props) {
  const router = useRouter();
  const [tab, setTab] = useState<"videos" | "monetization" | "payments">("videos");
  const [busyId, setBusyId] = useState<string | null>(null);
  const [paywallEnabled, setPaywallEnabled] = useState(settings.paywall_enabled === "true");
  const [bkashNum, setBkashNum] = useState(settings.bkash_merchant_number ?? "01700-123456");
  const [announcement, setAnnouncement] = useState(settings.announcement_bn ?? "");
  const [planPrices, setPlanPrices] = useState<Record<string, number>>(
    Object.fromEntries(plans.map((p) => [p.code, p.price_bdt]))
  );
  const [toast, setToast] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 3200);
  };

  const callAdmin = async (payload: Record<string, unknown>, key: string, successMsg: string) => {
    setBusyId(key);
    try {
      const res = await fetch("/api/admin/moderate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      if (res.ok) {
        showToast(successMsg);
        router.refresh();
      } else {
        const d = await res.json();
        showToast(d.error || "ত্রুটি ঘটেছে।");
      }
    } finally {
      setBusyId(null);
    }
  };

  const pendingVideosCount = videos.filter((v) => v.status === "pending").length;
  const pendingPaymentsCount = payments.filter((p) => p.status === "pending").length;

  return (
    <div>
      {toast && (
        <div
          style={{
            padding: "12px 18px",
            borderRadius: 12,
            background: "#0f6e56",
            color: "#fff",
            fontWeight: 600,
            marginBottom: 18,
          }}
        >
          {toast}
        </div>
      )}

      <div className="studio-tabs" style={{ marginBottom: 24 }}>
        <button
          type="button"
          className={`studio-tab ${tab === "videos" ? "active" : ""}`}
          onClick={() => setTab("videos")}
        >
          <Video size={16} />
          <span>কমিউনিটি ভিডিও মডারেশন ({toBn(pendingVideosCount)} অপেক্ষমাণ)</span>
        </button>
        <button
          type="button"
          className={`studio-tab ${tab === "monetization" ? "active" : ""}`}
          onClick={() => setTab("monetization")}
        >
          <Settings size={16} />
          <span>ফ্রি/পেইড মোড ও মূল্য (৳৩০–৳৫০)</span>
        </button>
        <button
          type="button"
          className={`studio-tab ${tab === "payments" ? "active" : ""}`}
          onClick={() => setTab("payments")}
        >
          <CreditCard size={16} />
          <span>বিকাশ/নগদ পেমেন্ট ({toBn(pendingPaymentsCount)} পেন্ডিং)</span>
        </button>
      </div>

      {/* Tab 1: Community Video Moderation */}
      {tab === "videos" && (
        <div className="card card-pad">
          <h2 style={{ fontSize: 21, marginBottom: 16 }}>জমাকৃত কমিউনিটি ভিডিও অনুমোদন</h2>
          <div style={{ overflowX: "auto" }}>
            <table className="data-table">
              <thead>
                <tr>
                  <th>শিরোনাম ও পাঠ</th>
                  <th>নির্মাতা ও টুল</th>
                  <th>অবস্থা</th>
                  <th>অ্যাকশন</th>
                </tr>
              </thead>
              <tbody>
                {videos.map((v) => (
                  <tr key={v.id}>
                    <td>
                      <strong>{v.title_bn}</strong>
                      <div style={{ fontSize: 13, color: "var(--ink-muted)" }}>
                        {v.grade_name_bn ? `${v.grade_name_bn} · ${v.book_title_bn}` : "সাধারণ পাঠ"}
                      </div>
                      <div style={{ fontSize: 13, color: "var(--ink-secondary)", marginTop: 4 }}>
                        {v.script_summary_bn}
                      </div>
                    </td>
                    <td>
                      <div>{v.author_name}</div>
                      <div style={{ fontSize: 12.5, color: "var(--ink-muted)" }}>
                        {v.author_district} · {v.tool_used}
                      </div>
                    </td>
                    <td>
                      <span
                        className={`badge ${
                          v.status === "approved"
                            ? "badge-green"
                            : v.status === "pending"
                            ? "badge-amber"
                            : "badge-red"
                        }`}
                      >
                        {v.status === "approved" ? "অনুমোদিত" : v.status === "pending" ? "অপেক্ষমাণ" : "বাতিল"}
                      </span>
                    </td>
                    <td>
                      <div style={{ display: "flex", gap: 6 }}>
                        {v.status !== "approved" && (
                          <button
                            type="button"
                            className="btn btn-primary btn-sm"
                            disabled={busyId === `vid-ok-${v.id}`}
                            onClick={() =>
                              callAdmin(
                                { action: "moderate_video", videoId: v.id, status: "approved" },
                                `vid-ok-${v.id}`,
                                "ভিডিওটি অনুমোদিত হয়েছে এবং সবার জন্য প্রকাশিত হয়েছে!"
                              )
                            }
                          >
                            <Check size={14} /> অনুমোদন
                          </button>
                        )}
                        {v.status !== "rejected" && (
                          <button
                            type="button"
                            className="btn btn-secondary btn-sm"
                            disabled={busyId === `vid-no-${v.id}`}
                            onClick={() =>
                              callAdmin(
                                { action: "moderate_video", videoId: v.id, status: "rejected" },
                                `vid-no-${v.id}`,
                                "ভিডিওটি বাতিল করা হয়েছে।"
                              )
                            }
                          >
                            <X size={14} /> বাতিল
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Tab 2: Monetization & Pricing Control */}
      {tab === "monetization" && (
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 20 }}>
          <div className="card card-pad">
            <h2 style={{ fontSize: 21, marginBottom: 12 }}>ফ্রি ↔ পেইড মোড সুইচ</h2>
            <p style={{ color: "var(--ink-secondary)", fontSize: 14.5, marginBottom: 18 }}>
              শুরুতে সব পাঠ ফ্রি রাখুন। যখন সাবস্ক্রিপশন চালু করতে চাইবেন, শুধু নিচের সুইচটি চালু করলেই প্রিমিয়াম পাঠগুলোতে প্রিপেইড পাস (৳৩০/মাস) কার্যকর হয়ে যাবে — কোনো কোড বদলাতে হবে না!
            </p>

            <div
              style={{
                padding: 18,
                borderRadius: 12,
                background: paywallEnabled ? "var(--brand-ochre-soft)" : "var(--brand-emerald-soft)",
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                gap: 12,
                marginBottom: 20,
              }}
            >
              <div>
                <strong>বর্তমান মোড: {paywallEnabled ? "পেইড সাবস্ক্রিপশন চালু" : "সম্পূর্ণ ফ্রি মোড"}</strong>
                <div style={{ fontSize: 13, color: "var(--ink-secondary)" }}>
                  {paywallEnabled
                    ? "প্রতিটি বইয়ের ফ্রি পাঠ বাদে বাকিগুলো প্রিপেইড পাসে আনলক হবে।"
                    : "সকল পাঠ লগইন ছাড়াই সবার জন্য উন্মুক্ত আছে।"}
                </div>
              </div>
              <button
                type="button"
                className={`btn btn-sm ${paywallEnabled ? "btn-secondary" : "btn-primary"}`}
                onClick={async () => {
                  const next = !paywallEnabled;
                  setPaywallEnabled(next);
                  await callAdmin(
                    { action: "update_setting", key: "paywall_enabled", value: String(next) },
                    "toggle-paywall",
                    next ? "পেইড মোড চালু করা হয়েছে!" : "সম্পূর্ণ ফ্রি মোড চালু করা হয়েছে!"
                  );
                }}
              >
                {paywallEnabled ? "ফ্রি মোডে ফিরুন" : "পেইড মোড চালু করুন"}
              </button>
            </div>

            <div className="form-group">
              <label className="form-label">বিকাশ মার্চেন্ট / পেমেন্ট নম্বর</label>
              <div style={{ display: "flex", gap: 8 }}>
                <input
                  className="form-input"
                  value={bkashNum}
                  onChange={(e) => setBkashNum(e.target.value)}
                />
                <button
                  type="button"
                  className="btn btn-primary btn-sm"
                  onClick={() =>
                    callAdmin(
                      { action: "update_setting", key: "bkash_merchant_number", value: bkashNum },
                      "bkash-num",
                      "বিকাশ নম্বর আপডেট হয়েছে!"
                    )
                  }
                >
                  সংরক্ষণ
                </button>
              </div>
            </div>

            <div className="form-group">
              <label className="form-label">শীর্ষ ঘোষণা ব্যানার</label>
              <textarea
                className="form-textarea"
                rows={2}
                value={announcement}
                onChange={(e) => setAnnouncement(e.target.value)}
              />
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                style={{ alignSelf: "flex-start", marginTop: 6 }}
                onClick={() =>
                  callAdmin(
                    { action: "update_setting", key: "announcement_bn", value: announcement },
                    "ann-save",
                    "ঘোষণা ব্যানার আপডেট হয়েছে!"
                  )
                }
              >
                ব্যানার আপডেট করুন
              </button>
            </div>
          </div>

          <div className="card card-pad">
            <h2 style={{ fontSize: 21, marginBottom: 12 }}>প্ল্যানের মূল্য পরিবর্তন (টাকা)</h2>
            <p style={{ color: "var(--ink-secondary)", fontSize: 14.5, marginBottom: 18 }}>
              মাসিক ফি ৩০ টাকা থেকে ৪০ বা ৫০ টাকা — যেকোনো সময় এখান থেকে লাইভ পরিবর্তন করুন।
            </p>
            <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
              {plans
                .filter((p) => p.code !== "free")
                .map((p) => (
                  <div
                    key={p.code}
                    style={{
                      padding: 14,
                      borderRadius: 12,
                      background: "var(--bg-paper)",
                      border: "1px solid var(--border-soft)",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "space-between",
                      gap: 12,
                    }}
                  >
                    <div>
                      <strong>{p.name_bn}</strong>
                      <div style={{ fontSize: 13, color: "var(--ink-muted)" }}>
                        মেয়াদ: {toBn(p.duration_days)} দিন · বর্তমান: {formatBdt(p.price_bdt)}
                      </div>
                    </div>
                    <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                      <input
                        type="number"
                        min={10}
                        max={2000}
                        className="form-input"
                        style={{ width: 92 }}
                        value={planPrices[p.code] ?? p.price_bdt}
                        onChange={(e) =>
                          setPlanPrices((prev) => ({
                            ...prev,
                            [p.code]: Number(e.target.value),
                          }))
                        }
                      />
                      <button
                        type="button"
                        className="btn btn-primary btn-sm"
                        onClick={() =>
                          callAdmin(
                            {
                              action: "update_plan_price",
                              code: p.code,
                              priceBdt: planPrices[p.code],
                            },
                            `price-${p.code}`,
                            `${p.name_bn}-এর মূল্য ৳${planPrices[p.code]} করা হয়েছে!`
                          )
                        }
                      >
                        আপডেট
                      </button>
                    </div>
                  </div>
                ))}
            </div>
          </div>
        </div>
      )}

      {/* Tab 3: Prepaid Payment Verification */}
      {tab === "payments" && (
        <div className="card card-pad">
          <h2 style={{ fontSize: 21, marginBottom: 16 }}>বিকাশ / নগদ / রকেট পেমেন্ট যাচাই</h2>
          {payments.length === 0 ? (
            <p style={{ color: "var(--ink-secondary)" }}>এখনো কোনো পেমেন্ট জমা হয়নি।</p>
          ) : (
            <div style={{ overflowX: "auto" }}>
              <table className="data-table">
                <thead>
                  <tr>
                    <th>শিক্ষার্থী</th>
                    <th>প্ল্যান ও পরিমাণ</th>
                    <th>মাধ্যম ও TrxID</th>
                    <th>তারিখ</th>
                    <th>অবস্থা</th>
                    <th>অ্যাকশন</th>
                  </tr>
                </thead>
                <tbody>
                  {payments.map((pay) => (
                    <tr key={pay.id}>
                      <td>
                        <strong>{pay.user_name}</strong>
                        <div style={{ fontSize: 12.5, color: "var(--ink-muted)" }}>{pay.user_phone}</div>
                      </td>
                      <td>
                        <div>{pay.plan_name_bn || pay.plan_code}</div>
                        <strong>{formatBdt(pay.amount_bdt)}</strong>
                      </td>
                      <td>
                        <span style={{ textTransform: "uppercase", fontWeight: 700 }}>{pay.provider}</span>
                        <div style={{ fontFamily: "monospace", fontSize: 13 }}>{pay.trx_id}</div>
                        <div style={{ fontSize: 12, color: "var(--ink-muted)" }}>প্রেরক: {pay.sender_phone}</div>
                      </td>
                      <td>{formatBnDate(pay.created_at)}</td>
                      <td>
                        <span
                          className={`badge ${
                            pay.status === "verified"
                              ? "badge-green"
                              : pay.status === "pending"
                              ? "badge-amber"
                              : "badge-red"
                          }`}
                        >
                          {pay.status === "verified" ? "অনুমোদিত" : pay.status === "pending" ? "যাচাই বাকি" : "বাতিল"}
                        </span>
                      </td>
                      <td>
                        {pay.status === "pending" ? (
                          <div style={{ display: "flex", gap: 6 }}>
                            <button
                              type="button"
                              className="btn btn-primary btn-sm"
                              onClick={() =>
                                callAdmin(
                                  { action: "verify_payment", paymentId: pay.id, status: "verified" },
                                  `pay-ok-${pay.id}`,
                                  "পেমেন্ট অনুমোদিত ও শিক্ষার্থীর সাবস্ক্রিপশন চালু হয়েছে!"
                                )
                              }
                            >
                              অনুমোদন
                            </button>
                            <button
                              type="button"
                              className="btn btn-secondary btn-sm"
                              onClick={() =>
                                callAdmin(
                                  { action: "verify_payment", paymentId: pay.id, status: "rejected" },
                                  `pay-no-${pay.id}`,
                                  "পেমেন্ট বাতিল করা হয়েছে।"
                                )
                              }
                            >
                              বাতিল
                            </button>
                          </div>
                        ) : (
                          <span style={{ color: "var(--ink-muted)", fontSize: 13 }}>সম্পন্ন</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
