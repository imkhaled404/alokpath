"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import {
  BookOpen,
  Check,
  CreditCard,
  ExternalLink,
  Lock,
  PlusCircle,
  Settings,
  ShieldCheck,
  Trash2,
  Users,
  Video,
  Wallet,
  X,
} from "lucide-react";
import type {
  Book,
  CommunityVideo,
  Grade,
  PaymentGateway,
  PaymentRecord,
  SecurityAuditLog,
  SubscriptionPlan,
} from "@/lib/types";
import type { AdminLessonRow, AdminUserRow } from "@/lib/queries";
import { formatBdt, formatBnDate, toBn } from "@/lib/bn";

interface OwaspItem {
  code: string;
  name: string;
  status: string;
  detail_bn: string;
}

interface Props {
  videos: CommunityVideo[];
  payments: PaymentRecord[];
  plans: SubscriptionPlan[];
  gateways: PaymentGateway[];
  auditLogs: SecurityAuditLog[];
  owaspControls: OwaspItem[];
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
  gateways,
  auditLogs,
  owaspControls,
  settings,
  grades,
  books,
  lessons,
  users,
}: Props) {
  const router = useRouter();
  const [tab, setTab] = useState<
    "gateways" | "monetization" | "payments" | "videos" | "content" | "users" | "security"
  >("gateways");
  const [busyId, setBusyId] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  // Access & Monetization state
  const [requireLogin, setRequireLogin] = useState(settings.require_login_to_read === "true");
  const [paywallEnabled, setPaywallEnabled] = useState(settings.paywall_enabled === "true");
  const [sandboxEnabled, setSandboxEnabled] = useState(settings.sandbox_instant_enabled !== "false");
  const [rateLimitEnabled, setRateLimitEnabled] = useState(settings.owasp_rate_limit_enabled !== "false");
  const [announcement, setAnnouncement] = useState(settings.announcement_bn ?? "");
  const [planPrices, setPlanPrices] = useState<Record<string, number>>(
    Object.fromEntries(plans.map((p) => [p.code, p.price_bdt]))
  );

  // Payment Gateway editable forms
  const [gwState, setGwState] = useState<
    Record<
      string,
      {
        enabled: boolean;
        mode: "sandbox" | "live";
        merchantNumber: string;
        storeId: string;
        appKey: string;
        apiSecret: string;
        instructionsBn: string;
        secretConfigured: boolean;
      }
    >
  >(
    Object.fromEntries(
      gateways.map((g) => [
        g.code,
        {
          enabled: g.enabled,
          mode: g.mode,
          merchantNumber: g.merchant_number ?? "",
          storeId: g.store_id ?? "",
          appKey: g.app_key ?? "",
          apiSecret: "",
          instructionsBn: g.instructions_bn,
          secretConfigured: g.secret_configured,
        },
      ])
    )
  );

  // Site YouTube Channel OAuth config (Unlisted Auto-Upload)
  const [ytChannelName, setYtChannelName] = useState(
    settings.youtube_channel_name || "আলোকপাঠ অফিসিয়াল লেকচার চ্যানেল"
  );
  const [ytClientId, setYtClientId] = useState(settings.youtube_client_id || "");
  const [ytClientSecret, setYtClientSecret] = useState("");
  const [ytRefreshToken, setYtRefreshToken] = useState("");
  const [ytPrivacy, setYtPrivacy] = useState<"unlisted" | "private">(
    settings.youtube_privacy_status === "private" ? "private" : "unlisted"
  );
  const [ytSecretSaved, setYtSecretSaved] = useState(settings.youtube_secret_configured === "true");
  const [ytTokenSaved, setYtTokenSaved] = useState(settings.youtube_token_configured === "true");

  // Direct Admin Publish Teacher Lecture state
  const [lecLessonId, setLecLessonId] = useState<number>(lessons[0]?.id ?? 1);
  const [lecAuthor, setLecAuthor] = useState("");
  const [lecInst, setLecInst] = useState("");
  const [lecSeries, setLecSeries] = useState("");
  const [lecEp, setLecEp] = useState(1);
  const [lecTitle, setLecTitle] = useState("");
  const [lecUrl, setLecUrl] = useState("");
  const [lecSummary, setLecSummary] = useState("");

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
    setTimeout(() => setToast(null), 3800);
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

  const saveGateway = async (code: string, displayName: string) => {
    const g = gwState[code];
    if (!g) return;
    const ok = await callAdmin(
      {
        action: "update_gateway",
        code,
        enabled: g.enabled,
        mode: g.mode,
        merchantNumber: g.merchantNumber,
        storeId: g.storeId,
        appKey: g.appKey,
        apiSecret: g.apiSecret,
        instructionsBn: g.instructionsBn,
      },
      `gw-${code}`,
      `${displayName} সফলভাবে সংরক্ষিত হয়েছে!`
    );
    if (ok && g.apiSecret) {
      setGwState((prev) => ({
        ...prev,
        [code]: { ...prev[code], apiSecret: "", secretConfigured: true },
      }));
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
  const activeGatewaysCount = Object.values(gwState).filter((g) => g.enabled).length;

  return (
    <div>
      {/* KPI Stat Strip */}
      <div className="admin-stats-grid">
        <div className="card card-pad">
          <div style={{ fontSize: 13, color: "var(--ink-muted)", fontWeight: 600 }}>বই ও পাঠ</div>
          <div style={{ fontFamily: "var(--font-display)", fontSize: 24, fontWeight: 700, marginTop: 4 }}>
            {toBn(books.length)} বই · {toBn(lessons.length)} পাঠ
          </div>
        </div>
        <div className="card card-pad">
          <div style={{ fontSize: 13, color: "var(--ink-muted)", fontWeight: 600 }}>সক্রিয় গেটওয়ে</div>
          <div style={{ fontFamily: "var(--font-display)", fontSize: 24, fontWeight: 700, color: "#0f6e56", marginTop: 4 }}>
            {toBn(activeGatewaysCount)} / {toBn(gateways.length)} চালু
          </div>
        </div>
        <div className="card card-pad">
          <div style={{ fontSize: 13, color: "var(--ink-muted)", fontWeight: 600 }}>মোট বিল ও পেন্ডিং</div>
          <div style={{ fontFamily: "var(--font-display)", fontSize: 24, fontWeight: 700, color: "#1e466e", marginTop: 4 }}>
            {toBn(payments.length)} বিল ({toBn(pendingPaymentsCount)} বাকি)
          </div>
        </div>
        <div className="card card-pad">
          <div style={{ fontSize: 13, color: "var(--ink-muted)", fontWeight: 600 }}>OWASP Top 10</div>
          <div style={{ fontFamily: "var(--font-display)", fontSize: 24, fontWeight: 700, color: "#0f6e56", marginTop: 4 }}>
            ১০/১০ সক্রিয়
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

      {/* 7-Tab Admin Console Navigation */}
      <div className="studio-tabs" style={{ marginBottom: 24 }}>
        <button
          type="button"
          id="admin-tab-gateways"
          className={`studio-tab ${tab === "gateways" ? "active" : ""}`}
          onClick={() => setTab("gateways")}
        >
          <Wallet size={16} />
          <span>পেমেন্ট গেটওয়ে</span>
        </button>
        <button
          type="button"
          id="admin-tab-monetization"
          className={`studio-tab ${tab === "monetization" ? "active" : ""}`}
          onClick={() => setTab("monetization")}
        >
          <Settings size={16} />
          <span>অ্যাক্সেস ও মূল্য</span>
        </button>
        <button
          type="button"
          id="admin-tab-payments"
          className={`studio-tab ${tab === "payments" ? "active" : ""}`}
          onClick={() => setTab("payments")}
        >
          <CreditCard size={16} />
          <span>বিল ({toBn(payments.length)})</span>
        </button>
        <button
          type="button"
          id="admin-tab-security"
          className={`studio-tab ${tab === "security" ? "active" : ""}`}
          onClick={() => setTab("security")}
        >
          <ShieldCheck size={16} />
          <span>OWASP 10 ও লগ</span>
        </button>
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
          <span>ইউজার ({toBn(users.length)})</span>
        </button>
      </div>

      {/* TAB: PAYMENT GATEWAYS CONTROL (bKash, Nagad, SSLCommerz, Rocket) */}
      {tab === "gateways" && (
        <div style={{ display: "flex", flexDirection: "column", gap: 18 }}>
          <div
            className="card card-pad"
            style={{
              background: "var(--brand-emerald-soft)",
              borderColor: "#bfe0d4",
              display: "flex",
              flexWrap: "wrap",
              alignItems: "center",
              justifyContent: "space-between",
              gap: 12,
            }}
          >
            <div>
              <strong>ডেমো স্যান্ডবক্স তাৎক্ষণিক চেকআউট (পরীক্ষার জন্য)</strong>
              <div style={{ fontSize: 13.5, color: "var(--ink-secondary)" }}>
                লাইভ প্রোডাকশনে গেলে এটি বন্ধ করে দিন যেন কেবল আসল TrxID বা লাইভ গেটওয়ে পেমেন্ট গ্রহণ হয়।
              </div>
            </div>
            <button
              type="button"
              id="toggle-sandbox-btn"
              className={`btn btn-sm ${sandboxEnabled ? "btn-primary" : "btn-secondary"}`}
              onClick={async () => {
                const next = !sandboxEnabled;
                setSandboxEnabled(next);
                await callAdmin(
                  { action: "update_setting", key: "sandbox_instant_enabled", value: String(next) },
                  "toggle-sandbox",
                  next ? "ডেমো স্যান্ডবক্স পেমেন্ট চালু হয়েছে।" : "ডেমো স্যান্ডবক্স পেমেন্ট বন্ধ করা হয়েছে (শুধু আসল পেমেন্ট)।"
                );
              }}
            >
              {sandboxEnabled ? "চালু আছে — বন্ধ করুন" : "বন্ধ আছে — চালু করুন"}
            </button>
          </div>

          <div className="grid-2-responsive" style={{ gap: 18 }}>
            {gateways.map((gw) => {
              const st = gwState[gw.code];
              if (!st) return null;
              return (
                <div key={gw.code} className="card card-pad">
                  <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "space-between", alignItems: "center", gap: 10, marginBottom: 14 }}>
                    <div>
                      <h3 style={{ fontSize: 19 }}>{gw.display_name_bn}</h3>
                      <span className={`badge ${st.enabled ? "badge-green" : "badge-red"}`}>
                        {st.enabled ? "সক্রিয় (চেকআউটে দেখাবে)" : "নিষ্ক্রিয় (লুকানো)"}
                      </span>
                    </div>

                    <button
                      type="button"
                      className={`btn btn-sm ${st.enabled ? "btn-secondary" : "btn-primary"}`}
                      onClick={() =>
                        setGwState((prev) => ({
                          ...prev,
                          [gw.code]: { ...prev[gw.code], enabled: !prev[gw.code].enabled },
                        }))
                      }
                    >
                      {st.enabled ? "বন্ধ করুন" : "চালু করুন"}
                    </button>
                  </div>

                  <div className="grid-2-responsive">
                    <div className="form-group">
                      <label className="form-label">গেটওয়ে মোড</label>
                      <select
                        className="form-select"
                        value={st.mode}
                        onChange={(e) =>
                          setGwState((prev) => ({
                            ...prev,
                            [gw.code]: { ...prev[gw.code], mode: e.target.value as "sandbox" | "live" },
                          }))
                        }
                      >
                        <option value="sandbox">Sandbox (টেস্ট মোড)</option>
                        <option value="live">Live (আসল পেমেন্ট)</option>
                      </select>
                    </div>
                    <div className="form-group">
                      <label className="form-label">মার্চেন্ট / পেমেন্ট নম্বর</label>
                      <input
                        className="form-input"
                        placeholder="017XX-XXXXXX"
                        value={st.merchantNumber}
                        onChange={(e) =>
                          setGwState((prev) => ({
                            ...prev,
                            [gw.code]: { ...prev[gw.code], merchantNumber: e.target.value },
                          }))
                        }
                      />
                    </div>
                  </div>

                  <div className="grid-2-responsive">
                    <div className="form-group">
                      <label className="form-label">Store ID / Username</label>
                      <input
                        className="form-input"
                        placeholder="Store ID বা Username"
                        value={st.storeId}
                        onChange={(e) =>
                          setGwState((prev) => ({
                            ...prev,
                            [gw.code]: { ...prev[gw.code], storeId: e.target.value },
                          }))
                        }
                      />
                    </div>
                    <div className="form-group">
                      <label className="form-label">App Key (ঐচ্ছিক)</label>
                      <input
                        className="form-input"
                        placeholder="bKash / Gateway App Key"
                        value={st.appKey}
                        onChange={(e) =>
                          setGwState((prev) => ({
                            ...prev,
                            [gw.code]: { ...prev[gw.code], appKey: e.target.value },
                          }))
                        }
                      />
                    </div>
                  </div>

                  <div className="form-group">
                    <label className="form-label">
                      API Secret / Store Password{" "}
                      {st.secretConfigured && (
                        <span className="badge badge-green" style={{ marginLeft: 6 }}>
                          AES-256 এনক্রিপ্টেড সংরক্ষিত
                        </span>
                      )}
                    </label>
                    <input
                      type="password"
                      className="form-input"
                      placeholder={
                        st.secretConfigured
                          ? "•••••••• (পরিবর্তন করতে চাইলে নতুন সিক্রেট লিখুন)"
                          : "নতুন API Secret / Store Password দিন"
                      }
                      value={st.apiSecret}
                      onChange={(e) =>
                        setGwState((prev) => ({
                          ...prev,
                          [gw.code]: { ...prev[gw.code], apiSecret: e.target.value },
                        }))
                      }
                    />
                  </div>

                  <div className="form-group">
                    <label className="form-label">শিক্ষার্থীর জন্য নির্দেশনা</label>
                    <textarea
                      className="form-textarea"
                      rows={2}
                      value={st.instructionsBn}
                      onChange={(e) =>
                        setGwState((prev) => ({
                          ...prev,
                          [gw.code]: { ...prev[gw.code], instructionsBn: e.target.value },
                        }))
                      }
                    />
                  </div>

                  <button
                    type="button"
                    className="btn btn-primary btn-sm"
                    disabled={busyId === `gw-${gw.code}`}
                    onClick={() => saveGateway(gw.code, gw.display_name_bn)}
                  >
                    {busyId === `gw-${gw.code}` ? "সংরক্ষণ হচ্ছে..." : "গেটওয়ে সেটিংস সংরক্ষণ করুন"}
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* TAB: ACCESS CONTROL, LOGIN GATE, FREE/PAID & PRICING */}
      {tab === "monetization" && (
        <div className="grid-2-responsive" style={{ gap: 20 }}>
          <div className="card card-pad">
            <h2 style={{ fontSize: 21, marginBottom: 14 }}>অ্যাক্সেস ও লগইন নিয়ন্ত্রণ</h2>

            {/* Login Gate Switch */}
            <div
              style={{
                padding: 16,
                borderRadius: 12,
                background: requireLogin ? "var(--brand-navy-soft)" : "var(--bg-paper)",
                border: "1px solid var(--border-soft)",
                display: "flex",
                flexWrap: "wrap",
                alignItems: "center",
                justifyContent: "space-between",
                gap: 12,
                marginBottom: 14,
              }}
            >
              <div>
                <strong style={{ display: "flex", alignItems: "center", gap: 6 }}>
                  <Lock size={15} />
                  পড়তে ইউজার আইডি বাধ্যতামূলক: {requireLogin ? "চালু (হ্যাঁ)" : "বন্ধ (সবার জন্য খোলা)"}
                </strong>
                <div style={{ fontSize: 13, color: "var(--ink-secondary)", marginTop: 3 }}>
                  চালু থাকলে পাঠ খোলার আগে শিক্ষার্থী বা অভিভাবককে ফ্রি ইউজার আইডি (`AP-2026-XXXX`) তৈরি/লগইন করতে হবে।
                </div>
              </div>
              <button
                type="button"
                id="toggle-login-gate-btn"
                className={`btn btn-sm ${requireLogin ? "btn-primary" : "btn-secondary"}`}
                onClick={async () => {
                  const next = !requireLogin;
                  setRequireLogin(next);
                  await callAdmin(
                    { action: "update_setting", key: "require_login_to_read", value: String(next) },
                    "toggle-login-gate",
                    next ? "পড়ার জন্য ইউজার আইডি বাধ্যতামূলক করা হয়েছে!" : "লগইন ছাড়াই ফ্রি পড়া চালু করা হয়েছে!"
                  );
                }}
              >
                {requireLogin ? "বন্ধ করুন" : "চালু করুন"}
              </button>
            </div>

            {/* Free vs Paid Paywall Switch */}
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
                <strong>সাবস্ক্রিপশন মোড: {paywallEnabled ? "পেইড পাস চালু" : "সম্পূর্ণ ফ্রি মোড"}</strong>
                <div style={{ fontSize: 13, color: "var(--ink-secondary)", marginTop: 3 }}>
                  {paywallEnabled
                    ? "ফ্রি পাঠ বাদে প্রিমিয়াম পাঠ প্রিপেইড পাসে আনলক হবে।"
                    : "বর্তমানে লগইন করা সব শিক্ষার্থীর জন্য সব পাঠ ফ্রি।"}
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

      {/* TAB: BILLS & PAYMENT VERIFICATION */}
      {tab === "payments" && (
        <div className="card card-pad">
          <h2 style={{ fontSize: 21, marginBottom: 16 }}>সকল বিল, ইনভয়েস ও পেমেন্ট যাচাই</h2>
          {payments.length === 0 ? (
            <p style={{ color: "var(--ink-secondary)" }}>এখনো কোনো বিল তৈরি হয়নি।</p>
          ) : (
            <div style={{ overflowX: "auto" }}>
              <table className="data-table">
                <thead>
                  <tr>
                    <th>ইনভয়েস ও তারিখ</th>
                    <th>শিক্ষার্থী / ইউজার আইডি</th>
                    <th>প্ল্যান ও বিল</th>
                    <th>গেটওয়ে ও TrxID</th>
                    <th>অবস্থা</th>
                    <th>অ্যাকশন</th>
                  </tr>
                </thead>
                <tbody>
                  {payments.map((pay) => (
                    <tr key={pay.id}>
                      <td style={{ whiteSpace: "nowrap" }}>
                        <strong style={{ fontFamily: "monospace" }}>{pay.invoice_no}</strong>
                        <div style={{ fontSize: 12.5, color: "var(--ink-muted)" }}>{formatBnDate(pay.created_at)}</div>
                      </td>
                      <td style={{ whiteSpace: "nowrap" }}>
                        <strong>{pay.user_name}</strong>
                        <div style={{ fontSize: 12.5, color: "var(--brand-emerald)", fontFamily: "monospace" }}>
                          {pay.user_uid}
                        </div>
                        <div style={{ fontSize: 12, color: "var(--ink-muted)" }}>{pay.user_phone}</div>
                      </td>
                      <td style={{ whiteSpace: "nowrap" }}>
                        <div>{pay.plan_name_bn || pay.plan_code}</div>
                        <strong>{formatBdt(pay.amount_bdt)}</strong>
                      </td>
                      <td style={{ whiteSpace: "nowrap" }}>
                        <span style={{ textTransform: "uppercase", fontWeight: 700 }}>{pay.provider}</span>{" "}
                        <span className="badge badge-navy" style={{ fontSize: 11 }}>{pay.gateway_mode}</span>
                        <div style={{ fontFamily: "monospace", fontSize: 12.5 }}>{pay.trx_id}</div>
                      </td>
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
                          {pay.status === "verified" ? "পরিশোধিত" : pay.status === "pending" ? "যাচাই বাকি" : "বাতিল"}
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
                                  "বিল অনুমোদিত ও শিক্ষার্থীর সাবস্ক্রিপশন চালু হয়েছে!"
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

      {/* TAB: OWASP TOP 10 SECURITY & LIVE AUDIT LOGS */}
      {tab === "security" && (
        <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
          <div className="card card-pad">
            <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "space-between", alignItems: "center", gap: 12, marginBottom: 16 }}>
              <div>
                <h2 style={{ fontSize: 21, marginBottom: 4 }}>OWASP Top 10 নিরাপত্তা সুরক্ষা ম্যাট্রিক্স</h2>
                <p style={{ margin: 0, fontSize: 14, color: "var(--ink-secondary)" }}>
                  HTTP সিকিউরিটি হেডার (CSP, HSTS, X-Frame-Options), CSRF/SSRF সুরক্ষা, AES-256-GCM এনক্রিপশন ও ডেটাবেস রেট লিমিটিং সক্রিয় আছে।
                </p>
              </div>
              <button
                type="button"
                className={`btn btn-sm ${rateLimitEnabled ? "btn-primary" : "btn-secondary"}`}
                onClick={async () => {
                  const next = !rateLimitEnabled;
                  setRateLimitEnabled(next);
                  await callAdmin(
                    { action: "update_setting", key: "owasp_rate_limit_enabled", value: String(next) },
                    "toggle-rl",
                    next ? "ব্রুট-ফোর্স রেট লিমিটিং সক্রিয় করা হয়েছে।" : "রেট লিমিটিং সাময়িকভাবে বন্ধ করা হয়েছে।"
                  );
                }}
              >
                <ShieldCheck size={15} />
                <span>রেট লিমিট: {rateLimitEnabled ? "সক্রিয়" : "বন্ধ"}</span>
              </button>
            </div>

            <div className="grid-2-responsive" style={{ gap: 12 }}>
              {owaspControls.map((item) => (
                <div
                  key={item.code}
                  style={{
                    padding: 14,
                    borderRadius: 12,
                    background: "var(--bg-paper)",
                    border: "1px solid var(--border-soft)",
                  }}
                >
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8, marginBottom: 4 }}>
                    <strong style={{ fontSize: 15 }}>
                      {item.code}: {item.name}
                    </strong>
                    <span className="badge badge-green">{item.status}</span>
                  </div>
                  <p style={{ margin: 0, fontSize: 13.5, color: "var(--ink-secondary)" }}>
                    {item.detail_bn}
                  </p>
                </div>
              ))}
            </div>
          </div>

          <div className="card card-pad">
            <h2 style={{ fontSize: 20, marginBottom: 14 }}>লাইভ সিকিউরিটি অডিট লগ (OWASP A09)</h2>
            <div style={{ overflowX: "auto" }}>
              <table className="data-table">
                <thead>
                  <tr>
                    <th>ইভেন্ট</th>
                    <th>ব্যবহারকারী ও IP</th>
                    <th>বিবরণ</th>
                    <th>সময়</th>
                  </tr>
                </thead>
                <tbody>
                  {auditLogs.map((log) => (
                    <tr key={log.id}>
                      <td style={{ whiteSpace: "nowrap" }}>
                        <span
                          className={`badge ${
                            log.severity === "critical"
                              ? "badge-red"
                              : log.severity === "warning"
                              ? "badge-amber"
                              : "badge-green"
                          }`}
                        >
                          {log.event_type}
                        </span>
                      </td>
                      <td style={{ whiteSpace: "nowrap" }}>
                        <div>{log.actor_label || "System"}</div>
                        <div style={{ fontFamily: "monospace", fontSize: 12, color: "var(--ink-muted)" }}>
                          {log.ip_address}
                        </div>
                      </td>
                      <td style={{ minWidth: 220 }}>{log.details_bn}</td>
                      <td style={{ whiteSpace: "nowrap", fontSize: 13, color: "var(--ink-muted)" }}>
                        {formatBnDate(log.created_at)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* TAB: TEACHER LECTURE SERIES & SITE YOUTUBE CHANNEL CONTROL */}
      {tab === "videos" && (
        <div style={{ display: "flex", flexDirection: "column", gap: 22 }}>
          <div className="grid-2-responsive" style={{ gap: 20 }}>
            {/* Site YouTube Channel Auto-Upload Setup */}
            <div className="card card-pad">
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8, marginBottom: 10, flexWrap: "wrap" }}>
                <h2 style={{ fontSize: 20 }}>সাইটের নিজস্ব YouTube চ্যানেল সংযোগ</h2>
                <span className={`badge ${ytSecretSaved && ytTokenSaved ? "badge-green" : "badge-amber"}`}>
                  {ytSecretSaved && ytTokenSaved ? "চ্যানেল কানেক্টেড (Unlisted)" : "সেটআপ বাকি"}
                </span>
              </div>
              <p style={{ fontSize: 13.5, color: "var(--ink-secondary)", marginBottom: 14 }}>
                শিক্ষকেরা ডিরেক্ট ভিডিও আপলোড করলে তা স্বয়ংক্রিয়ভাবে আপনার সাইটের YouTube চ্যানেলে <strong>Unlisted</strong> হয়ে আপলোড হবে (YouTube Data API v3) এবং কেবল আলোকপাঠের লগইন করা শিক্ষার্থীরাই দেখতে পারবে।
              </p>

              <div className="grid-2-responsive">
                <div className="form-group">
                  <label className="form-label">চ্যানেলের নাম</label>
                  <input className="form-input" value={ytChannelName} onChange={(e) => setYtChannelName(e.target.value)} />
                </div>
                <div className="form-group">
                  <label className="form-label">ডিফল্ট প্রাইভেসি</label>
                  <select className="form-select" value={ytPrivacy} onChange={(e) => setYtPrivacy(e.target.value as "unlisted" | "private")}>
                    <option value="unlisted">Unlisted (বাইরের কেউ খুঁজে পাবে না + এম্বেড চলবে)</option>
                    <option value="private">Private</option>
                  </select>
                </div>
              </div>

              <div className="form-group">
                <label className="form-label">Google OAuth Client ID</label>
                <input
                  className="form-input"
                  placeholder="xxxx.apps.googleusercontent.com"
                  value={ytClientId}
                  onChange={(e) => setYtClientId(e.target.value)}
                />
              </div>

              <div className="grid-2-responsive">
                <div className="form-group">
                  <label className="form-label">
                    OAuth Client Secret {ytSecretSaved && <span className="badge badge-green">সংরক্ষিত</span>}
                  </label>
                  <input
                    type="password"
                    className="form-input"
                    placeholder={ytSecretSaved ? "•••••••• (AES-256)" : "Google Client Secret"}
                    value={ytClientSecret}
                    onChange={(e) => setYtClientSecret(e.target.value)}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">
                    YouTube Refresh Token {ytTokenSaved && <span className="badge badge-green">সংরক্ষিত</span>}
                  </label>
                  <input
                    type="password"
                    className="form-input"
                    placeholder={ytTokenSaved ? "•••••••• (AES-256)" : "YouTube OAuth Refresh Token"}
                    value={ytRefreshToken}
                    onChange={(e) => setYtRefreshToken(e.target.value)}
                  />
                </div>
              </div>

              <button
                type="button"
                id="save-youtube-channel-btn"
                className="btn btn-primary btn-sm"
                disabled={busyId === "save-yt"}
                onClick={async () => {
                  const ok = await callAdmin(
                    {
                      action: "update_youtube_channel",
                      channelName: ytChannelName,
                      clientId: ytClientId,
                      clientSecret: ytClientSecret,
                      refreshToken: ytRefreshToken,
                      privacyStatus: ytPrivacy,
                    },
                    "save-yt",
                    "সাইটের YouTube চ্যানেল সেটিংস AES-256 এনক্রিপ্ট করে সংরক্ষণ হয়েছে!"
                  );
                  if (ok) {
                    if (ytClientSecret) {
                      setYtSecretSaved(true);
                      setYtClientSecret("");
                    }
                    if (ytRefreshToken) {
                      setYtTokenSaved(true);
                      setYtRefreshToken("");
                    }
                  }
                }}
              >
                {busyId === "save-yt" ? "সংরক্ষণ হচ্ছে..." : "YouTube চ্যানেল সংরক্ষণ করুন"}
              </button>
            </div>

            {/* Direct Publish Official Teacher Lecture Series */}
            <form
              className="card card-pad"
              onSubmit={async (e) => {
                e.preventDefault();
                const ok = await callAdmin(
                  {
                    action: "create_teacher_lecture",
                    lessonId: lecLessonId,
                    authorName: lecAuthor,
                    teacherInstitution: lecInst,
                    seriesNameBn: lecSeries,
                    episodeNumber: lecEp,
                    titleBn: lecTitle,
                    videoUrl: lecUrl,
                    scriptSummaryBn: lecSummary,
                  },
                  "pub-lec",
                  "শিক্ষকের লেকচার পর্বটি সরাসরি প্রকাশিত হয়েছে!"
                );
                if (ok) {
                  setLecTitle("");
                  setLecUrl("");
                  setLecSummary("");
                }
              }}
            >
              <h2 style={{ fontSize: 20, marginBottom: 12, display: "flex", alignItems: "center", gap: 8 }}>
                <PlusCircle size={19} color="#C85A24" />
                <span>অ্যাডমিন থেকে শিক্ষকের লেকচার যুক্ত করুন</span>
              </h2>

              <div className="form-group">
                <label className="form-label">সংশ্লিষ্ট পাঠ বাছাই</label>
                <select className="form-select" value={lecLessonId} onChange={(e) => setLecLessonId(Number(e.target.value))}>
                  {lessons.map((l) => (
                    <option key={l.id} value={l.id}>
                      {l.grade_name_bn} — {l.title_bn}
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid-2-responsive">
                <div className="form-group">
                  <label className="form-label">শিক্ষকের নাম *</label>
                  <input className="form-input" required placeholder="যেমন: নুসরাত জাহান" value={lecAuthor} onChange={(e) => setLecAuthor(e.target.value)} />
                </div>
                <div className="form-group">
                  <label className="form-label">প্রতিষ্ঠান</label>
                  <input className="form-input" placeholder="স্কুল/কলেজের নাম" value={lecInst} onChange={(e) => setLecInst(e.target.value)} />
                </div>
              </div>

              <div className="grid-2-responsive">
                <div className="form-group">
                  <label className="form-label">লেকচার সিরিজের নাম *</label>
                  <input className="form-input" required placeholder="যেমন: চল তড়িৎ পূর্ণাঙ্গ সিরিজ" value={lecSeries} onChange={(e) => setLecSeries(e.target.value)} />
                </div>
                <div className="form-group">
                  <label className="form-label">পর্ব নম্বর</label>
                  <input type="number" min={1} className="form-input" value={lecEp} onChange={(e) => setLecEp(Number(e.target.value))} />
                </div>
              </div>

              <div className="form-group">
                <label className="form-label">পর্বের শিরোনাম *</label>
                <input className="form-input" required placeholder="পর্বের নাম..." value={lecTitle} onChange={(e) => setLecTitle(e.target.value)} />
              </div>

              <div className="form-group">
                <label className="form-label">YouTube Unlisted/Public লিংক *</label>
                <input className="form-input" required placeholder="https://www.youtube.com/watch?v=..." value={lecUrl} onChange={(e) => setLecUrl(e.target.value)} />
              </div>

              <div className="form-group">
                <label className="form-label">সংক্ষিপ্ত বিবরণ</label>
                <input className="form-input" placeholder="লেকচারের আলোচ্য বিষয়..." value={lecSummary} onChange={(e) => setLecSummary(e.target.value)} />
              </div>

              <button type="submit" className="btn btn-amber btn-sm" disabled={busyId === "pub-lec"}>
                {busyId === "pub-lec" ? "প্রকাশ হচ্ছে..." : "লেকচার প্রকাশ করুন (অটো-অনুমোদিত)"}
              </button>
            </form>
          </div>

          <div className="card card-pad">
            <h2 style={{ fontSize: 21, marginBottom: 16 }}>শিক্ষকদের জমাকৃত লেকচার সিরিজ মডারেশন</h2>
            <div style={{ overflowX: "auto" }}>
              <table className="data-table">
                <thead>
                  <tr>
                    <th>সিরিজ, পর্ব ও শিরোনাম</th>
                    <th>শিক্ষক ও মাধ্যম</th>
                    <th>অবস্থা</th>
                    <th>অ্যাকশন</th>
                  </tr>
                </thead>
                <tbody>
                  {videos.map((v) => (
                    <tr key={v.id}>
                      <td style={{ minWidth: 220 }}>
                        <div style={{ display: "flex", gap: 6, flexWrap: "wrap", marginBottom: 4 }}>
                          <span className="badge badge-amber">পর্ব {toBn(v.episode_number ?? 1)}</span>
                          {v.series_name_bn && (
                            <span style={{ fontSize: 12.5, fontWeight: 700, color: "var(--brand-emerald)" }}>
                              {v.series_name_bn}
                            </span>
                          )}
                        </div>
                        <strong>{v.title_bn}</strong>
                        <div style={{ fontSize: 12.5, color: "var(--ink-muted)" }}>
                          {v.grade_name_bn ? `${v.grade_name_bn} · ${v.book_title_bn}` : "সাধারণ পাঠ"}
                        </div>
                      </td>
                      <td style={{ whiteSpace: "nowrap" }}>
                        <div><strong>{v.author_name}</strong></div>
                        <div style={{ fontSize: 12.5, color: "var(--ink-muted)" }}>
                          {v.author_role}{v.teacher_institution ? ` · ${v.teacher_institution}` : ""}
                        </div>
                        <div style={{ fontSize: 12, color: "var(--ink-muted)" }}>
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
                              onClick={() =>
                                callAdmin(
                                  { action: "moderate_video", videoId: v.id, status: "approved" },
                                  `vid-ok-${v.id}`,
                                  "লেকচার ভিডিওটি অনুমোদিত হয়েছে!"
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
                              onClick={() =>
                                callAdmin(
                                  { action: "moderate_video", videoId: v.id, status: "rejected" },
                                  `vid-no-${v.id}`,
                                  "লেকচার ভিডিওটি বাতিল করা হয়েছে।"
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
        </div>
      )}

      {/* TAB: BOOKS & LESSONS CMS */}
      {tab === "content" && (
        <div style={{ display: "flex", flexDirection: "column", gap: 22 }}>
          <div className="grid-2-responsive" style={{ gap: 20 }}>
            <form onSubmit={handleCreateBook} className="card card-pad">
              <h2 style={{ fontSize: 20, marginBottom: 14, display: "flex", alignItems: "center", gap: 8 }}>
                <PlusCircle size={19} color="#0F6E56" />
                <span>নতুন পাঠ্যবই যোগ করুন</span>
              </h2>
              <div className="grid-2-responsive">
                <div className="form-group">
                  <label className="form-label">শ্রেণি *</label>
                  <select className="form-select" value={newBookGradeId} onChange={(e) => setNewBookGradeId(Number(e.target.value))}>
                    {grades.map((g) => (
                      <option key={g.id} value={g.id}>{g.name_bn}</option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">মাধ্যম</label>
                  <select className="form-select" value={newBookStream} onChange={(e) => setNewBookStream(e.target.value)}>
                    <option value="general">সাধারণ বাংলা মাধ্যম</option>
                    <option value="technical">কারিগরি স্তর</option>
                    <option value="english_version">English Version</option>
                  </select>
                </div>
              </div>
              <div className="grid-2-responsive">
                <div className="form-group">
                  <label className="form-label">বইয়ের নাম *</label>
                  <input className="form-input" required value={newBookTitle} onChange={(e) => setNewBookTitle(e.target.value)} placeholder="যেমন: তথ্য ও যোগাযোগ প্রযুক্তি" />
                </div>
                <div className="form-group">
                  <label className="form-label">বিষয় *</label>
                  <input className="form-input" required value={newBookSubject} onChange={(e) => setNewBookSubject(e.target.value)} placeholder="যেমন: আইসিটি" />
                </div>
              </div>
              <div className="form-group">
                <label className="form-label">প্রচ্ছদের রঙ ও বিবরণ</label>
                <div style={{ display: "flex", gap: 10, marginBottom: 8 }}>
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
                <input className="form-input" value={newBookDesc} onChange={(e) => setNewBookDesc(e.target.value)} placeholder="সংক্ষিপ্ত বিবরণ..." />
              </div>
              <button type="submit" className="btn btn-primary btn-sm" disabled={busyId === "create-book"}>
                {busyId === "create-book" ? "যুক্ত হচ্ছে..." : "নতুন বই ডেটাবেসে যুক্ত করুন"}
              </button>
            </form>

            <form onSubmit={handleCreateLesson} className="card card-pad">
              <h2 style={{ fontSize: 20, marginBottom: 14, display: "flex", alignItems: "center", gap: 8 }}>
                <PlusCircle size={19} color="#C85A24" />
                <span>নতুন ইন্টারঅ্যাকটিভ পাঠ যোগ করুন</span>
              </h2>
              <div className="form-group">
                <label className="form-label">পাঠ্যবই *</label>
                <select className="form-select" value={newLessonBookId} onChange={(e) => setNewLessonBookId(Number(e.target.value))}>
                  {books.map((b) => (
                    <option key={b.id} value={b.id}>{b.grade_name_bn} — {b.title_bn}</option>
                  ))}
                </select>
              </div>
              <div className="grid-2-responsive">
                <div className="form-group">
                  <label className="form-label">অধ্যায় নম্বর</label>
                  <input type="number" min={1} max={30} className="form-input" value={newChapterNum} onChange={(e) => setNewChapterNum(Number(e.target.value))} />
                </div>
                <div className="form-group">
                  <label className="form-label">অধ্যায়ের নাম *</label>
                  <input className="form-input" required value={newChapterTitle} onChange={(e) => setNewChapterTitle(e.target.value)} placeholder="যেমন: অধ্যায় ২: গতি" />
                </div>
              </div>
              <div className="form-group">
                <label className="form-label">পাঠের শিরোনাম *</label>
                <input className="form-input" required value={newLessonTitle} onChange={(e) => setNewLessonTitle(e.target.value)} placeholder="যেমন: নিউটনের গতির দ্বিতীয় সূত্র" />
              </div>
              <div className="grid-2-responsive">
                <div className="form-group">
                  <label className="form-label">৩ডি মডেল</label>
                  <select className="form-select" value={newLessonModel} onChange={(e) => setNewLessonModel(e.target.value)}>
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
                  <label className="form-label">অ্যাক্সেস</label>
                  <select className="form-select" value={newLessonFree ? "free" : "pro"} onChange={(e) => setNewLessonFree(e.target.value === "free")}>
                    <option value="free">ফ্রি পাঠ</option>
                    <option value="pro">প্রিমিয়াম পাঠ</option>
                  </select>
                </div>
              </div>
              <div className="form-group">
                <label className="form-label">সংক্ষিপ্ত বিবরণ</label>
                <input className="form-input" value={newLessonSummary} onChange={(e) => setNewLessonSummary(e.target.value)} placeholder="পাঠের মূল কথা..." />
              </div>
              <button type="submit" className="btn btn-amber btn-sm" disabled={busyId === "create-lesson"}>
                {busyId === "create-lesson" ? "তৈরি হচ্ছে..." : "নতুন পাঠ তৈরি ও প্রকাশ করুন"}
              </button>
            </form>
          </div>

          <div className="card card-pad">
            <h2 style={{ fontSize: 20, marginBottom: 14 }}>সকল ইন্টারঅ্যাকটিভ পাঠ ({toBn(lessons.length)}টি)</h2>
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

      {/* TAB: USERS & SUBSCRIPTIONS */}
      {tab === "users" && (
        <div className="card card-pad">
          <h2 style={{ fontSize: 21, marginBottom: 16 }}>শিক্ষার্থী, অভিভাবক ও ইউজার আইডি ব্যবস্থাপনা</h2>
          <div style={{ overflowX: "auto" }}>
            <table className="data-table">
              <thead>
                <tr>
                  <th>ইউজার আইডি ও নাম</th>
                  <th>সম্পন্ন পাঠ</th>
                  <th>রোল ও প্ল্যান</th>
                  <th>ম্যানুয়াল আপডেট</th>
                </tr>
              </thead>
              <tbody>
                {users.map((u) => (
                  <tr key={u.id}>
                    <td style={{ whiteSpace: "nowrap" }}>
                      <span style={{ fontFamily: "monospace", fontSize: 12.5, color: "var(--brand-emerald)", fontWeight: 700 }}>
                        {u.user_uid}
                      </span>
                      <div><strong>{u.name}</strong></div>
                      <div style={{ fontSize: 12.5, color: "var(--ink-muted)" }}>{u.phone}</div>
                    </td>
                    <td>{toBn(u.completed_lessons)}টি</td>
                    <td style={{ whiteSpace: "nowrap" }}>
                      <span className={`badge ${u.role === "admin" ? "badge-navy" : "badge-green"}`}>
                        {u.role === "admin" ? "অ্যাডমিন" : u.role === "parent" ? "অভিভাবক" : u.role === "teacher" ? "শিক্ষক" : "শিক্ষার্থী"}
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
