import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { trainingId, learners } = body as {
      trainingId: string;
      learners: Array<{
        employeeId: string;
        name: string;
        email?: string;
        phone?: string;
        department?: string;
        division?: string;
        jobTitle?: string; // legacy alias
        position?: string;
      }>;
    };

    const results = { created: 0, skipped: 0, errors: [] as string[] };

    for (const learnerData of learners) {
      try {
        const position = learnerData.position || learnerData.jobTitle || undefined;
        // Upsert learner by employeeId
        const learner = await prisma.learner.upsert({
          where: { employeeId: learnerData.employeeId },
          update: {
            name: learnerData.name,
            email: learnerData.email || undefined,
            phone: learnerData.phone || undefined,
            department: learnerData.department || undefined,
            division: learnerData.division || undefined,
            position: position,
          },
          create: {
            employeeId: learnerData.employeeId,
            name: learnerData.name,
            email: learnerData.email || null,
            phone: learnerData.phone || null,
            department: learnerData.department || null,
            division: learnerData.division || null,
            position: position || null,
          },
        });

        // Create enrollment (skip if already exists)
        const existing = await prisma.trainingEnrollment.findUnique({
          where: { trainingId_learnerId: { trainingId, learnerId: learner.id } },
        });

        if (existing) {
          results.skipped++;
          continue;
        }

        const enrollment = await prisma.trainingEnrollment.create({
          data: { trainingId, learnerId: learner.id },
        });

        // Create default attendance record
        await prisma.attendanceRecord.create({
          data: { enrollmentId: enrollment.id, status: "absent" },
        });

        results.created++;
      } catch (err) {
        results.errors.push(`${learnerData.employeeId}: ${err instanceof Error ? err.message : String(err)}`);
      }
    }

    return NextResponse.json(results, { status: 201 });
  } catch (error) {
    return NextResponse.json({ error: "Failed to enroll learners" }, { status: 500 });
  }
}
