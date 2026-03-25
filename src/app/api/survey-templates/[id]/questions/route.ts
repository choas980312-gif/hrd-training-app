import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id: templateId } = await params;
  const body = await req.json();
  const { questionText, questionType, isRequired } = body;

  if (!questionText?.trim()) {
    return NextResponse.json({ error: "문항 내용을 입력하세요." }, { status: 400 });
  }

  // Get next orderIndex
  const last = await prisma.surveyQuestion.findFirst({
    where: { templateId },
    orderBy: { orderIndex: "desc" },
  });
  const orderIndex = (last?.orderIndex ?? -1) + 1;

  const question = await prisma.surveyQuestion.create({
    data: {
      templateId,
      questionText: questionText.trim(),
      questionType: questionType ?? "rating_5",
      isRequired: isRequired ?? true,
      orderIndex,
    },
  });
  return NextResponse.json(question);
}

export async function PUT(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id: templateId } = await params;
  const body = await req.json();
  // Expects array: [{ id, orderIndex, questionText, questionType, isRequired }]
  const { questions } = body as { questions: Array<{ id: string; orderIndex: number; questionText: string; questionType: string; isRequired: boolean }> };

  await prisma.$transaction(
    questions.map((q) =>
      prisma.surveyQuestion.update({
        where: { id: q.id },
        data: {
          orderIndex: q.orderIndex,
          questionText: q.questionText,
          questionType: q.questionType,
          isRequired: q.isRequired,
        },
      })
    )
  );

  const updated = await prisma.surveyQuestion.findMany({
    where: { templateId },
    orderBy: { orderIndex: "asc" },
  });
  return NextResponse.json(updated);
}
