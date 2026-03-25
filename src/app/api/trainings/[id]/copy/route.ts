import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function POST(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const original = await prisma.training.findUnique({ where: { id } });
    if (!original) return NextResponse.json({ error: "Not found" }, { status: 404 });

    const newStart = new Date(original.startDate);
    const newEnd = new Date(original.endDate);
    newStart.setDate(newStart.getDate() + 7);
    newEnd.setDate(newEnd.getDate() + 7);

    const copied = await prisma.training.create({
      data: {
        title: `[복사] ${original.title}`,
        description: original.description,
        startDate: newStart,
        endDate: newEnd,
        location: original.location,
        instructorName: original.instructorName,
        trainingType: original.trainingType,
        status: "scheduled",
        maxAttendees: original.maxAttendees,
        surveyStatus: "hidden",
        operatorId: original.operatorId,
      },
    });
    return NextResponse.json(copied, { status: 201 });
  } catch (error) {
    return NextResponse.json({ error: "Failed to copy training" }, { status: 500 });
  }
}
