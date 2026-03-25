import { prisma } from "@/lib/prisma";
import { notFound } from "next/navigation";
import { Header } from "@/components/layout/header";
import { TrainingDetail } from "@/components/trainings/training-detail";

export default async function TrainingDetailPage({ params }: { params: Promise<{ id: string }> }) {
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
        orderBy: { enrolledAt: "asc" },
      },
      notes: {
        include: { author: true },
        orderBy: { createdAt: "desc" },
      },
      aiSummaries: {
        orderBy: { generatedAt: "desc" },
        take: 1,
      },
      surveyTemplate: {
        include: {
          questions: { orderBy: { orderIndex: "asc" } },
        },
      },
    },
  });

  if (!training) notFound();

  // Serialize for client
  const serialized = JSON.parse(JSON.stringify(training));

  return (
    <div>
      <Header title={training.title} subtitle="교육 상세 정보" />
      <TrainingDetail training={serialized} />
    </div>
  );
}
