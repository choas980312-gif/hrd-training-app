"use client";

import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip,
  ResponsiveContainer, Cell, RadialBarChart, RadialBar, Legend
} from "recharts";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

interface Props {
  enrollments: any[];
  avgScores: {
    overall: number;
    content: number;
    instructor: number;
    applicability: number;
    recommend: number;
  };
  totalAvg: number;
}

const SCORE_LABELS = {
  overall: "전반 만족도",
  content: "강의 내용",
  instructor: "강사 전달력",
  applicability: "실무 활용도",
  recommend: "재참여 의향",
};

const COLORS = ["#3b82f6", "#10b981", "#f59e0b", "#8b5cf6", "#ef4444"];

export function SurveyResultsChart({ enrollments, avgScores, totalAvg }: Props) {
  const barData = Object.entries(avgScores).map(([key, value], i) => ({
    name: SCORE_LABELS[key as keyof typeof SCORE_LABELS],
    score: value,
    fill: COLORS[i],
  }));

  // Score distribution (1-5)
  const distributionData = [1, 2, 3, 4, 5].map((score) => {
    const count = enrollments.filter((e) => e.surveyResponse?.scoreOverall === score).length;
    return { score: `${score}점`, count };
  });

  return (
    <div className="space-y-4">
      {/* Average score card */}
      <Card className="bg-gradient-to-r from-blue-600 to-indigo-600 text-white">
        <CardContent className="p-5">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-blue-100 text-sm">종합 평균 만족도</p>
              <p className="text-4xl font-bold mt-1">{totalAvg > 0 ? totalAvg.toFixed(1) : "−"}</p>
              <p className="text-blue-200 text-xs mt-1">5점 만점</p>
            </div>
            <div className="grid grid-cols-2 gap-2">
              {Object.entries(avgScores).map(([key, value], i) => (
                <div key={key} className="bg-white/20 rounded-lg px-2 py-1 text-center">
                  <div className="text-xs text-blue-100">{SCORE_LABELS[key as keyof typeof SCORE_LABELS]}</div>
                  <div className="text-base font-bold">{value > 0 ? value.toFixed(1) : "−"}</div>
                </div>
              ))}
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Bar chart */}
      <Card>
        <CardHeader><CardTitle className="text-sm">항목별 평균 점수</CardTitle></CardHeader>
        <CardContent>
          <ResponsiveContainer width="100%" height={220}>
            <BarChart data={barData} layout="vertical" margin={{ left: 10, right: 30, top: 0, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" horizontal={false} />
              <XAxis type="number" domain={[0, 5]} ticks={[0, 1, 2, 3, 4, 5]} tick={{ fontSize: 11 }} />
              <YAxis type="category" dataKey="name" tick={{ fontSize: 11 }} width={90} />
              <Tooltip
                formatter={(value) => [`${Number(value).toFixed(1)}점`, "평균"] as [string, string]}
                contentStyle={{ fontSize: 12 }}
              />
              <Bar dataKey="score" radius={[0, 4, 4, 0]} maxBarSize={24}>
                {barData.map((entry, index) => (
                  <Cell key={index} fill={entry.fill} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </CardContent>
      </Card>

      {/* Score distribution */}
      <Card>
        <CardHeader><CardTitle className="text-sm">전반 만족도 점수 분포</CardTitle></CardHeader>
        <CardContent>
          <ResponsiveContainer width="100%" height={150}>
            <BarChart data={distributionData}>
              <CartesianGrid strokeDasharray="3 3" vertical={false} />
              <XAxis dataKey="score" tick={{ fontSize: 11 }} />
              <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
              <Tooltip contentStyle={{ fontSize: 12 }} />
              <Bar dataKey="count" name="응답수" fill="#3b82f6" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </CardContent>
      </Card>
    </div>
  );
}
