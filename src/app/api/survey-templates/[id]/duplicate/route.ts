import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function POST(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;

    const original = await prisma.surveyTemplate.findUnique({
      where: { id },
      include: { questions: { orderBy: { orderIndex: "asc" } } },
    });

    if (!original) {
      return NextResponse.json({ error: "템플릿을 찾을 수 없습니다." }, { status: 404 });
    }

    const newTemplate = await prisma.surveyTemplate.create({
      data: {
        name: `${original.name} (복사본)`,
        description: original.description,
        isDefault: false,
        isActive: original.isActive,
        questions: {
          create: original.questions.map((q) => ({
            questionText: q.questionText,
            questionType: q.questionType,
            isRequired: q.isRequired,
            orderIndex: q.orderIndex,
          })),
        },
      },
      include: {
        questions: { orderBy: { orderIndex: "asc" } },
        _count: { select: { trainings: true } },
      },
    });

    return NextResponse.json(newTemplate, { status: 201 });
  } catch (error) {
    console.error(error);
    return NextResponse.json({ error: "복제에 실패했습니다." }, { status: 500 });
  }
}
