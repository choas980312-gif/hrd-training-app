import { prisma } from "@/lib/prisma";
import { notFound } from "next/navigation";
import { formatDate, TRAINING_TYPE_MAP, calcAverageScore } from "@/lib/utils";

export default async function ReportPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const training = await prisma.training.findUnique({
    where: { id },
    include: {
      operator: true,
      enrollments: {
        include: {
          learner: true,
          attendanceRecord: true,
          surveyResponse: true,
        },
      },
      aiSummaries: {
        orderBy: { generatedAt: "desc" },
        take: 1,
      },
    },
  });

  if (!training) notFound();

  const enrollments = training.enrollments;
  const responses = enrollments.filter((e) => e.surveyResponse);
  const attendanceRecords = enrollments.map((e) => e.attendanceRecord).filter(Boolean) as NonNullable<(typeof enrollments)[0]["attendanceRecord"]>[];
  const presentCount = attendanceRecords.filter((r) => r.status === "present" || r.status === "late").length;
  const attendanceRate = attendanceRecords.length ? Math.round((presentCount / attendanceRecords.length) * 100) : 0;
  const responseRate = enrollments.length ? Math.round((responses.length / enrollments.length) * 100) : 0;

  const avg = (vals: (number | null | undefined)[]) => calcAverageScore(vals);

  const avgScores = {
    "전반 만족도": avg(responses.map((e) => e.surveyResponse?.scoreOverall)),
    "강의 내용": avg(responses.map((e) => e.surveyResponse?.scoreContent)),
    "강사 전달력": avg(responses.map((e) => e.surveyResponse?.scoreInstructor)),
    "실무 활용도": avg(responses.map((e) => e.surveyResponse?.scoreApplicability)),
    "재참여 의향": avg(responses.map((e) => e.surveyResponse?.scoreRecommend)),
  };

  const totalAvg = calcAverageScore(Object.values(avgScores).filter((v) => v > 0));
  const aiSummary = training.aiSummaries[0];

  return (
    <div className="min-h-screen bg-white">
      <div className="max-w-3xl mx-auto py-12 px-8">
        {/* Title */}
        <div className="text-center mb-10 pb-8 border-b border-gray-200">
          <p className="text-sm text-gray-400 uppercase tracking-widest mb-3">교육 결과 보고서</p>
          <h1 className="text-2xl font-bold text-gray-900">{training.title}</h1>
          <p className="text-gray-500 mt-2">{formatDate(training.startDate)} ~ {formatDate(training.endDate)}</p>
        </div>

        {/* Info grid */}
        <div className="grid grid-cols-2 gap-4 mb-8">
          {[
            { label: "교육 일시", value: `${formatDate(training.startDate, "datetime")}` },
            { label: "교육 장소", value: training.location || "미지정" },
            { label: "강사", value: training.instructorName || "미지정" },
            { label: "교육 유형", value: TRAINING_TYPE_MAP[training.trainingType] },
            { label: "담당 운영자", value: training.operator?.name || "미지정" },
            { label: "보고서 생성일", value: formatDate(new Date()) },
          ].map((item) => (
            <div key={item.label} className="bg-gray-50 rounded-lg p-3">
              <div className="text-xs text-gray-400">{item.label}</div>
              <div className="text-sm font-medium text-gray-800 mt-0.5">{item.value}</div>
            </div>
          ))}
        </div>

        {/* Key metrics */}
        <h2 className="text-base font-bold text-gray-900 mb-4">핵심 지표</h2>
        <div className="grid grid-cols-4 gap-3 mb-8">
          {[
            { label: "참석 인원", value: `${enrollments.length}명` },
            { label: "출석률", value: `${attendanceRate}%` },
            { label: "설문 응답률", value: `${responseRate}%` },
            { label: "평균 만족도", value: totalAvg > 0 ? `${totalAvg.toFixed(1)}점` : "−" },
          ].map((m) => (
            <div key={m.label} className="text-center bg-blue-50 rounded-lg p-4">
              <div className="text-2xl font-bold text-blue-700">{m.value}</div>
              <div className="text-xs text-gray-500 mt-1">{m.label}</div>
            </div>
          ))}
        </div>

        {/* Score breakdown */}
        {responses.length > 0 && (
          <>
            <h2 className="text-base font-bold text-gray-900 mb-4">항목별 만족도</h2>
            <table className="w-full mb-8 border-collapse">
              <thead>
                <tr className="bg-gray-50">
                  <th className="text-left px-4 py-2.5 text-sm font-medium text-gray-600 border border-gray-200">항목</th>
                  <th className="text-center px-4 py-2.5 text-sm font-medium text-gray-600 border border-gray-200">평균 점수</th>
                  <th className="px-4 py-2.5 border border-gray-200 w-40"></th>
                </tr>
              </thead>
              <tbody>
                {Object.entries(avgScores).map(([label, score]) => (
                  <tr key={label}>
                    <td className="px-4 py-2.5 text-sm text-gray-700 border border-gray-200">{label}</td>
                    <td className="px-4 py-2.5 text-center text-sm font-bold text-blue-700 border border-gray-200">{score > 0 ? `${score.toFixed(1)} / 5.0` : "−"}</td>
                    <td className="px-4 py-2.5 border border-gray-200">
                      <div className="h-2 bg-gray-200 rounded-full overflow-hidden">
                        <div className="h-full bg-blue-500 rounded-full" style={{ width: `${(score / 5) * 100}%` }} />
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </>
        )}

        {/* AI Summary */}
        {aiSummary && (
          <>
            <h2 className="text-base font-bold text-gray-900 mb-4">AI 종합 요약</h2>
            <div className="bg-blue-50 border border-blue-200 rounded-lg p-5 mb-6">
              <p className="text-sm text-gray-700 leading-relaxed">{aiSummary.overallSummary}</p>
            </div>

            <div className="grid grid-cols-2 gap-4 mb-8">
              <div>
                <h3 className="text-sm font-bold text-green-700 mb-3">강점</h3>
                {(JSON.parse(aiSummary.strengths || "[]") as string[]).map((s, i) => (
                  <div key={i} className="flex gap-2 mb-2">
                    <span className="flex-shrink-0 h-5 w-5 bg-green-100 text-green-700 rounded-full text-xs flex items-center justify-center font-bold">{i + 1}</span>
                    <p className="text-sm text-gray-700">{s}</p>
                  </div>
                ))}
              </div>
              <div>
                <h3 className="text-sm font-bold text-orange-700 mb-3">개선 포인트</h3>
                {(JSON.parse(aiSummary.improvements || "[]") as string[]).map((s, i) => (
                  <div key={i} className="flex gap-2 mb-2">
                    <span className="flex-shrink-0 h-5 w-5 bg-orange-100 text-orange-700 rounded-full text-xs flex items-center justify-center font-bold">{i + 1}</span>
                    <p className="text-sm text-gray-700">{s}</p>
                  </div>
                ))}
              </div>
            </div>
          </>
        )}

        {/* Text responses */}
        {responses.length > 0 && (
          <>
            <h2 className="text-base font-bold text-gray-900 mb-4">주요 서술형 의견</h2>
            {[
              { label: "좋았던 점", key: "textGood" as const },
              { label: "개선 사항", key: "textImprove" as const },
            ].map(({ label, key }) => {
              const texts = responses.map((e) => e.surveyResponse?.[key]).filter(Boolean).slice(0, 5);
              if (!texts.length) return null;
              return (
                <div key={key} className="mb-4">
                  <h3 className="text-sm font-medium text-gray-600 mb-2">{label}</h3>
                  <ul className="space-y-1.5">
                    {texts.map((t, i) => <li key={i} className="text-sm text-gray-700 pl-4 border-l-2 border-gray-200">"{t}"</li>)}
                  </ul>
                </div>
              );
            })}
          </>
        )}

        <div className="mt-12 pt-6 border-t border-gray-200 text-center text-xs text-gray-400">
          파르나스호텔 HRD 교육관리 시스템 · 보고서 생성일: {formatDate(new Date(), "datetime")}
        </div>
      </div>
    </div>
  );
}
