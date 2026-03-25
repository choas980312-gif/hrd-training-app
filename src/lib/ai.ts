/**
 * AI 요약 모듈
 * - 현재: Mock 구현 (랜덤 요약 생성)
 * - 교체 방법: generateAiSummary 함수 내부에서 OpenAI / Claude API 호출로 변경
 */

export interface SurveyData {
  trainingTitle: string;
  totalEnrollments: number;
  totalResponses: number;
  attendanceRate: number;
  avgScoreOverall: number;
  avgScoreContent: number;
  avgScoreInstructor: number;
  avgScoreApplicability: number;
  avgScoreRecommend: number;
  textGoodList: string[];
  textImproveList: string[];
  textExtraList: string[];
}

export interface AiSummaryResult {
  overallSummary: string;
  strengths: string[];
  improvements: string[];
  keywords: string[];
  suggestions: string[];
}

/**
 * Mock AI 요약 함수
 * 실제 LLM API로 교체할 때는 이 함수의 구현만 변경하면 됩니다.
 */
export async function generateAiSummary(data: SurveyData): Promise<AiSummaryResult> {
  // TODO: OpenAI API 연동 예시
  // const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });
  // const response = await openai.chat.completions.create({
  //   model: "gpt-4o",
  //   messages: [{ role: "user", content: buildPrompt(data) }],
  // });

  // Mock 구현 - 실제 데이터 기반으로 요약 생성
  await new Promise((r) => setTimeout(r, 1000)); // 실제 API 호출 시뮬레이션

  const avgScore = (
    data.avgScoreOverall +
    data.avgScoreContent +
    data.avgScoreInstructor +
    data.avgScoreApplicability +
    data.avgScoreRecommend
  ) / 5;

  const scoreText = avgScore >= 4.5 ? "매우 높은" : avgScore >= 4.0 ? "높은" : avgScore >= 3.5 ? "양호한" : "보통 수준의";
  const responseRateText = Math.round((data.totalResponses / data.totalEnrollments) * 100);

  const overallSummary = `'${data.trainingTitle}' 교육은 전체 ${data.totalEnrollments}명 수강 중 ${data.totalResponses}명이 설문에 참여하여 ${responseRateText}%의 응답률을 기록했습니다. 출석률은 ${data.attendanceRate}%이며, 전반적인 교육 만족도는 평균 ${avgScore.toFixed(1)}점으로 ${scoreText} 만족도를 보였습니다. 특히 강사 전달력(${data.avgScoreInstructor.toFixed(1)}점)과 교육 내용(${data.avgScoreContent.toFixed(1)}점)에서 강점이 확인되었습니다.`;

  const strengths: string[] = [];
  if (data.avgScoreInstructor >= 4.0) strengths.push(`강사 전달력 우수 (평균 ${data.avgScoreInstructor.toFixed(1)}점)`);
  if (data.avgScoreContent >= 4.0) strengths.push(`교육 내용 충실도 높음 (평균 ${data.avgScoreContent.toFixed(1)}점)`);
  if (data.attendanceRate >= 85) strengths.push(`높은 참석률 확보 (${data.attendanceRate}%)`);
  if (data.avgScoreRecommend >= 4.0) strengths.push(`높은 재참여 의향 (평균 ${data.avgScoreRecommend.toFixed(1)}점)`);
  if (data.avgScoreApplicability >= 4.0) strengths.push(`실무 활용 가능성 높음 (평균 ${data.avgScoreApplicability.toFixed(1)}점)`);

  while (strengths.length < 3) {
    strengths.push(["교육생들의 적극적인 참여", "체계적인 교육 구성", "현장 적용 가능한 실무 중심 내용"][strengths.length]);
  }

  const improvements: string[] = [];
  if (data.avgScoreApplicability < 4.0) improvements.push(`실무 활용 연계 강화 필요 (현재 ${data.avgScoreApplicability.toFixed(1)}점)`);
  if (responseRateText < 80) improvements.push(`설문 응답률 제고 필요 (현재 ${responseRateText}%)`);
  if (data.attendanceRate < 85) improvements.push(`참석률 향상 방안 모색 (현재 ${data.attendanceRate}%)`);
  if (improvements.length < 3) improvements.push("교육 시간 및 일정 최적화 검토", "교육 후 follow-up 프로그램 강화 필요", "개인 맞춤형 학습 지원 방안 검토");

  // 서술형 의견 키워드 추출 (Mock)
  const allTexts = [...data.textGoodList, ...data.textImproveList].join(" ");
  const mockKeywords = ["실무활용", "강사", "내용구성", "참여도", "시간관리", "실습", "네트워킹", "심화학습"];
  const keywords = mockKeywords.filter(() => Math.random() > 0.4).slice(0, 5);
  if (keywords.length < 3) keywords.push("교육품질", "만족도", "교육환경");

  const suggestions = [
    `다음 교육에서는 실습/워크숍 시간 비율을 현재보다 15~20% 확대하여 실무 적용력 강화 권장`,
    `설문 응답률 향상을 위해 교육 종료 직전 현장 설문 시간 배정 (5~10분) 적극 검토`,
    `반복 교육 수요를 고려하여 온라인 보충 학습 자료(녹화 강의/PDF) 제공 검토`,
    `미응답자 대상 1~2일 후 개별 리마인더 발송 운영 체계 구축`,
  ];

  return {
    overallSummary,
    strengths: strengths.slice(0, 3),
    improvements: improvements.slice(0, 3),
    keywords,
    suggestions,
  };
}

export function buildPrompt(data: SurveyData): string {
  return `
다음 HRD 교육 만족도 조사 결과를 분석하여 요약해주세요.

교육명: ${data.trainingTitle}
수강인원: ${data.totalEnrollments}명 / 응답자: ${data.totalResponses}명 / 출석률: ${data.attendanceRate}%

[평균 점수 (5점 만점)]
- 전반 만족도: ${data.avgScoreOverall}
- 강의 내용: ${data.avgScoreContent}
- 강사 전달력: ${data.avgScoreInstructor}
- 실무 활용도: ${data.avgScoreApplicability}
- 재참여 의향: ${data.avgScoreRecommend}

[좋았던 점 의견]
${data.textGoodList.join("\n")}

[개선 사항 의견]
${data.textImproveList.join("\n")}

위 데이터를 바탕으로 다음 항목을 JSON 형식으로 답변해주세요:
- overallSummary: 전체 요약 (2~3문장)
- strengths: 강점 3가지 (배열)
- improvements: 개선 포인트 3가지 (배열)
- keywords: 핵심 키워드 5가지 (배열)
- suggestions: 다음 교육 운영 제안사항 3~4가지 (배열)
`.trim();
}
