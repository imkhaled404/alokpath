"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import {
  BookOpen,
  Check,
  CreditCard,
  ExternalLink,
  PlusCircle,
  Settings,
  Trash2,
  Users,
  Video,
  X,
} from "lucide-react";
import type {
  Book,
  CommunityVideo,
  Grade,
  PaymentRecord,
  SubscriptionPlan,
} from "@/lib/types";
import type { AdminLessonRow, AdminUserRow } from "@/lib/queries";
import { formatBdt, formatBnDate, toBn } from "@/lib/bn";

interface Props {
  videos: CommunityVideo[];
  payments: PaymentRecord[];
  plans: SubscriptionPlan[];
  settings: Record<string, string>;
  grades: Grade[];
  books: Book[];
  lessons: AdminLessonRow[];
  users: AdminUserRow[];
}

export default function AdminPanelClient({
  videos,
  payments,
  plans,
  settings,
  grades,
  books,
  lessons,
  users,
}: Props) {
  const router = useRouter();
  const [tab, setTab] = useState<"videos" | "monetization" | "payments" | "content" | "users">("videos");
  const [busyId, setBusyId] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  // Monetization state
  const [paywallEnabled, setPaywallEnabled] = useState(settings.paywall_enabled === "true");
  const [bkashNum, setBkashNum] = useState(settings.bkash_merchant_number ?? "01700-123456");
  const [nagadNum, setNagadNum] = useState(settings.nagad_merchant_number ?? "01800-123456");
  const [announcement, setAnnouncement] = useState(settings.announcement_bn ?? "");
  const [planPrices, setPlanPrices] = useState<Record<string, number>>(
    Object.fromEntries(plans.map((p) => [p.code, p.price_bdt]))
  );

  // New Book CMS state
  const [newBookGradeId, setNewBookGradeId] = useState<number>(grades[0]?.id ?? 1);
  const [newBookTitle, setNewBookTitle] = useState("");
  const [newBookSubject, setNewBookSubject] = useState("");
  const [newBookStream, setNewBookStream] = useState("general");
  const [newBookColor, setNewBookColor] = useState("#0F6E56");
  const [newBookDesc, setNewBookDesc] = useState("");

  // New Lesson CMS state
  const [newLessonBookId, setNewLessonBookId] = useState<number>(books[0]?.id ?? 1);
  const [newChapterNum, setNewChapterNum] = useState(1);
  const [newChapterTitle, setNewChapterTitle] = useState("");
  const [newLessonTitle, setNewLessonTitle] = useState("");
  const [newLessonSummary, setNewLessonSummary] = useState("");
  const [newLessonModel, setNewLessonModel] = useState("plant_cell");
  const [newLessonFree, setNewLessonFree] = useState(true);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 3500);
  };

  const callAdmin = async (payload: Record<string, unknown>, key: string, successMsg: string) => {
    setBusyId(key);
    try {
      const res = await fetch("/api/admin/moderate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (res.ok) {
        showToast(successMsg);
        router.refresh();
        return true;
      } else {
        showToast(data.error || "ত্রুটি ঘটেছে।");
        return false;
      }
    } finally {
      setBusyId(null);
    }
  };

  const handleCreateBook = async (e: React.FormEvent) => {
    e.preventDefault();
    const ok = await callAdmin(
      {
        action: "create_book",
        gradeId: newBookGradeId,
        titleBn: newBookTitle,
        subjectBn: newBookSubject,
        stream: newBookStream,
        coverBg: newBookColor,
        descriptionBn: newBookDesc,
      },
      "create-book",
      "নতুন পাঠ্যবই সফলভাবে ডেটাবেসে যুক্ত হয়েছে!"
    );
    if (ok) {
      setNewBookTitle("");
      setNewBookSubject("");
      setNewBookDesc("");
    }
  };

  const handleCreateLesson = async (e: React.FormEvent) => {
    e.preventDefault();
    const ok = await callAdmin(
      {
        action: "create_lesson",
        bookId: newLessonBookId,
        chapterNumber: newChapterNum,
        chapterTitleBn: newChapterTitle,
        titleBn: newLessonTitle,
        summaryBn: newLessonSummary,
        modelType: newLessonModel,
        sceneType: newLessonModel === "geometric_solids" ? "triangle_geometry" : newLessonModel,
        isFree: newLessonFree,
      },
      "create-lesson",
      "নতুন ইন্টারঅ্যাকটিভ পাঠ (ভিডিও, ৩ডি মডেল, খেলা ও কুইজসহ) তৈরি হয়েছে!"
    );
    if (ok) {
      setNewChapterTitle("");
      setNewLessonTitle("");
      setNewLessonSummary("");
    }
  };

  const pendingVideosCount = videos.filter((v) => v.status === "pending").length;
  const pendingPaymentsCount = payments.filter((p) => p.status === "pending").length;

  return (
    <div>
      {/* KPI Stat Strip */}
      <div className="admin-stats-grid">
        <div className="card card-pad">
          <div style={{ fontSize: 13, color: "var(--ink-muted)", fontWeight: 600 }}>বই ও পাঠ</div>
          <div style={{ fontFamily: "var(--font-display)", fontSize: 26, fontWeight: 700, marginTop: 4 }}>
            {toBn(books.length)} বই · {toBn(lessons.length)} পাঠ
          </div>
        </div>
        <div className="card card-pad">
          <div style={{ fontSize: 13, color: "var(--ink-muted)", fontWeight: 600 }}>অপেক্ষমাণ ভিডিও</div>
          <div style={{ fontFamily: "var(--font-display)", fontSize: 26, fontWeight: 700, color: "#c85a24", marginTop: 4 }}>
            {toBn(pendingVideosCount)}টি
          </div>
        </div>
        <div className="card card-pad">
          <div style={{ fontSize: 13, color: "var(--ink-muted)", fontWeight: 600 }}>পেন্ডিং পেমেন্ট</div>
          <div style={{ fontFamily: "var(--font-display)", fontSize: 26, fontWeight: 700, color: "#1e466e", marginTop: 4 }}>
            {toBn(pendingPaymentsCount)}টি
          </div>
        </div>
        <div className="card card-pad">
          <div style={{ fontSize: 13, color: "var(--ink-muted)", fontWeight: 600 }}>মোট ব্যবহারকারী</div>
          <div style={{ fontFamily: "var(--font-display)", fontSize: 26, fontWeight: 700, color: "#0f6e56", marginTop: 4 }}>
            {toBn(users.length)} জন
          </div>
        </div>
      </div>

      {toast && (
        <div
          role="status"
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

      {/* 5-Tab Navigation */}
      <div className="studio-tabs" style={{ marginBottom: 24 }}>
        <button
          type="button"
          id="admin-tab-videos"
          className={`studio-tab ${tab === "videos" ? "active" : ""}`}
          onClick={() => setTab("videos")}
        >
          <Video size={16} />
          <span>ভিডিও ({toBn(pendingVideosCount)})</span>
        </button>
        <button
          type="button"
          id="admin-tab-monetization"
          className={`studio-tab ${tab === "monetization" ? "active" : ""}`}
          onClick={() => setTab("monetization")}
        >
          <Settings size={16} />
          <span>ফ্রি/পেইড ও মূল্য</span>
        </button>
        <button
          type="button"
          id="admin-tab-payments"
          className={`studio-tab ${tab === "payments" ? "active" : ""}`}
          onClick={() => setTab("payments")}
        >
          <CreditCard size={16} />
          <span>পেমেন্ট ({toBn(pendingPaymentsCount)})</span>
        </button>
        <button
          type="button"
          id="admin-tab-content"
          className={`studio-tab ${tab === "content" ? "active" : ""}`}
          onClick={() => setTab("content")}
        >
          <BookOpen size={16} />
          <span>বই ও পাঠ CMS</span>
        </button>
        <button
          type="button"
          id="admin-tab-users"
          className={`studio-tab ${tab === "users" ? "active" : ""}`}
          onClick={() => setTab("users")}
        >
          <Users size={16} />
          <span>ব্যবহারকারী ({toBn(users.length)})</span>
        </button>
      </div>

      {/* Tab 1: Community Video Moderation */}
      {tab === "videos" && (
        <div className="card card-pad">
          <h2 style={{ fontSize: 21, marginBottom: 16 }}>জমাকৃত কমিউনিটি ভিডিও মডারেশন</h2>
          <div style={{ overflowX: "auto" }}>
            <table className="data-table">
              <thead>
                <tr>
                  <th>শিরোনাম ও পাঠ</th>
                  <th>নির্মাতা</th>
                  <th>অবস্থা</th>
                  <th>অ্যাকশন</th>
                </tr>
              </thead>
              <tbody>
                {videos.map((v) => (
                  <tr key={v.id}>
                    <td style={{ minWidth: 220 }}>
                      <strong>{v.title_bn}</strong>
                      <div style={{ fontSize: 12.5, color: "var(--ink-muted)" }}>
                        {v.grade_name_bn ? `${v.grade_name_bn} · ${v.book_title_bn}` : "সাধারণ পাঠ"}
                      </div>
                      <div style={{ fontSize: 13, color: "var(--ink-secondary)", marginTop: 4 }}>
                        {v.script_summary_bn}
                      </div>
                    </td>
                    <td style={{ whiteSpace: "nowrap" }}>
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
                      <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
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
                        <button
                          type="button"
                          className="icon-btn"
                          style={{ height: 34, color: "#9e271b" }}
                          aria-label="মুছুন"
                          onClick={() =>
                            callAdmin(
                              { action: "delete_video", videoId: v.id },
                              `vid-del-${v.id}`,
                              "ভিডিওটি মুছে ফেলা হয়েছে।"
                            )
                          }
                        >
                          <Trash2 size={14} />
                        </button>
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
        <div className="grid-2-responsive" style={{ gap: 20 }}>
          <div className="card card-pad">
            <h2 style={{ fontSize: 21, marginBottom: 12 }}>ফ্রি ↔ পেইড মোড সুইচ</h2>
            <p style={{ color: "var(--ink-secondary)", fontSize: 14.5, marginBottom: 18 }}>
              শুরুতে সব পাঠ ফ্রি রাখুন। যখন সাবস্ক্রিপশন চালু করতে চাইবেন, শুধু নিচের সুইচটি চালু করলেই প্রিমিয়াম পাঠগুলোতে প্রিপেইড পাস কার্যকর হয়ে যাবে।
            </p>

            <div
              style={{
                padding: 16,
                borderRadius: 12,
                background: paywallEnabled ? "var(--brand-ochre-soft)" : "var(--brand-emerald-soft)",
                display: "flex",
                flexWrap: "wrap",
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
                    ? "ফ্রি পাঠ বাদে প্রিমিয়াম পাঠ প্রিপেইড পাসে আনলক হবে।"
                    : "সকল পাঠ লগইন ছাড়াই সবার জন্য উন্মুক্ত আছে।"}
                </div>
              </div>
              <button
                type="button"
                id="toggle-paywall-btn"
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
              <label className="form-label">নগদ মার্চেন্ট / পেমেন্ট নম্বর</label>
              <div style={{ display: "flex", gap: 8 }}>
                <input
                  className="form-input"
                  value={nagadNum}
                  onChange={(e) => setNagadNum(e.target.value)}
                />
                <button
                  type="button"
                  className="btn btn-primary btn-sm"
                  onClick={() =>
                    callAdmin(
                      { action: "update_setting", key: "nagad_merchant_number", value: nagadNum },
                      "nagad-num",
                      "নগদ নম্বর আপডেট হয়েছে!"
                    )
                  }
                >
                  সংরক্ষণ
                </button>
              </div>
            </div>

            <div className="form-group" style={{ marginBottom: 0 }}>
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
                style={{ alignSelf: "flex-start", marginTop: 8 }}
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
            <h2 style={{ fontSize: 21, marginBottom: 12 }}>প্ল্যানের মূল্য পরিবর্তন (৳৩০–৳৫০+)</h2>
            <p style={{ color: "var(--ink-secondary)", fontSize: 14.5, marginBottom: 18 }}>
              মাসিক, ত্রৈমাসিক বা বার্ষিক ফি যেকোনো সময় এখান থেকে লাইভ পরিবর্তন করুন।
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
                      flexWrap: "wrap",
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
            <p style={{ color: "var(--ink-secondary)" }}>
              এখনো কোনো পেমেন্ট জমা হয়নি। প্রাইসিং পাতা (`/pricing`) থেকে ডেমো বা আসল TrxID দিয়ে পেমেন্ট করলে এখানে দেখাবে।
            </p>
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
                      <td style={{ whiteSpace: "nowrap" }}>{formatBnDate(pay.created_at)}</td>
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

      {/* Tab 4: Books & Lessons CMS */}
      {tab === "content" && (
        <div style={{ display: "flex", flexDirection: "column", gap: 22 }}>
          <div className="grid-2-responsive" style={{ gap: 20 }}>
            {/* Add New Book Form */}
            <form onSubmit={handleCreateBook} className="card card-pad">
              <h2 style={{ fontSize: 20, marginBottom: 14, display: "flex", alignItems: "center", gap: 8 }}>
                <PlusCircle size={19} color="#0F6E56" />
                <span>নতুন পাঠ্যবই যোগ করুন</span>
              </h2>

              <div className="grid-2-responsive">
                <div className="form-group">
                  <label className="form-label">শ্রেণি *</label>
                  <select
                    className="form-select"
                    value={newBookGradeId}
                    onChange={(e) => setNewBookGradeId(Number(e.target.value))}
                  >
                    {grades.map((g) => (
                      <option key={g.id} value={g.id}>
                        {g.name_bn}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">মাধ্যম</label>
                  <select
                    className="form-select"
                    value={newBookStream}
                    onChange={(e) => setNewBookStream(e.target.value)}
                  >
                    <option value="general">সাধারণ বাংলা মাধ্যম</option>
                    <option value="technical">কারিগরি স্তর</option>
                    <option value="english_version">English Version</option>
                  </select>
                </div>
              </div>

              <div className="grid-2-responsive">
                <div className="form-group">
                  <label className="form-label">বইয়ের নাম *</label>
                  <input
                    className="form-input"
                    required
                    placeholder="যেমন: তথ্য ও যোগাযোগ প্রযুক্তি"
                    value={newBookTitle}
                    onChange={(e) => setNewBookTitle(e.target.value)}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">বিষয় *</label>
                  <input
                    className="form-input"
                    required
                    placeholder="যেমন: আইসিটি"
                    value={newBookSubject}
                    onChange={(e) => setNewBookSubject(e.target.value)}
                  />
                </div>
              </div>

              <div className="form-group">
                <label className="form-label">প্রচ্ছদের রঙ ও বিবরণ</label>
                <div style={{ display: "flex", gap: 10, alignItems: "center", marginBottom: 8 }}>
                  {["#0F6E56", "#1E466E", "#C85A24", "#8C3B2B", "#2F4858"].map((c) => (
                    <button
                      key={c}
                      type="button"
                      onClick={() => setNewBookColor(c)}
                      style={{
                        width: 28,
                        height: 28,
                        borderRadius: "50%",
                        background: c,
                        border: newBookColor === c ? "3px solid #1a2421" : "2px solid #fff",
                        cursor: "pointer",
                      }}
                      aria-label={`Color ${c}`}
                    />
                  ))}
                </div>
                <input
                  className="form-input"
                  placeholder="বইটির সংক্ষিপ্ত বিবরণ লিখুন..."
                  value={newBookDesc}
                  onChange={(e) => setNewBookDesc(e.target.value)}
                />
              </div>

              <button type="submit" className="btn btn-primary btn-sm" disabled={busyId === "create-book"}>
                {busyId === "create-book" ? "যুক্ত হচ্ছে..." : "নতুন বই ডেটাবেসে যুক্ত করুন"}
              </button>
            </form>

            {/* Add New Interactive Lesson Form */}
            <form onSubmit={handleCreateLesson} className="card card-pad">
              <h2 style={{ fontSize: 20, marginBottom: 14, display: "flex", alignItems: "center", gap: 8 }}>
                <PlusCircle size={19} color="#C85A24" />
                <span>নতুন ইন্টারঅ্যাকটিভ পাঠ যোগ করুন</span>
              </h2>

              <div className="form-group">
                <label className="form-label">পাঠ্যবই বাছাই *</label>
                <select
                  className="form-select"
                  value={newLessonBookId}
                  onChange={(e) => setNewLessonBookId(Number(e.target.value))}
                >
                  {books.map((b) => (
                    <option key={b.id} value={b.id}>
                      {b.grade_name_bn} — {b.title_bn}
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid-2-responsive">
                <div className="form-group">
                  <label className="form-label">অধ্যায় নম্বর</label>
                  <input
                    type="number"
                    min={1}
                    max={30}
                    className="form-input"
                    value={newChapterNum}
                    onChange={(e) => setNewChapterNum(Number(e.target.value))}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">অধ্যায়ের নাম *</label>
                  <input
                    className="form-input"
                    required
                    placeholder="যেমন: অধ্যায় ২: গতি"
                    value={newChapterTitle}
                    onChange={(e) => setNewChapterTitle(e.target.value)}
                  />
                </div>
              </div>

              <div className="form-group">
                <label className="form-label">পাঠের শিরোনাম *</label>
                <input
                  className="form-input"
                  required
                  placeholder="যেমন: নিউটনের গতির দ্বিতীয় সূত্র ও বল"
                  value={newLessonTitle}
                  onChange={(e) => setNewLessonTitle(e.target.value)}
                />
              </div>

              <div className="grid-2-responsive">
                <div className="form-group">
                  <label className="form-label">৩ডি মডেল ধরন</label>
                  <select
                    className="form-select"
                    value={newLessonModel}
                    onChange={(e) => setNewLessonModel(e.target.value)}
                  >
                    <option value="plant_cell">উদ্ভিদ কোষ (3D)</option>
                    <option value="solar_system">সৌরজগৎ (3D)</option>
                    <option value="atom_bohr">বোর পরমাণু মডেল (3D)</option>
                    <option value="dna_helix">DNA ডাবল হেলিক্স (3D)</option>
                    <option value="virus_phage">ভাইরাস কণা (3D)</option>
                    <option value="prism_optics">কাচের প্রিজম (3D)</option>
                    <option value="water_molecule">পানির অণু H₂O (3D)</option>
                    <option value="geometric_solids">জ্যামিতিক ঘনবস্তু (3D)</option>
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">অ্যাক্সেস ধরন</label>
                  <select
                    className="form-select"
                    value={newLessonFree ? "free" : "pro"}
                    onChange={(e) => setNewLessonFree(e.target.value === "free")}
                  >
                    <option value="free">ফ্রি পাঠ (সবার জন্য)</option>
                    <option value="pro">প্রিমিয়াম পাঠ (পেইড মোডে লক)</option>
                  </select>
                </div>
              </div>

              <div className="form-group">
                <label className="form-label">সংক্ষিপ্ত বিবরণ</label>
                <input
                  className="form-input"
                  placeholder="পাঠের মূল কথা এক-দুই লাইনে..."
                  value={newLessonSummary}
                  onChange={(e) => setNewLessonSummary(e.target.value)}
                />
              </div>

              <button type="submit" className="btn btn-amber btn-sm" disabled={busyId === "create-lesson"}>
                {busyId === "create-lesson" ? "তৈরি হচ্ছে..." : "নতুন পাঠ তৈরি ও প্রকাশ করুন"}
              </button>
            </form>
          </div>

          {/* All Lessons Table with 1-click Free/Premium toggle */}
          <div className="card card-pad">
            <h2 style={{ fontSize: 20, marginBottom: 14 }}>
              সকল ইন্টারঅ্যাকটিভ পাঠ ({toBn(lessons.length)}টি) — ফ্রি / প্রিমিয়াম নিয়ন্ত্রণ
            </h2>
            <div style={{ overflowX: "auto" }}>
              <table className="data-table">
                <thead>
                  <tr>
                    <th>পাঠের শিরোনাম</th>
                    <th>শ্রেণি ও বই</th>
                    <th>অ্যাক্সেস</th>
                    <th>অ্যাকশন</th>
                  </tr>
                </thead>
                <tbody>
                  {lessons.map((ls) => (
                    <tr key={ls.id}>
                      <td style={{ minWidth: 200 }}>
                        <strong>{ls.title_bn}</strong>
                        <div style={{ fontSize: 12.5, color: "var(--ink-muted)" }}>{ls.chapter_title_bn}</div>
                      </td>
                      <td style={{ whiteSpace: "nowrap" }}>
                        <div>{ls.book_title_bn}</div>
                        <div style={{ fontSize: 12.5, color: "var(--ink-muted)" }}>{ls.grade_name_bn}</div>
                      </td>
                      <td>
                        <span className={`badge ${ls.is_free ? "badge-green" : "badge-navy"}`}>
                          {ls.is_free ? "ফ্রি" : "প্রিমিয়াম"}
                        </span>
                      </td>
                      <td>
                        <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
                          <button
                            type="button"
                            className="btn btn-secondary btn-sm"
                            onClick={() =>
                              callAdmin(
                                { action: "toggle_lesson_free", lessonId: ls.id, isFree: !ls.is_free },
                                `ls-free-${ls.id}`,
                                ls.is_free ? "পাঠটি প্রিমিয়াম করা হয়েছে।" : "পাঠটি ফ্রি করা হয়েছে।"
                              )
                            }
                          >
                            {ls.is_free ? "প্রিমিয়াম করুন" : "ফ্রি করুন"}
                          </button>
                          <Link href={`/lessons/${ls.slug}`} className="icon-btn" style={{ height: 34 }} title="পাঠ দেখুন">
                            <ExternalLink size={14} />
                          </Link>
                          <button
                            type="button"
                            className="icon-btn"
                            style={{ height: 34, color: "#9e271b" }}
                            aria-label="পাঠ মুছুন"
                            onClick={() =>
                              callAdmin(
                                { action: "delete_lesson", lessonId: ls.id },
                                `ls-del-${ls.id}`,
                                "পাঠটি মুছে ফেলা হয়েছে।"
                              )
                            }
                          >
                            <Trash2 size={14} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* Tab 5: Users & Plan Management */}
      {tab === "users" && (
        <div className="card card-pad">
          <h2 style={{ fontSize: 21, marginBottom: 16 }}>ব্যবহারকারী ও সাবস্ক্রিপশন ব্যবস্থাপনা</h2>
          <div style={{ overflowX: "auto" }}>
            <table className="data-table">
              <thead>
                <tr>
                  <th>নাম ও ফোন</th>
                  <th>সম্পন্ন পাঠ</th>
                  <th>বর্তমান রোল ও প্ল্যান</th>
                  <th>ম্যানুয়াল আপডেট</th>
                </tr>
              </thead>
              <tbody>
                {users.map((u) => (
                  <tr key={u.id}>
                    <td style={{ whiteSpace: "nowrap" }}>
                      <strong>{u.name}</strong>
                      <div style={{ fontSize: 12.5, color: "var(--ink-muted)" }}>{u.phone}</div>
                    </td>
                    <td>{toBn(u.completed_lessons)}টি</td>
                    <td style={{ whiteSpace: "nowrap" }}>
                      <span className={`badge ${u.role === "admin" ? "badge-navy" : "badge-green"}`}>
                        {u.role === "admin" ? "অ্যাডমিন" : u.role === "teacher" ? "শিক্ষক" : "শিক্ষার্থী"}
                      </span>{" "}
                      <span className="badge badge-amber">{u.plan}</span>
                      {u.subscription_expires_at && (
                        <div style={{ fontSize: 12, color: "var(--ink-muted)", marginTop: 3 }}>
                          মেয়াদ: {formatBnDate(u.subscription_expires_at)}
                        </div>
                      )}
                    </td>
                    <td>
                      <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
                        <button
                          type="button"
                          className="btn btn-primary btn-sm"
                          onClick={() =>
                            callAdmin(
                              { action: "update_user", userId: u.id, role: u.role, plan: "monthly" },
                              `u-m-${u.id}`,
                              `${u.name}-কে ১ মাসের আলো পাস দেওয়া হয়েছে!`
                            )
                          }
                        >
                          ১ মাস পাস দিন
                        </button>
                        <button
                          type="button"
                          className="btn btn-secondary btn-sm"
                          onClick={() =>
                            callAdmin(
                              { action: "update_user", userId: u.id, role: u.role, plan: "free" },
                              `u-f-${u.id}`,
                              `${u.name}-কে ফ্রি প্ল্যানে ফিরিয়ে আনা হয়েছে।`
                            )
                          }
                        >
                          ফ্রি করুন
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
