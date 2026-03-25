import { prisma } from "@/lib/prisma";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Header } from "@/components/layout/header";
import {
  BookOpen, Users, TrendingUp, CheckCircle,
  Clock, BarChart3, Calendar, ArrowRight
} from "lucide-react";
import Link from "next/link";
import { formatDate, TRAINING_STATUS_MAP, TRAINING_TYPE_MAP, calcAverageScore } from "@/lib/utils";
import { DashboardMonthSelector } from "@/components/dashboard/month-selector";

async function getDashboardData(year: number, month: number) {
  const monthStart = new Date(year, month - 1, 1);
  const monthEnd = new Date(year, month, 1);

  const [allTrainings, monthlyTrainings, enrollments, surveyResponses, attendanceRecords] = await Promise.all([
    prisma.training.findMany({
      include: { operator: true, _count: { select: { enrollments: true } } },
      orderBy: { startDate: "desc" },
    }),
    prisma.training.findMany({
      where: {
        startDate: { gte: monthStart, lt: monthEnd },
        status: { not: "cancelled" },
      },
      include: { _count: { select: { enrollments: true } } },
      orderBy: { startDate: "asc" },
    }),
    prisma.trainingEnrollment.findMany({
      where: {
        training: { startDate: { gte: monthStart, lt: monthEnd } },
      },
      include: { attendanceRecord: true, surveyResponse: true },
    }),
    prisma.surveyResponse.findMany({
      where: {
        enrollment: {
          training: { startDate: { gte: monthStart, lt: monthEnd } },
        },
      },
    }),
    prisma.attendanceRecord.findMany({
      where: {
        enrollment: {
          training: { startDate: { gte: monthStart, lt: monthEnd } },
        },
      },
    }),
  ]);

  const scheduled = monthlyTrainings.filter((t) => t.status === "scheduled").length;
  const ongoing = monthlyTrainings.filter((t) => t.status === "ongoing").length;
  const completed = monthlyTrainings.filter((t) => t.status === "completed").length;

  const presentCount = attendanceRecords.filter(
    (r) => r.status === "present" || r.status === "late"
  ).length;
  const overallAttendanceRate =
    attendanceRecords.length > 0
      ? Math.round((presentCount / attendanceRecords.length) * 100)
      : 0;

  const overallResponseRate =
    enrollments.length > 0
      ? Math.round((surveyResponses.length / enrollments.length) * 100)
      : 0;

  const avgScore = calcAverageScore(
    surveyResponses.flatMap((r) => [
      r.scoreOverall,
      r.scoreContent,
      r.scoreInstructor,
      r.scoreApplicability,
      r.scoreRecommend,
    ])
  );

  return {
    totalMonthlyTrainings: monthlyTrainings.length,
    scheduled,
    ongoing,
    completed,
    overallAttendanceRate,
    overallResponseRate,
    avgScore,
    recentTrainings: allTrainings.slice(0, 6),
    monthlyEnrollmentCount: enrollments.length,
  };
}

interface PageProps {
  searchParams: Promise<{ year?: string; month?: string }>;
}

export default async function DashboardPage({ searchParams }: PageProps) {
  const params = await searchParams;
  const today = new Date();
  const year = params.year ? parseInt(params.year) : today.getFullYear();
  const month = params.month ? parseInt(params.month) : today.getMonth() + 1;

  const data = await getDashboardData(year, month);

  const stats = [
    {
      label: "이번 달 교육",
      value: data.totalMonthlyTrainings,
      icon: BookOpen,
      color: "text-blue-600",
      bg: "bg-blue-50",
      sub: `예정 ${data.scheduled} / 진행중 ${data.ongoing} / 완료 ${data.completed}`,
    },
    {
      label: "평균 만족도",
      value: data.avgScore > 0 ? `${data.avgScore}점` : "−",
      icon: TrendingUp,
      color: "text-green-600",
      bg: "bg-green-50",
      sub: "5점 만점 기준",
    },
    {
      label: "출석률",
      value: `${data.overallAttendanceRate}%`,
      icon: CheckCircle,
      color: "text-purple-600",
      bg: "bg-purple-50",
      sub: "출석 + 지각 기준",
    },
    {
      label: "설문 응답률",
      value: `${data.overallResponseRate}%`,
      icon: BarChart3,
      color: "text-orange-600",
      bg: "bg-orange-50",
      sub: `수강생 ${data.monthlyEnrollmentCount}명 대비`,
    },
  ];

  return (
    <div>
      <Header title="대시보드" subtitle="교육 운영 현황을 한눈에 확인하세요" />
      <div className="p-6 space-y-6">
        {/* Month Selector */}
        <DashboardMonthSelector year={year} month={month} />

        {/* Stats */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {stats.map((stat) => {
            const Icon = stat.icon;
            return (
              <Card key={stat.label}>
                <CardContent className="p-5">
                  <div className="flex items-center justify-between mb-3">
                    <div className={`p-2.5 rounded-lg ${stat.bg}`}>
                      <Icon className={`h-5 w-5 ${stat.color}`} />
                    </div>
                  </div>
                  <div className="text-2xl font-bold text-gray-900 mb-1">{stat.value}</div>
                  <div className="text-sm font-medium text-gray-700">{stat.label}</div>
                  <div className="text-xs text-gray-400 mt-0.5">{stat.sub}</div>
                </CardContent>
              </Card>
            );
          })}
        </div>

        {/* Monthly status breakdown */}
        <div className="grid grid-cols-3 gap-4">
          {[
            { label: "예정", count: data.scheduled, color: "bg-blue-100 text-blue-800", icon: Calendar },
            { label: "진행중", count: data.ongoing, color: "bg-green-100 text-green-800", icon: Clock },
            { label: "완료", count: data.completed, color: "bg-gray-100 text-gray-700", icon: CheckCircle },
          ].map((item) => {
            const Icon = item.icon;
            return (
              <Card key={item.label} className="flex items-center">
                <CardContent className="p-4 flex items-center gap-3 w-full">
                  <Icon className="h-8 w-8 text-gray-400" />
                  <div>
                    <div className="text-xl font-bold">{item.count}</div>
                    <Badge className={item.color}>{item.label}</Badge>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>

        {/* Recent trainings */}
        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle>최근 교육 목록</CardTitle>
            <Link
              href="/trainings"
              className="flex items-center gap-1 text-sm text-blue-600 hover:text-blue-700"
            >
              전체 보기 <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </CardHeader>
          <CardContent className="p-0">
            <div className="divide-y divide-gray-100">
              {data.recentTrainings.map((training) => {
                const statusInfo = TRAINING_STATUS_MAP[training.status];
                return (
                  <Link
                    key={training.id}
                    href={`/trainings/${training.id}`}
                    className="flex items-center justify-between px-5 py-4 hover:bg-gray-50 transition-colors"
                  >
                    <div className="flex items-center gap-4 min-w-0">
                      <div className="min-w-0">
                        <div className="font-medium text-gray-900 truncate">{training.title}</div>
                        <div className="text-xs text-gray-500 mt-0.5">
                          {formatDate(training.startDate)} · {training.location ?? "장소 미정"} · {TRAINING_TYPE_MAP[training.trainingType]}
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center gap-3 flex-shrink-0">
                      <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ${statusInfo.color}`}>
                        {statusInfo.label}
                      </span>
                      <span className="text-sm text-gray-400">{training._count.enrollments}명</span>
                      <ArrowRight className="h-4 w-4 text-gray-300" />
                    </div>
                  </Link>
                );
              })}
              {data.recentTrainings.length === 0 && (
                <div className="px-5 py-10 text-center text-gray-400 text-sm">
                  등록된 교육이 없습니다.
                </div>
              )}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
