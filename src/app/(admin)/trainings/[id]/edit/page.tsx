import { prisma } from "@/lib/prisma";
import { TrainingForm } from "@/components/trainings/training-form";
import { Header } from "@/components/layout/header";
import { notFound } from "next/navigation";

export default async function EditTrainingPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const [training, operators] = await Promise.all([
    prisma.training.findUnique({
      where: { id },
      include: { operator: true },
    }),
    prisma.user.findMany({ orderBy: { name: "asc" } }),
  ]);

  if (!training) notFound();

  const trainingForForm = {
    ...training,
    startDate: training.startDate.toISOString(),
    endDate: training.endDate.toISOString(),
    createdAt: training.createdAt.toISOString(),
    updatedAt: training.updatedAt.toISOString(),
    operator: training.operator ? {
      ...training.operator,
      createdAt: training.operator.createdAt.toISOString(),
      updatedAt: training.operator.updatedAt.toISOString(),
      role: training.operator.role as "admin" | "operator",
    } : null,
    trainingType: training.trainingType as "offline" | "online" | "blended",
    status: training.status as "scheduled" | "ongoing" | "completed" | "cancelled",
    surveyStatus: training.surveyStatus as "hidden" | "open" | "closed",
  };

  const operatorsForForm = operators.map((op) => ({
    ...op,
    createdAt: op.createdAt.toISOString(),
    updatedAt: op.updatedAt.toISOString(),
    role: op.role as "admin" | "operator",
  }));

  return (
    <div>
      <Header title="교육 수정" subtitle={training.title} />
      <div className="p-6 max-w-2xl">
        <TrainingForm training={trainingForForm} operators={operatorsForForm} />
      </div>
    </div>
  );
}
