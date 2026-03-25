import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { generateLearnerExcel, generateAttendanceExcel } from "@/lib/excel";

export async function GET(req: NextRequest, { params }: { params: Promise<{ trainingId: string }> }) {
  try {
    const { trainingId } = await params;
    const type = req.nextUrl.searchParams.get("type") || "learners";

    const training = await prisma.training.findUnique({
      where: { id: trainingId },
      include: {
        enrollments: {
          include: {
            learner: true,
            attendanceRecord: true,
          },
          orderBy: { enrolledAt: "asc" },
        },
      },
    });

    if (!training) return NextResponse.json({ error: "Not found" }, { status: 404 });

    let buffer: Buffer;
    let filename: string;

    if (type === "attendance") {
      const learnerData = training.enrollments.map((e) => ({
        employeeId: e.learner.employeeId,
        name: e.learner.name,
        department: e.learner.department,
        jobTitle: e.learner.position,
        attendanceStatus: e.attendanceRecord?.status || "absent",
      }));
      buffer = generateAttendanceExcel(training.title, learnerData);
      filename = `출석현황_${training.title}_${new Date().toISOString().slice(0, 10)}.xlsx`;
    } else {
      const learnerData = training.enrollments.map((e) => ({
        employeeId: e.learner.employeeId,
        name: e.learner.name,
        email: e.learner.email || undefined,
        phone: e.learner.phone || undefined,
        division: e.learner.division || undefined,
        department: e.learner.department || undefined,
        jobTitle: e.learner.position || undefined,
      }));
      buffer = generateLearnerExcel(learnerData);
      filename = `교육생명단_${training.title}_${new Date().toISOString().slice(0, 10)}.xlsx`;
    }

    return new NextResponse(buffer as unknown as BodyInit, {
      headers: {
        "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        "Content-Disposition": `attachment; filename*=UTF-8''${encodeURIComponent(filename)}`,
      },
    });
  } catch (error) {
    console.error(error);
    return NextResponse.json({ error: "Failed to generate excel" }, { status: 500 });
  }
}
