import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function PATCH(req: NextRequest) {
  try {
    const body = await req.json();
    const { enrollmentId, status, note } = body as {
      enrollmentId: string;
      status: "present" | "absent" | "late";
      note?: string;
    };

    const record = await prisma.attendanceRecord.upsert({
      where: { enrollmentId },
      update: {
        status,
        note: note || null,
        checkedAt: status !== "absent" ? new Date() : null,
        updatedAt: new Date(),
      },
      create: {
        enrollmentId,
        status,
        note: note || null,
        checkedAt: status !== "absent" ? new Date() : null,
      },
    });

    return NextResponse.json(record);
  } catch (error) {
    return NextResponse.json({ error: "Failed to update attendance" }, { status: 500 });
  }
}

// Bulk update
export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { records } = body as {
      records: Array<{ enrollmentId: string; status: "present" | "absent" | "late" }>;
    };

    const updated = await Promise.all(
      records.map((r) =>
        prisma.attendanceRecord.upsert({
          where: { enrollmentId: r.enrollmentId },
          update: { status: r.status, checkedAt: r.status !== "absent" ? new Date() : null, updatedAt: new Date() },
          create: { enrollmentId: r.enrollmentId, status: r.status, checkedAt: r.status !== "absent" ? new Date() : null },
        })
      )
    );

    return NextResponse.json({ updated: updated.length });
  } catch (error) {
    return NextResponse.json({ error: "Failed to bulk update attendance" }, { status: 500 });
  }
}
