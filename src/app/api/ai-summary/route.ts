import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { generateAiSummary, type SurveyData } from "@/lib/ai";

export async function POST(req: NextRequest) {
  try {
    const { trainingId } = await req.json();

    const training = await prisma.training.findUnique({
      where: { id: trainingId },
      include: {
        enrollments: {
          include: {
            attendanceRecord: true,
            surveyResponse: true,
            learner: true,
          },
        },
      },
    });

    if (!training) return NextResponse.json({ error: "Not found" }, { status: 404 });

    const responses = training.enrollments
      .map((e) => e.surveyResponse)
      .filter(Boolean) as NonNullable<typeof training.enrollments[0]["surveyResponse"]>[];

    const attendanceRecords = training.enrollments
      .map((e) => e.attendanceRecord)
      .filter(Boolean) as NonNullable<typeof training.enrollments[0]["attendanceRecord"]>[];

    const presentCount = attendanceRecords.filter((r) => r.status === "present" || r.status === "late").length;

    const avg = (arr: (number | null | undefined)[]) => {
      const valid = arr.filter((n): n is number => n !== null && n !== undefined);
      return valid.length ? Math.round((valid.reduce((a, b) => a + b, 0) / valid.length) * 10) / 10 : 0;
    };

    const surveyData: SurveyData = {
      trainingTitle: training.title,
      totalEnrollments: training.enrollments.length,
      totalResponses: responses.length,
      attendanceRate: attendanceRecords.length > 0 ? Math.round((presentCount / attendanceRecords.length) * 100) : 0,
      avgScoreOverall: avg(responses.map((r) => r.scoreOverall)),
      avgScoreContent: avg(responses.map((r) => r.scoreContent)),
      avgScoreInstructor: avg(responses.map((r) => r.scoreInstructor)),
      avgScoreApplicability: avg(responses.map((r) => r.scoreApplicability)),
      avgScoreRecommend: avg(responses.map((r) => r.scoreRecommend)),
      textGoodList: responses.map((r) => r.textGood).filter(Boolean) as string[],
      textImproveList: responses.map((r) => r.textImprove).filter(Boolean) as string[],
      textExtraList: responses.map((r) => r.textExtra).filter(Boolean) as string[],
    };

    const result = await generateAiSummary(surveyData);

    // Delete old summaries and save new one
    await prisma.aiSummary.deleteMany({ where: { trainingId } });
    const summary = await prisma.aiSummary.create({
      data: {
        trainingId,
        overallSummary: result.overallSummary,
        strengths: JSON.stringify(result.strengths),
        improvements: JSON.stringify(result.improvements),
        keywords: JSON.stringify(result.keywords),
        suggestions: JSON.stringify(result.suggestions),
        model: "mock",
      },
    });

    return NextResponse.json(summary, { status: 201 });
  } catch (error) {
    console.error(error);
    return NextResponse.json({ error: "Failed to generate AI summary" }, { status: 500 });
  }
}
