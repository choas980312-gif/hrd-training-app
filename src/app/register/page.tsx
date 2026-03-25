"use client";

import { useState } from "react";
import Link from "next/link";
import { GraduationCap, Eye, EyeOff, Loader2, CheckCircle } from "lucide-react";

const DEPARTMENTS = [
  "인재육성팀", "인사팀", "총무팀", "재경부문", "객실운영팀",
  "F&B부", "마케팅팀", "DX전략팀", "IT팀", "법무팀", "영업회계팀", "경영지원본부", "기타",
];

export default function RegisterPage() {
  const [form, setForm] = useState({ email: "", password: "", confirmPassword: "", name: "", department: "" });
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [showPw, setShowPw] = useState(false);
  const [success, setSuccess] = useState(false);
  const [registeredRole, setRegisteredRole] = useState("");

  const pw = form.password;
  const pwChecks = {
    length: pw.length >= 8,
    letter: /[a-zA-Z]/.test(pw),
    number: /[0-9]/.test(pw),
    special: /[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?]/.test(pw),
  };
  const pwValid = Object.values(pwChecks).every(Boolean);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    if (!pwValid) { setError("비밀번호 조건을 모두 만족해야 합니다."); return; }
    if (form.password !== form.confirmPassword) { setError("비밀번호가 일치하지 않습니다."); return; }
    if (!form.department) { setError("소속 부서를 선택해주세요."); return; }
    setLoading(true);
    try {
      const res = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: form.email, password: form.password, name: form.name, department: form.department }),
      });
      const data = await res.json();
      if (!res.ok) { setError(data.error); return; }
      setRegisteredRole(data.user.role);
      setSuccess(true);
      // 2초 후 자동 이동
      setTimeout(() => {
        window.location.href = data.user.role === "general" ? "/my-trainings" : "/dashboard";
      }, 2000);
    } catch {
      setError("회원가입 중 오류가 발생했습니다.");
    } finally {
      setLoading(false);
    }
  }

  if (success) {
    return (
      <div style={{ minHeight: "100vh", background: "linear-gradient(135deg, #0f172a 0%, #1e3a8a 100%)", display: "flex", alignItems: "center", justifyContent: "center", padding: 16 }}>
        <div style={{ width: "100%", maxWidth: 440 }}>
          <div style={{ background: "white", borderRadius: 16, boxShadow: "0 25px 50px rgba(0,0,0,0.4)", padding: 48, textAlign: "center" }}>
            <CheckCircle style={{ width: 56, height: 56, color: "#16a34a", margin: "0 auto 16px" }} />
            <h2 style={{ fontSize: 22, fontWeight: "bold", color: "#111827", margin: "0 0 8px" }}>회원가입 완료!</h2>
            <p style={{ color: "#6b7280", fontSize: 14, margin: "0 0 8px" }}>
              {registeredRole === "general" ? "교육 일정 페이지" : "대시보드"}로 이동 중입니다...
            </p>
            <p style={{ color: "#9ca3af", fontSize: 12, margin: 0 }}>2초 후 자동으로 이동됩니다</p>
          </div>
        </div>
      </div>
    );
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
          <p style={{ color: "#94a3b8", fontSize: 14, marginTop: 4 }}>파르나스호텔</p>
        </div>

        {/* Card */}
        <div style={{ background: "white", borderRadius: 16, boxShadow: "0 25px 50px rgba(0,0,0,0.4)", padding: 32 }}>
          <h2 style={{ fontSize: 20, fontWeight: "bold", color: "#111827", marginBottom: 24, marginTop: 0 }}>회원가입</h2>

          <form onSubmit={handleSubmit}>
            {/* Name */}
            <div style={{ marginBottom: 16 }}>
              <label style={{ display: "block", fontSize: 14, fontWeight: 500, color: "#374151", marginBottom: 4 }}>이름 *</label>
              <input
                type="text"
                value={form.name}
                onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))}
                placeholder="성함을 입력하세요"
                required
                style={{ width: "100%", borderRadius: 8, border: "1px solid #d1d5db", padding: "10px 16px", fontSize: 14, outline: "none", boxSizing: "border-box" }}
              />
            </div>

            {/* Email */}
            <div style={{ marginBottom: 16 }}>
              <label style={{ display: "block", fontSize: 14, fontWeight: 500, color: "#374151", marginBottom: 4 }}>이메일 *</label>
              <input
                type="email"
                value={form.email}
                onChange={(e) => setForm((p) => ({ ...p, email: e.target.value }))}
                placeholder="업무 이메일 주소"
                required
                style={{ width: "100%", borderRadius: 8, border: "1px solid #d1d5db", padding: "10px 16px", fontSize: 14, outline: "none", boxSizing: "border-box" }}
              />
            </div>

            {/* Department */}
            <div style={{ marginBottom: 16 }}>
              <label style={{ display: "block", fontSize: 14, fontWeight: 500, color: "#374151", marginBottom: 4 }}>소속부서 *</label>
              <select
                value={form.department}
                onChange={(e) => setForm((p) => ({ ...p, department: e.target.value }))}
                required
                style={{ width: "100%", borderRadius: 8, border: "1px solid #d1d5db", padding: "10px 16px", fontSize: 14, outline: "none", boxSizing: "border-box", background: "white" }}
              >
                <option value="">부서 선택</option>
                {DEPARTMENTS.map((d) => <option key={d} value={d}>{d}</option>)}
              </select>
              {form.department === "인재육성팀" && (
                <p style={{ color: "#2563eb", fontSize: 12, marginTop: 4 }}>✓ 인재육성팀은 HRD 관리자 권한이 부여됩니다.</p>
              )}
            </div>

            {/* Password */}
            <div style={{ marginBottom: 16 }}>
              <label style={{ display: "block", fontSize: 14, fontWeight: 500, color: "#374151", marginBottom: 4 }}>비밀번호 *</label>
              <div style={{ position: "relative" }}>
                <input
                  type={showPw ? "text" : "password"}
                  value={form.password}
                  onChange={(e) => setForm((p) => ({ ...p, password: e.target.value }))}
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
              {/* Password checks */}
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "4px 12px", marginTop: 8 }}>
                {[
                  { met: pwChecks.length, text: "8자 이상" },
                  { met: pwChecks.letter, text: "영문자 포함" },
                  { met: pwChecks.number, text: "숫자 포함" },
                  { met: pwChecks.special, text: "특수문자 포함" },
                ].map(({ met, text }) => (
                  <div key={text} style={{ display: "flex", alignItems: "center", gap: 6, fontSize: 12, color: met ? "#16a34a" : "#9ca3af" }}>
                    <span style={{ display: "inline-flex", alignItems: "center", justifyContent: "center", width: 14, height: 14, borderRadius: "50%", background: met ? "#16a34a" : "#d1d5db", color: "white", fontSize: 9, fontWeight: "bold", flexShrink: 0 }}>
                      {met ? "✓" : "✗"}
                    </span>
                    {text}
                  </div>
                ))}
              </div>
            </div>

            {/* Confirm Password */}
            <div style={{ marginBottom: 16 }}>
              <label style={{ display: "block", fontSize: 14, fontWeight: 500, color: "#374151", marginBottom: 4 }}>비밀번호 확인 *</label>
              <input
                type="password"
                value={form.confirmPassword}
                onChange={(e) => setForm((p) => ({ ...p, confirmPassword: e.target.value }))}
                placeholder="비밀번호 재입력"
                required
                style={{ width: "100%", borderRadius: 8, border: `1px solid ${form.confirmPassword && form.password !== form.confirmPassword ? "#fca5a5" : "#d1d5db"}`, padding: "10px 16px", fontSize: 14, outline: "none", boxSizing: "border-box" }}
              />
              {form.confirmPassword && form.password !== form.confirmPassword && (
                <p style={{ color: "#dc2626", fontSize: 12, marginTop: 4 }}>비밀번호가 일치하지 않습니다.</p>
              )}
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
              {loading ? <><Loader2 style={{ width: 16, height: 16, animation: "spin 1s linear infinite" }} />가입 중...</> : "회원가입"}
            </button>
          </form>

          <div style={{ marginTop: 16, textAlign: "center" }}>
            <span style={{ fontSize: 14, color: "#6b7280" }}>이미 계정이 있으신가요? </span>
            <Link href="/login" style={{ fontSize: 14, color: "#2563eb", fontWeight: 500, textDecoration: "none" }}>로그인</Link>
          </div>
        </div>
      </div>
      <style>{`@keyframes spin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }`}</style>
    </div>
  );
}
