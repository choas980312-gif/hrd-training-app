import { TrainingForm } from "@/components/trainings/training-form";
import { Header } from "@/components/layout/header";
import { prisma } from "@/lib/prisma";

export default async function NewTrainingPage() {
  const ops = await prisma.user.findMany({ orderBy: { name: "asc" } });
  const operators = ops.map((op) => ({
    ...op,
    role: op.role as "admin" | "operator",
    createdAt: op.createdAt.toISOString(),
    updatedAt: op.updatedAt.toISOString(),
  }));
  return (
    <div>
      <Header title="교육 생성" subtitle="새로운 교육 일정을 등록합니다" />
      <div className="p-6 max-w-2xl">
        <TrainingForm operators={operators} />
      </div>
    </div>
  );
}
