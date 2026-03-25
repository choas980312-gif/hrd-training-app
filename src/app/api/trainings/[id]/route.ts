import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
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
    if (!training) {
      return NextResponse.json({ error: "Not found" }, { status: 404 });
    }
    return NextResponse.json(training);
  } catch (error) {
    return NextResponse.json({ error: "Failed to fetch training" }, { status: 500 });
  }
}

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const body = await req.json();
    const training = await prisma.training.update({
      where: { id },
      data: {
        ...(body.title !== undefined && { title: body.title }),
        ...(body.description !== undefined && { description: body.description || null }),
        ...(body.startDate !== undefined && { startDate: new Date(body.startDate) }),
        ...(body.endDate !== undefined && { endDate: new Date(body.endDate) }),
        ...(body.location !== undefined && { location: body.location || null }),
        ...(body.instructorName !== undefined && { instructorName: body.instructorName || null }),
        ...(body.trainingType !== undefined && { trainingType: body.trainingType }),
        ...(body.status !== undefined && { status: body.status }),
        ...(body.maxAttendees !== undefined && { maxAttendees: body.maxAttendees || null }),
        ...(body.surveyStatus !== undefined && { surveyStatus: body.surveyStatus }),
        ...(body.operatorId !== undefined && { operatorId: body.operatorId || null }),
        ...("surveyTemplateId" in body && {
          surveyTemplateId: body.surveyTemplateId ?? null,
        }),
      },
    });
    return NextResponse.json(training);
  } catch (error) {
    return NextResponse.json({ error: "Failed to update training" }, { status: 500 });
  }
}

export async function DELETE(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    await prisma.training.delete({ where: { id } });
    return NextResponse.json({ success: true });
  } catch (error) {
    return NextResponse.json({ error: "Failed to delete training" }, { status: 500 });
  }
}
