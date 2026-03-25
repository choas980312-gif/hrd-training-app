"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";

interface SurveyQuestion {
  id: string;
  questionText: string;
  questionType: string;
  isRequired: boolean;
  orderIndex: number;
}

interface SurveyTemplate {
  id: string;
  name: string;
  questions: SurveyQuestion[];
}

interface TrainingInfo {
  id: string;
  title: string;
  startDate: string;
  endDate: string;
  surveyStatus: string;
  instructorName?: string;
  surveyTemplate?: SurveyTemplate | null;
}

const SCORE_LABELS = ["", "매우 불만족", "불만족", "보통", "만족", "매우 만족"];
const SCORE_EMOJIS = ["", "😞", "😕", "😐", "😊", "😄"];

export default function SurveyPage() {
  const params = useParams();
  const token = params.token as string;

  const [training, setTraining] = useState<TrainingInfo | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [submitted, setSubmitted] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState("");

  const [employeeId, setEmployeeId] = useState("");
  const [step, setStep] = useState<"identify" | "survey">("identify");

  // Dynamic answers: keyed by questionId
  const [answers, setAnswers] = useState<Record<string, { scoreValue?: number; textValue?: string }>>({});

  useEffect(() => {
    fetch(`/api/survey/${token}`)
      .then((r) => r.json())
      .then((data) => {
        if (data.error) setError(data.error);
        else setTraining(data);
      })
      .catch(() => setError("교육 정보를 불러오지 못했습니다."))
      .finally(() => setLoading(false));
  }, [token]);

  function setScore(questionId: string, score: number) {
    setAnswers((prev) => ({ ...prev, [questionId]: { ...prev[questionId], scoreValue: score } }));
  }

  function setText(questionId: string, text: string) {
    setAnswers((prev) => ({ ...prev, [questionId]: { ...prev[questionId], textValue: text } }));
  }

  async function handleSubmit() {
    const questions = training?.surveyTemplate?.questions ?? [];

    // Validate required questions
    const missing = questions.filter((q) => {
      if (!q.isRequired) return false;
      const ans = answers[q.id];
      if (!ans) return true;
      if (q.questionType === "rating_5") return ans.scoreValue == null;
      return !ans.textValue?.trim();
    });

    if (missing.length > 0) {
      setSubmitError(`다음 필수 항목을 입력해주세요: ${missing.map((q) => `Q${q.orderIndex + 1}`).join(", ")}`);
      return;
    }

    setSubmitting(true);
    setSubmitError("");

    const answerPayload = questions.map((q) => ({
      questionId: q.id,
      scoreValue: answers[q.id]?.scoreValue ?? null,
      textValue: answers[q.id]?.textValue ?? null,
    }));

    try {
      const res = await fetch(`/api/survey/${token}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          employeeId,
          answers: answerPayload,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setSubmitError(data.error || "제출에 실패했습니다.");
        return;
      }
      setSubmitted(true);
    } finally {
      setSubmitting(false);
    }
  }

  // ── Loading ──
  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="text-gray-500">불러오는 중...</div>
      </div>
    );
  }

  // ── Error ──
  if (error) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50 p-4">
        <div className="bg-white rounded-2xl shadow-lg p-8 max-w-md w-full text-center">
          <div className="text-4xl mb-4">⚠️</div>
          <h2 className="text-lg font-bold text-gray-900 mb-2">설문을 찾을 수 없습니다</h2>
          <p className="text-gray-500 text-sm">{error}</p>
        </div>
      </div>
    );
  }

  if (!training) return null;

  // ── Closed / hidden ──
  if (training.surveyStatus !== "open") {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50 p-4">
        <div className="bg-white rounded-2xl shadow-lg p-8 max-w-md w-full text-center">
          <div className="text-4xl mb-4">{training.surveyStatus === "closed" ? "🔒" : "⏳"}</div>
          <h2 className="text-lg font-bold text-gray-900 mb-2">
            {training.surveyStatus === "closed" ? "설문이 마감되었습니다" : "설문이 아직 오픈되지 않았습니다"}
          </h2>
          <p className="text-gray-500 text-sm mt-1">{training.title}</p>
        </div>
      </div>
    );
  }

  // ── Submitted ──
  if (submitted) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-blue-50 to-indigo-100 p-4">
        <div className="bg-white rounded-2xl shadow-xl p-8 max-w-md w-full text-center">
          <div className="text-5xl mb-4">✅</div>
          <h2 className="text-xl font-bold text-gray-900 mb-2">설문 제출 완료!</h2>
          <p className="text-gray-500 text-sm">소중한 의견 감사합니다.</p>
          <p className="text-gray-400 text-xs mt-2">{training.title}</p>
        </div>
      </div>
    );
  }

  const template = training.surveyTemplate;
  const questions = template?.questions ?? [];

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-50 py-8 px-4">
      <div className="max-w-lg mx-auto">
        {/* Header card */}
        <div className="bg-white rounded-2xl shadow-sm p-6 mb-4">
          <div className="flex items-center gap-2 mb-1">
            <span className="inline-flex items-center rounded-full bg-blue-100 text-blue-700 px-2.5 py-0.5 text-xs font-medium">
              교육 만족도 조사
            </span>
          </div>
          <h1 className="text-lg font-bold text-gray-900 mt-2">{training.title}</h1>
          {training.instructorName && (
            <p className="text-sm text-gray-500 mt-1">강사: {training.instructorName}</p>
          )}
        </div>

        {/* No template warning */}
        {!template && (
          <div className="bg-orange-50 border border-orange-200 rounded-2xl p-5 mb-4">
            <div className="flex items-start gap-2">
              <span className="text-orange-500 text-lg">⚠️</span>
              <p className="text-sm text-orange-700">이 교육에 설문 템플릿이 연결되지 않았습니다.</p>
            </div>
          </div>
        )}

        {/* Step 1: Identify */}
        {step === "identify" ? (
          <div className="bg-white rounded-2xl shadow-sm p-6">
            <h2 className="text-base font-semibold text-gray-900 mb-1">본인 확인</h2>
            <p className="text-sm text-gray-500 mb-4">사번을 입력해주세요. 중복 제출 방지를 위해 사용됩니다.</p>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">사번 *</label>
              <input
                type="text"
                value={employeeId}
                onChange={(e) => setEmployeeId(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && employeeId.trim()) setStep("survey");
                }}
                placeholder="예: 00037"
                className="w-full rounded-xl border border-gray-300 px-4 py-3 text-base focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
            <button
              onClick={() => {
                if (!employeeId.trim()) {
                  alert("사번을 입력해주세요.");
                  return;
                }
                if (!template) {
                  alert("이 교육에 연결된 설문 템플릿이 없습니다. 관리자에게 문의해주세요.");
                  return;
                }
                setStep("survey");
              }}
              className="mt-4 w-full rounded-xl bg-blue-600 text-white py-3 font-semibold text-base hover:bg-blue-700 transition-colors"
            >
              설문 시작
            </button>
          </div>
        ) : (
          /* Step 2: Survey */
          <div className="space-y-4">
            {questions.length === 0 && (
              <div className="bg-white rounded-2xl shadow-sm p-6 text-center text-gray-400">
                <p>이 템플릿에 등록된 문항이 없습니다.</p>
              </div>
            )}

            {questions.map((q, qi) => (
              <div key={q.id} className="bg-white rounded-2xl shadow-sm p-5">
                <div className="flex items-start gap-2 mb-1">
                  <span className="text-xs text-gray-400 font-mono mt-0.5 shrink-0">Q{qi + 1}</span>
                  <h3 className="font-semibold text-gray-900 leading-snug">
                    {q.questionText}
                    {q.isRequired && <span className="text-red-500 ml-1 text-sm">*</span>}
                  </h3>
                </div>

                {q.questionType === "rating_5" && (
                  <div className="grid grid-cols-5 gap-2 mt-4">
                    {[1, 2, 3, 4, 5].map((score) => (
                      <button
                        key={score}
                        onClick={() => setScore(q.id, score)}
                        className={`flex flex-col items-center rounded-xl p-2 border-2 transition-all ${
                          answers[q.id]?.scoreValue === score
                            ? "border-blue-500 bg-blue-50 text-blue-700"
                            : "border-gray-200 text-gray-500 hover:border-blue-300"
                        }`}
                      >
                        <span className="text-xl">{SCORE_EMOJIS[score]}</span>
                        <span className="text-xs font-bold mt-1">{score}</span>
                        <span className="text-xs text-center leading-tight mt-0.5 hidden sm:block">
                          {SCORE_LABELS[score]}
                        </span>
                      </button>
                    ))}
                  </div>
                )}

                {q.questionType === "text_short" && (
                  <input
                    type="text"
                    value={answers[q.id]?.textValue ?? ""}
                    onChange={(e) => setText(q.id, e.target.value)}
                    placeholder="답변을 입력해주세요..."
                    className="mt-3 w-full rounded-xl border border-gray-300 px-4 py-3 text-base focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                )}

                {q.questionType === "text_long" && (
                  <textarea
                    value={answers[q.id]?.textValue ?? ""}
                    onChange={(e) => setText(q.id, e.target.value)}
                    placeholder="답변을 입력해주세요..."
                    rows={3}
                    className="mt-3 w-full rounded-xl border border-gray-300 px-4 py-3 text-base focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none"
                  />
                )}
              </div>
            ))}

            {submitError && (
              <div className="bg-red-50 border border-red-200 rounded-xl p-4 text-sm text-red-700">
                {submitError}
              </div>
            )}

            {questions.length > 0 && (
              <button
                onClick={handleSubmit}
                disabled={submitting}
                className="w-full rounded-xl bg-blue-600 text-white py-4 font-bold text-base hover:bg-blue-700 transition-colors disabled:opacity-60 shadow-lg"
              >
                {submitting ? "제출 중..." : "설문 제출하기"}
              </button>
            )}

            <button
              onClick={() => setStep("identify")}
              className="w-full text-sm text-gray-400 hover:text-gray-600 py-2"
            >
              ← 사번 다시 입력
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
