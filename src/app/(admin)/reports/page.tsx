import { prisma } from "@/lib/prisma";
import { Header } from "@/components/layout/header";
import { ReportsClient } from "@/components/reports/reports-client";

export default async function ReportsPage() {
  const trainings = await prisma.training.findMany({
    where: { status: "completed" },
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
    orderBy: { startDate: "desc" },
  });

  const serialized = JSON.parse(JSON.stringify(trainings));

  return (
    <div>
      <Header title="분석 & 보고" subtitle="완료된 교육의 결과를 분석하고 보고서를 확인합니다" />
      <ReportsClient trainings={serialized} />
    </div>
  );
}
