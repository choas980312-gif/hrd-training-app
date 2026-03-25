import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET() {
  const templates = await prisma.surveyTemplate.findMany({
    include: {
      questions: { orderBy: { orderIndex: "asc" } },
      _count: { select: { trainings: true } },
    },
    orderBy: { createdAt: "asc" },
  });
  return NextResponse.json(templates);
}

export async function POST(req: NextRequest) {
  const body = await req.json();
  const { name, description } = body;
  if (!name?.trim()) {
    return NextResponse.json({ error: "이름을 입력하세요." }, { status: 400 });
  }
  const template = await prisma.surveyTemplate.create({
    data: { name: name.trim(), description: description?.trim() ?? null },
    include: { questions: true },
  });
  return NextResponse.json(template);
}
