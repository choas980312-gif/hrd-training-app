import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function DELETE(_: NextRequest, { params }: { params: Promise<{ id: string; qid: string }> }) {
  const { qid } = await params;
  await prisma.surveyQuestion.delete({ where: { id: qid } });
  return NextResponse.json({ ok: true });
}
