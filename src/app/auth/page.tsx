"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";
import { IdCard, LogIn, ShieldCheck, UserPlus } from "lucide-react";

function AuthFormInner() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const nextPath = searchParams.get("next");
  const initialMode = searchParams.get("mode") === "register" ? "register" : "login";

  const [mode, setMode] = useState<"login" | "register">(initialMode);
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [gradeSlug, setGradeSlug] = useState("class-9-10");
  const [role, setRole] = useState<"student" | "parent" | "teacher">("student");
  const [guardianName, setGuardianName] = useState("");
  const [institutionName, setInstitutionName] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const safeNext =
    nextPath && nextPath.startsWith("/") && !nextPath.startsWith("//")
      ? nextPath
      : null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const endpoint = mode === "login" ? "/api/auth/login" : "/api/auth/register";
      const payload =
        mode === "login"
          ? { phone, password }
          : {
              name,
              phone,
              password,
              grade_slug: gradeSlug,
              role,
              guardian_name: guardianName,
              institution_name: institutionName,
            };

      const res = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "সমস্যা হয়েছে।");
      } else {
        const dest =
          safeNext || (data.user?.role === "admin" ? "/admin" : "/dashboard");
        router.push(dest);
        router.refresh();
      }
    } catch {
      setError("নেটওয়ার্ক সমস্যা হয়েছে।");
    } finally {
      setLoading(false);
    }
  };

  const quickFill = (p: string, pw: string) => {
    setMode("login");
    setPhone(p);
    setPassword(pw);
    setError(null);
  };

  return (
    <section className="section" style={{ paddingTop: 40 }}>
      <div className="container" style={{ maxWidth: 520 }}>
        <div className="card card-pad" style={{ padding: 28 }}>
          <div style={{ textAlign: "center", marginBottom: 20 }}>
            <span className="badge badge-green" style={{ marginBottom: 10 }}>
              <IdCard size={13} />
              <span>ইউনিক ইউজার আইডি ও নিরাপদ বিলিং</span>
            </span>
            <h1 style={{ fontSize: 27, marginBottom: 6 }}>
              {mode === "login"
                ? "শিক্ষার্থী / অভিভাবক লগইন"
                : "নতুন ইউজার আইডি তৈরি করুন"}
            </h1>
            <p style={{ margin: 0, fontSize: 14.5, color: "var(--ink-secondary)" }}>
              {mode === "login"
                ? "আপনার মোবাইল নম্বর অথবা ইউজার আইডি (AP-2026-XXXX) দিয়ে প্রবেশ করুন।"
                : "অ্যাকাউন্ট খুললেই পাবেন ইউনিক ইউজার আইডি (AP-2026-XXXX), সব পাঠের অগ্রগতি এবং বিলের রসিদ।"}
            </p>
          </div>

          <div
            className="stream-tabs"
            style={{ width: "100%", display: "grid", gridTemplateColumns: "1fr 1fr", marginBottom: 20 }}
          >
            <button
              type="button"
              className={`stream-tab ${mode === "login" ? "active" : ""}`}
              onClick={() => {
                setMode("login");
                setError(null);
              }}
            >
              লগইন করুন
            </button>
            <button
              type="button"
              className={`stream-tab ${mode === "register" ? "active" : ""}`}
              onClick={() => {
                setMode("register");
                setError(null);
              }}
            >
              নতুন ইউজার আইডি
            </button>
          </div>

          <form onSubmit={handleSubmit}>
            {mode === "register" && (
              <>
                <div className="form-group">
                  <label className="form-label">অ্যাকাউন্টের ধরন *</label>
                  <div className="grid-3-responsive">
                    {[
                      { id: "student", label: "শিক্ষার্থী" },
                      { id: "parent", label: "অভিভাবক" },
                      { id: "teacher", label: "শিক্ষক" },
                    ].map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => setRole(opt.id as typeof role)}
                        className="quiz-option"
                        style={{
                          justifyContent: "center",
                          padding: "10px 8px",
                          borderColor: role === opt.id ? "var(--brand-emerald)" : undefined,
                          background: role === opt.id ? "var(--brand-emerald-soft)" : undefined,
                          fontWeight: role === opt.id ? 700 : 500,
                        }}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="form-group">
                  <label className="form-label">
                    {role === "parent" ? "অভিভাবকের পূর্ণ নাম *" : "শিক্ষার্থীর পূর্ণ নাম *"}
                  </label>
                  <input
                    className="form-input"
                    required
                    placeholder={role === "parent" ? "যেমন: মোঃ রফিকুল ইসলাম" : "যেমন: মায়া আক্তার"}
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                  />
                </div>
              </>
            )}

            <div className="form-group">
              <label className="form-label">
                {mode === "login" ? "মোবাইল নম্বর বা ইউজার আইডি *" : "বাংলাদেশি মোবাইল নম্বর *"}
              </label>
              <input
                className="form-input"
                required
                placeholder={mode === "login" ? "017XXXXXXXX অথবা AP-2026-1002" : "017XXXXXXXX"}
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
              />
            </div>

            <div className="form-group">
              <label className="form-label">পাসওয়ার্ড *</label>
              <input
                type="password"
                className="form-input"
                required
                minLength={6}
                placeholder="কমপক্ষে ৬ অক্ষরের নিরাপদ পাসওয়ার্ড"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
            </div>

            {mode === "register" && (
              <>
                <div className="grid-2-responsive">
                  <div className="form-group">
                    <label className="form-label">
                      {role === "parent" ? "সন্তানের শ্রেণি" : "শ্রেণি"}
                    </label>
                    <select className="form-select" value={gradeSlug} onChange={(e) => setGradeSlug(e.target.value)}>
                      <option value="class-1">প্রথম শ্রেণি</option>
                      <option value="class-2">দ্বিতীয় শ্রেণি</option>
                      <option value="class-3">তৃতীয় শ্রেণি</option>
                      <option value="class-4">চতুর্থ শ্রেণি</option>
                      <option value="class-5">পঞ্চম শ্রেণি</option>
                      <option value="class-6">ষষ্ঠ শ্রেণি</option>
                      <option value="class-7">সপ্তম শ্রেণি</option>
                      <option value="class-8">অষ্টম শ্রেণি</option>
                      <option value="class-9-10">নবম-দশম শ্রেণি</option>
                      <option value="class-11-12">একাদশ-দ্বাদশ শ্রেণি</option>
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label">
                      {role === "parent" ? "সন্তানের নাম (ঐচ্ছিক)" : "অভিভাবকের নাম (ঐচ্ছিক)"}
                    </label>
                    <input
                      className="form-input"
                      placeholder={role === "parent" ? "সন্তানের নাম" : "বাবা / মায়ের নাম"}
                      value={guardianName}
                      onChange={(e) => setGuardianName(e.target.value)}
                    />
                  </div>
                </div>

                <div className="form-group">
                  <label className="form-label">স্কুল / কলেজের নাম (ঐচ্ছিক)</label>
                  <input
                    className="form-input"
                    placeholder="যেমন: রাজশাহী সরকারি উচ্চ বিদ্যালয়"
                    value={institutionName}
                    onChange={(e) => setInstitutionName(e.target.value)}
                  />
                </div>
              </>
            )}

            {error && (
              <div style={{ padding: "10px 14px", borderRadius: 10, background: "#fdeceb", color: "#9e271b", fontSize: 14, fontWeight: 600, marginBottom: 14 }}>
                {error}
              </div>
            )}

            <button type="submit" className="btn btn-primary" disabled={loading} style={{ width: "100%" }}>
              {mode === "login" ? <LogIn size={16} /> : <UserPlus size={16} />}
              <span>
                {loading
                  ? "অপেক্ষা করুন..."
                  : mode === "login"
                  ? "লগইন করুন"
                  : "ফ্রি ইউজার আইডি তৈরি করুন"}
              </span>
            </button>
          </form>

          <div
            style={{
              marginTop: 22,
              paddingTop: 18,
              borderTop: "1px solid var(--border-soft)",
            }}
          >
            <div style={{ fontSize: 13, fontWeight: 700, color: "var(--ink-muted)", marginBottom: 10 }}>
              দ্রুত পরীক্ষার জন্য ডেমো অ্যাকাউন্ট:
            </div>
            <div className="grid-2-responsive" style={{ gap: 8 }}>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() => quickFill("01711111111", "student1234")}
              >
                শিক্ষার্থী ডেমো
              </button>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() => quickFill("01700000000", "admin1234")}
              >
                <ShieldCheck size={14} color="#0F6E56" />
                <span>অ্যাডমিন ডেমো</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

export default function AuthPage() {
  return (
    <Suspense fallback={<div className="container" style={{ padding: 48 }}>লোড হচ্ছে...</div>}>
      <AuthFormInner />
    </Suspense>
  );
}
