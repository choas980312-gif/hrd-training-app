"use client";

import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { calcAverageScore, calcAttendanceRate, formatDate, TRAINING_TYPE_MAP } from "@/lib/utils";
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip,
  ResponsiveContainer, Cell, LineChart, Line, Legend
} from "recharts";
import {
  Users, CheckCircle2, BarChart3, Sparkles,
  Calendar, MapPin, User, TrendingUp, FileText
} from "lucide-react";

interface Props {
  trainings: any[];
}

const SCORE_LABELS: Record<string, string> = {
  scoreOverall: "전반 만족도",
  scoreContent: "강의 내용",
  scoreInstructor: "강사 전달력",
  scoreApplicability: "실무 활용도",
  scoreRecommend: "재참여 의향",
};

const COLORS = ["#3b82f6", "#10b981", "#f59e0b", "#8b5cf6", "#ef4444", "#06b6d4", "#ec4899"];

export function ReportsClient({ trainings }: Props) {
  const [selectedId, setSelectedId] = useState<string>(trainings[0]?.id || "");

  const selected = trainings.find((t) => t.id === selectedId);

  function computeStats(t: any) {
    const enrollments = t.enrollments || [];
    const responses = enrollments.filter((e: any) => e.surveyResponse);
    const attendanceRecords = enrollments.map((e: any) => e.attendanceRecord).filter(Boolean);
    const presentCount = attendanceRecords.filter((r: any) => r.status === "present" || r.status === "late").length;
    const attendanceRate = attendanceRecords.length ? Math.round((presentCount / attendanceRecords.length) * 100) : 0;
    const responseRate = enrollments.length ? Math.round((responses.length / enrollments.length) * 100) : 0;

    const avg = (key: string) => calcAverageScore(responses.map((e: any) => e.surveyResponse?.[key]));

    return {
      enrollmentCount: enrollments.length,
      responseCount: responses.length,
      attendanceRate,
      responseRate,
      avgScores: {
        overall: avg("scoreOverall"),
        content: avg("scoreContent"),
        instructor: avg("scoreInstructor"),
        applicability: avg("scoreApplicability"),
        recommend: avg("scoreRecommend"),
      },
      responses,
      enrollments,
    };
  }

  // Overall stats across all trainings
  const allStats = trainings.map((t) => {
    const s = computeStats(t);
    const totalAvg = calcAverageScore(Object.values(s.avgScores).filter((v) => v > 0));
    return {
      name: t.title.length > 15 ? t.title.slice(0, 15) + "..." : t.title,
      fullName: t.title,
      avgScore: totalAvg,
      attendanceRate: s.attendanceRate,
      responseRate: s.responseRate,
    };
  });

  const selectedStats = selected ? computeStats(selected) : null;
  const aiSummary = selected?.aiSummaries?.[0];

  const barData = selectedStats
    ? Object.entries(selectedStats.avgScores).map(([key, value], i) => ({
        name: SCORE_LABELS[`score${key.charAt(0).toUpperCase() + key.slice(1)}`] || key,
        score: value,
        fill: COLORS[i],
      }))
    : [];

  return (
    <div className="p-6 space-y-6">
      {/* Overall comparison chart */}
      {allStats.length > 1 && (
        <Card>
          <CardHeader><CardTitle>교육별 만족도 비교</CardTitle></CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={220}>
              <BarChart data={allStats}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} />
                <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                <YAxis domain={[0, 5]} tick={{ fontSize: 11 }} />
                <Tooltip
                  labelFormatter={(label, payload) => payload?.[0]?.payload?.fullName || label}
                  formatter={(value, name) => [
                    `${Number(value).toFixed(1)}`,
                    name === "avgScore" ? "평균 만족도" : name === "attendanceRate" ? "출석률" : "응답률",
                  ] as [string, string]}
                  contentStyle={{ fontSize: 12 }}
                />
                <Legend formatter={(value) => value === "avgScore" ? "평균 만족도" : value === "attendanceRate" ? "출석률(%)" : "응답률(%)"}/>
                <Bar dataKey="avgScore" fill="#3b82f6" radius={[4, 4, 0, 0]} name="avgScore" />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
        {/* Training selector */}
        <div className="lg:col-span-1">
          <Card>
            <CardHeader><CardTitle className="text-sm">완료된 교육 선택</CardTitle></CardHeader>
            <CardContent className="p-2">
              {trainings.length === 0 ? (
                <p className="text-sm text-gray-400 p-3">완료된 교육이 없습니다.</p>
              ) : (
                <div className="space-y-1">
                  {trainings.map((t) => {
                    const s = computeStats(t);
                    const avg = calcAverageScore(Object.values(s.avgScores).filter((v) => v > 0));
                    return (
                      <button
                        key={t.id}
                        onClick={() => setSelectedId(t.id)}
                        className={`w-full text-left rounded-lg p-3 transition-colors ${
                          selectedId === t.id ? "bg-blue-50 border border-blue-200" : "hover:bg-gray-50"
                        }`}
                      >
                        <p className="text-sm font-medium text-gray-900 line-clamp-2">{t.title}</p>
                        <p className="text-xs text-gray-400 mt-1">{formatDate(t.startDate)}</p>
                        <div className="flex items-center gap-2 mt-1.5">
                          <span className="text-xs text-blue-600 font-medium">{avg > 0 ? `${avg.toFixed(1)}점` : "−"}</span>
                          <span className="text-xs text-gray-400">응답 {s.responseCount}명</span>
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Report detail */}
        <div className="lg:col-span-3 space-y-4">
          {selected && selectedStats ? (
            <>
              {/* Report header */}
              <Card>
                <CardContent className="p-5">
                  <div className="flex items-start justify-between mb-4">
                    <div>
                      <h2 className="text-lg font-bold text-gray-900">{selected.title}</h2>
                      <div className="flex flex-wrap gap-3 mt-2 text-sm text-gray-500">
                        <span className="flex items-center gap-1"><Calendar className="h-3.5 w-3.5" />{formatDate(selected.startDate)}</span>
                        {selected.location && <span className="flex items-center gap-1"><MapPin className="h-3.5 w-3.5" />{selected.location}</span>}
                        {selected.instructorName && <span className="flex items-center gap-1"><User className="h-3.5 w-3.5" />{selected.instructorName}</span>}
                        <span className="flex items-center gap-1"><Users className="h-3.5 w-3.5" />{TRAINING_TYPE_MAP[selected.trainingType]}</span>
                      </div>
                    </div>
                    <Button variant="outline" size="sm" onClick={() => window.open(`/trainings/${selected.id}/report`, "_blank")}>
                      <FileText className="h-3.5 w-3.5 mr-1" />보고서 보기
                    </Button>
                  </div>

                  <div className="grid grid-cols-4 gap-3">
                    {[
                      { label: "수강 인원", value: `${selectedStats.enrollmentCount}명`, icon: Users, color: "text-blue-600", bg: "bg-blue-50" },
                      { label: "출석률", value: `${selectedStats.attendanceRate}%`, icon: CheckCircle2, color: "text-green-600", bg: "bg-green-50" },
                      { label: "응답률", value: `${selectedStats.responseRate}%`, icon: BarChart3, color: "text-purple-600", bg: "bg-purple-50" },
                      { label: "평균 만족도", value: calcAverageScore(Object.values(selectedStats.avgScores).filter((v) => v > 0)) > 0
                          ? `${calcAverageScore(Object.values(selectedStats.avgScores).filter((v) => v > 0)).toFixed(1)}점`
                          : "−",
                        icon: TrendingUp, color: "text-orange-600", bg: "bg-orange-50" },
                    ].map((s) => {
                      const Icon = s.icon;
                      return (
                        <div key={s.label} className="text-center p-3 rounded-lg bg-gray-50">
                          <div className={`inline-flex items-center justify-center p-1.5 rounded-lg ${s.bg} mb-2`}>
                            <Icon className={`h-4 w-4 ${s.color}`} />
                          </div>
                          <div className="text-lg font-bold text-gray-900">{s.value}</div>
                          <div className="text-xs text-gray-500">{s.label}</div>
                        </div>
                      );
                    })}
                  </div>
                </CardContent>
              </Card>

              {/* Score chart */}
              {selectedStats.responseCount > 0 && (
                <Card>
                  <CardHeader><CardTitle className="text-sm">항목별 평균 점수</CardTitle></CardHeader>
                  <CardContent>
                    <ResponsiveContainer width="100%" height={200}>
                      <BarChart data={barData} layout="vertical">
                        <CartesianGrid strokeDasharray="3 3" horizontal={false} />
                        <XAxis type="number" domain={[0, 5]} ticks={[0, 1, 2, 3, 4, 5]} tick={{ fontSize: 11 }} />
                        <YAxis type="category" dataKey="name" tick={{ fontSize: 11 }} width={90} />
                        <Tooltip formatter={(v) => [`${Number(v).toFixed(1)}점`, "평균"] as [string, string]} contentStyle={{ fontSize: 12 }} />
                        <Bar dataKey="score" radius={[0, 4, 4, 0]} maxBarSize={20}>
                          {barData.map((entry, i) => <Cell key={i} fill={entry.fill} />)}
                        </Bar>
                      </BarChart>
                    </ResponsiveContainer>
                  </CardContent>
                </Card>
              )}

              {/* AI Summary */}
              {aiSummary && (
                <Card className="border-blue-100 bg-gradient-to-br from-blue-50 to-indigo-50">
                  <CardContent className="p-5">
                    <div className="flex items-center gap-2 mb-3">
                      <Sparkles className="h-4 w-4 text-blue-600" />
                      <span className="text-sm font-semibold text-blue-800">AI 종합 요약</span>
                    </div>
                    <p className="text-sm text-gray-700 leading-relaxed">{aiSummary.overallSummary}</p>
                    {aiSummary.keywords && (
                      <div className="flex flex-wrap gap-2 mt-3">
                        {(JSON.parse(aiSummary.keywords) as string[]).map((kw, i) => (
                          <span key={i} className="inline-flex items-center rounded-full bg-white/80 text-blue-700 px-2.5 py-0.5 text-xs font-medium border border-blue-200">
                            #{kw}
                          </span>
                        ))}
                      </div>
                    )}
                  </CardContent>
                </Card>
              )}

              {/* Text responses */}
              {selectedStats.responseCount > 0 && (
                <Card>
                  <CardHeader><CardTitle className="text-sm">주요 서술형 의견</CardTitle></CardHeader>
                  <CardContent className="space-y-3">
                    {[
                      { label: "좋았던 점", key: "textGood", color: "bg-green-50 border-green-200" },
                      { label: "개선 사항", key: "textImprove", color: "bg-orange-50 border-orange-200" },
                    ].map(({ label, key, color }) => {
                      const texts = selectedStats.responses
                        .map((e: any) => e.surveyResponse?.[key])
                        .filter(Boolean)
                        .slice(0, 3);
                      if (!texts.length) return null;
                      return (
                        <div key={key}>
                          <h4 className="text-xs font-medium text-gray-500 uppercase mb-2">{label}</h4>
                          <div className="space-y-1.5">
                            {texts.map((t: string, i: number) => (
                              <div key={i} className={`text-sm p-2.5 rounded-lg border ${color}`}>"{t}"</div>
                            ))}
                          </div>
                        </div>
                      );
                    })}
                  </CardContent>
                </Card>
              )}
            </>
          ) : (
            <div className="flex items-center justify-center h-64 text-gray-400">
              왼쪽에서 교육을 선택하세요
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
