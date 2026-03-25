"use client";

import { useState } from "react";
import Link from "next/link";
import { GraduationCap, Eye, EyeOff, Loader2 } from "lucide-react";

const DEMO_ACCOUNTS = [
  { label: "관리자", email: "admin@parnas.co.kr", pw: "Parnas2026!", badgeColor: "#fee2e2", textColor: "#b91c1c" },
  { label: "HRD 매니저", email: "hrd@parnas.co.kr", pw: "Parnas2026!", badgeColor: "#dbeafe", textColor: "#1d4ed8" },
  { label: "일반 직원", email: "user@parnas.co.kr", pw: "Parnas2026!", badgeColor: "#dcfce7", textColor: "#15803d" },
];

export default function LoginPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [showPw, setShowPw] = useState(false);

  async function doLogin(loginEmail: string, loginPassword: string) {
    setError("");
    setLoading(true);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: loginEmail, password: loginPassword }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "로그인에 실패했습니다.");
        return;
      }
      window.location.href = data.user.role === "general" ? "/my-trainings" : "/dashboard";
    } catch {
      setError("로그인 중 오류가 발생했습니다.");
    } finally {
      setLoading(false);
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    await doLogin(email, password);
  }

  async function handleDemo(demoEmail: string, demoPw: string) {
    setEmail(demoEmail);
    setPassword(demoPw);
    await doLogin(demoEmail, demoPw);
  }

  return (
    <div style={{ minHeight: "100vh", background: "linear-gradient(135deg, #0f172a 0%, #1e3a8a 100%)", display: "flex", alignItems: "center", justifyContent: "center", padding: 16 }}>
      <div style={{ width: "100%", maxWidth: 440 }}>
        {/* Header */}
        <div style={{ textAlign: "center", marginBottom: 32 }}>
          <div style={{ display: "inline-flex", alignItems: "center", justifyContent: "center", width: 56, height: 56, background: "#2563eb", borderRadius: 16, marginBottom: 16 }}>
            <GraduationCap style={{ width: 32, height: 32, color: "white" }} />
          </div>
          <h1 style={{ fontSize: 24, fontWeight: "bold", color: "white", margin: 0 }}>HRD 교육관리 시스템</h1>
          <p style={{ color: "#94a3b8", fontSize: 14, marginTop: 4 }}>파르나스호텔 인재육성팀</p>
        </div>

        {/* Card */}
        <div style={{ background: "white", borderRadius: 16, boxShadow: "0 25px 50px rgba(0,0,0,0.4)", padding: 32 }}>
          <h2 style={{ fontSize: 20, fontWeight: "bold", color: "#111827", marginBottom: 24, marginTop: 0 }}>로그인</h2>

          <form onSubmit={handleSubmit}>
            <div style={{ marginBottom: 16 }}>
              <label style={{ display: "block", fontSize: 14, fontWeight: 500, color: "#374151", marginBottom: 4 }}>이메일</label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="이메일 주소 입력"
                required
                style={{ width: "100%", borderRadius: 8, border: "1px solid #d1d5db", padding: "10px 16px", fontSize: 14, outline: "none", boxSizing: "border-box" }}
              />
            </div>

            <div style={{ marginBottom: 16 }}>
              <label style={{ display: "block", fontSize: 14, fontWeight: 500, color: "#374151", marginBottom: 4 }}>비밀번호</label>
              <div style={{ position: "relative" }}>
                <input
                  type={showPw ? "text" : "password"}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="비밀번호 입력"
                  required
                  style={{ width: "100%", borderRadius: 8, border: "1px solid #d1d5db", padding: "10px 40px 10px 16px", fontSize: 14, outline: "none", boxSizing: "border-box" }}
                />
                <button
                  type="button"
                  onClick={() => setShowPw(!showPw)}
                  style={{ position: "absolute", right: 12, top: "50%", transform: "translateY(-50%)", background: "none", border: "none", cursor: "pointer", color: "#9ca3af", padding: 0 }}
                >
                  {showPw ? <EyeOff style={{ width: 16, height: 16 }} /> : <Eye style={{ width: 16, height: 16 }} />}
                </button>
              </div>
            </div>

            {error && (
              <div style={{ background: "#fef2f2", border: "1px solid #fecaca", borderRadius: 8, padding: 12, fontSize: 14, color: "#b91c1c", marginBottom: 16 }}>
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              style={{ width: "100%", borderRadius: 8, background: loading ? "#93c5fd" : "#2563eb", color: "white", padding: "10px 0", fontWeight: 600, fontSize: 15, border: "none", cursor: loading ? "not-allowed" : "pointer", display: "flex", alignItems: "center", justifyContent: "center", gap: 8 }}
            >
              {loading ? <><Loader2 style={{ width: 16, height: 16, animation: "spin 1s linear infinite" }} />로그인 중...</> : "로그인"}
            </button>
          </form>

          <div style={{ marginTop: 16, textAlign: "center" }}>
            <span style={{ fontSize: 14, color: "#6b7280" }}>계정이 없으신가요? </span>
            <Link href="/register" style={{ fontSize: 14, color: "#2563eb", fontWeight: 500, textDecoration: "none" }}>회원가입</Link>
          </div>

          {/* Demo accounts */}
          <div style={{ marginTop: 24, padding: 16, background: "#f9fafb", borderRadius: 12 }}>
            <p style={{ fontSize: 12, fontWeight: 500, color: "#6b7280", marginBottom: 8, marginTop: 0 }}>데모 계정 (클릭하면 자동 로그인)</p>
            <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
              {DEMO_ACCOUNTS.map((acc) => (
                <button
                  key={acc.email}
                  type="button"
                  onClick={() => handleDemo(acc.email, acc.pw)}
                  disabled={loading}
                  style={{ display: "flex", alignItems: "center", justifyContent: "space-between", borderRadius: 8, padding: "8px 12px", background: "white", border: "1px solid #e5e7eb", cursor: loading ? "not-allowed" : "pointer", opacity: loading ? 0.6 : 1 }}
                >
                  <span style={{ fontSize: 12, color: "#374151" }}>{acc.email}</span>
                  <span style={{ fontSize: 11, padding: "2px 8px", borderRadius: 9999, fontWeight: 500, background: acc.badgeColor, color: acc.textColor }}>{acc.label}</span>
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
      <style>{`@keyframes spin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }`}</style>
    </div>
  );
}
