import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET() {
  const learners = await prisma.learner.findMany({
    include: { _count: { select: { enrollments: true } } },
    orderBy: { name: "asc" },
  });
  return NextResponse.json(learners);
}
