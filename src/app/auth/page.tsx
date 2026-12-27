"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { LogIn, ShieldCheck, UserPlus } from "lucide-react";

export default function AuthPage() {
  const router = useRouter();
  const [mode, setMode] = useState<"login" | "register">("login");
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [gradeSlug, setGradeSlug] = useState("class-9-10");
  const [role, setRole] = useState("student");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const endpoint = mode === "login" ? "/api/auth/login" : "/api/auth/register";
      const payload =
        mode === "login"
          ? { phone, password }
          : { name, phone, password, grade_slug: gradeSlug, role };

      const res = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "সমস্যা হয়েছে।");
      } else {
        router.push(data.user?.role === "admin" ? "/admin" : "/dashboard");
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
    <section className="section" style={{ paddingTop: 48 }}>
      <div className="container" style={{ maxWidth: 480 }}>
        <div className="card card-pad" style={{ padding: 32 }}>
          <div style={{ textAlign: "center", marginBottom: 22 }}>
            <h1 style={{ fontSize: 28, marginBottom: 6 }}>
              {mode === "login" ? "আলোকপাঠে স্বাগতম" : "নতুন ফ্রি অ্যাকাউন্ট খুলো"}
            </h1>
            <p style={{ margin: 0, fontSize: 14.5, color: "var(--ink-secondary)" }}>
              তোমার শেখার অগ্রগতি, কুইজ স্কোর ও প্রিপেইড পাস সংরক্ষণ করতে মোবাইল নম্বর দিয়ে যুক্ত হও।
            </p>
          </div>

          <div className="stream-tabs" style={{ width: "100%", display: "grid", gridTemplateColumns: "1fr 1fr", marginBottom: 20 }}>
            <button
              type="button"
              className={`stream-tab ${mode === "login" ? "active" : ""}`}
              onClick={() => {
                setMode("login");
                setError(null);
              }}
            >
              লগইন করো
            </button>
            <button
              type="button"
              className={`stream-tab ${mode === "register" ? "active" : ""}`}
              onClick={() => {
                setMode("register");
                setError(null);
              }}
            >
              নতুন অ্যাকাউন্ট
            </button>
          </div>

          <form onSubmit={handleSubmit}>
            {mode === "register" && (
              <div className="form-group">
                <label className="form-label">তোমার পূর্ণ নাম</label>
                <input
                  className="form-input"
                  required
                  placeholder="যেমন: মায়া আক্তার"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                />
              </div>
            )}

            <div className="form-group">
              <label className="form-label">বাংলাদেশি মোবাইল নম্বর</label>
              <input
                className="form-input"
                required
                placeholder="017XXXXXXXX"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
              />
            </div>

            <div className="form-group">
              <label className="form-label">পাসওয়ার্ড</label>
              <input
                type="password"
                className="form-input"
                required
                placeholder="কমপক্ষে ৬ অক্ষর"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
            </div>

            {mode === "register" && (
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
                <div className="form-group">
                  <label className="form-label">শ্রেণি</label>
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
                  <label className="form-label">পরিচয়</label>
                  <select className="form-select" value={role} onChange={(e) => setRole(e.target.value)}>
                    <option value="student">শিক্ষার্থী</option>
                    <option value="teacher">শিক্ষক / অভিভাবক</option>
                  </select>
                </div>
              </div>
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
                  ? "অপেক্ষা করো..."
                  : mode === "login"
                  ? "লগইন করো"
                  : "ফ্রি অ্যাকাউন্ট তৈরি করো"}
              </span>
            </button>
          </form>

          {/* Demo Accounts Box */}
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
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}>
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
