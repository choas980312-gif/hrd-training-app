import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET(_req: NextRequest, { params }: { params: Promise<{ token: string }> }) {
  try {
    const { token } = await params;
    const training = await prisma.training.findUnique({
      where: { surveyToken: token },
      select: {
        id: true,
        title: true,
        startDate: true,
        endDate: true,
        surveyStatus: true,
        instructorName: true,
        surveyTemplate: {
          include: {
            questions: { orderBy: { orderIndex: "asc" } },
          },
        },
      },
    });
    if (!training) return NextResponse.json({ error: "Not found" }, { status: 404 });
    return NextResponse.json(training);
  } catch {
    return NextResponse.json({ error: "Failed" }, { status: 500 });
  }
}

interface AnswerInput {
  questionId: string;
  scoreValue?: number | null;
  textValue?: string | null;
}

export async function POST(req: NextRequest, { params }: { params: Promise<{ token: string }> }) {
  try {
    const { token } = await params;
    const body = await req.json();
    const { employeeId, answers, ...legacyFields } = body as {
      employeeId: string;
      answers?: AnswerInput[];
      scoreOverall?: number;
      scoreContent?: number;
      scoreInstructor?: number;
      scoreApplicability?: number;
      scoreRecommend?: number;
      textGood?: string;
      textImprove?: string;
      textExtra?: string;
    };

    const training = await prisma.training.findUnique({
      where: { surveyToken: token },
      include: {
        surveyTemplate: {
          include: { questions: { orderBy: { orderIndex: "asc" } } },
        },
      },
    });
    if (!training) return NextResponse.json({ error: "교육을 찾을 수 없습니다." }, { status: 404 });
    if (training.surveyStatus !== "open") {
      return NextResponse.json({ error: "현재 설문이 오픈 상태가 아닙니다." }, { status: 400 });
    }

    // Find learner by employeeId
    const learner = await prisma.learner.findUnique({ where: { employeeId } });
    if (!learner) {
      return NextResponse.json(
        { error: "등록된 교육생 정보를 찾을 수 없습니다. 사번을 확인해주세요." },
        { status: 404 }
      );
    }

    const enrollment = await prisma.trainingEnrollment.findUnique({
      where: { trainingId_learnerId: { trainingId: training.id, learnerId: learner.id } },
    });
    if (!enrollment) {
      return NextResponse.json({ error: "해당 교육에 등록된 교육생이 아닙니다." }, { status: 400 });
    }

    // Check duplicate
    const existing = await prisma.surveyResponse.findUnique({ where: { enrollmentId: enrollment.id } });
    if (existing) {
      return NextResponse.json({ error: "이미 설문을 제출하셨습니다." }, { status: 400 });
    }

    const templateQuestions = training.surveyTemplate?.questions ?? [];
    const hasTemplateAnswers = answers && answers.length > 0 && templateQuestions.length > 0;

    // Build legacy fields: either from explicit body or mapped from template answers
    let scoreOverall: number | undefined = legacyFields.scoreOverall;
    let scoreContent: number | undefined = legacyFields.scoreContent;
    let scoreInstructor: number | undefined = legacyFields.scoreInstructor;
    let scoreApplicability: number | undefined = legacyFields.scoreApplicability;
    let scoreRecommend: number | undefined = legacyFields.scoreRecommend;
    let textGood: string | null = legacyFields.textGood ?? null;
    let textImprove: string | null = legacyFields.textImprove ?? null;
    let textExtra: string | null = legacyFields.textExtra ?? null;

    // If template-based answers provided, try to map first question's score to scoreOverall for compat
    if (hasTemplateAnswers && answers) {
      const firstRatingAnswer = answers.find(
        (a) => a.scoreValue != null
      );
      if (firstRatingAnswer && scoreOverall === undefined) {
        scoreOverall = firstRatingAnswer.scoreValue ?? undefined;
      }
    }

    const response = await prisma.surveyResponse.create({
      data: {
        enrollmentId: enrollment.id,
        scoreOverall: scoreOverall ?? null,
        scoreContent: scoreContent ?? null,
        scoreInstructor: scoreInstructor ?? null,
        scoreApplicability: scoreApplicability ?? null,
        scoreRecommend: scoreRecommend ?? null,
        textGood: textGood || null,
        textImprove: textImprove || null,
        textExtra: textExtra || null,
        submittedAt: new Date(),
      },
    });

    // Save per-question answers if template answers provided
    if (hasTemplateAnswers && answers) {
      const answerData = answers
        .filter((a) => a.questionId)
        .map((a) => ({
          responseId: response.id,
          questionId: a.questionId,
          scoreValue: a.scoreValue ?? null,
          textValue: a.textValue ?? null,
        }));

      if (answerData.length > 0) {
        await prisma.surveyResponseAnswer.createMany({ data: answerData });
      }
    }

    return NextResponse.json({ success: true, id: response.id }, { status: 201 });
  } catch (error) {
    console.error(error);
    return NextResponse.json({ error: "Failed to submit survey" }, { status: 500 });
  }
}
