import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET() {
  try {
    const trainings = await prisma.training.findMany({
      include: {
        operator: true,
        _count: { select: { enrollments: true } },
      },
      orderBy: { startDate: "desc" },
    });
    return NextResponse.json(trainings);
  } catch (error) {
    return NextResponse.json({ error: "Failed to fetch trainings" }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const training = await prisma.training.create({
      data: {
        title: body.title,
        description: body.description || null,
        startDate: new Date(body.startDate),
        endDate: new Date(body.endDate),
        location: body.location || null,
        instructorName: body.instructorName || null,
        trainingType: body.trainingType || "offline",
        status: body.status || "scheduled",
        maxAttendees: body.maxAttendees || null,
        surveyStatus: body.surveyStatus || "hidden",
        operatorId: body.operatorId || null,
      },
    });
    return NextResponse.json(training, { status: 201 });
  } catch (error) {
    console.error(error);
    return NextResponse.json({ error: "Failed to create training" }, { status: 500 });
  }
}
