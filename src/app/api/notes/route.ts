import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const note = await prisma.trainingNote.create({
      data: {
        trainingId: body.trainingId,
        content: body.content,
        authorId: body.authorId || null,
      },
      include: { author: true },
    });
    return NextResponse.json(note, { status: 201 });
  } catch (error) {
    return NextResponse.json({ error: "Failed to create note" }, { status: 500 });
  }
}
