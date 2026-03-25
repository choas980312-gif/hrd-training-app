import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

async function main() {
  console.log("🌱 Seeding database (beta)...");

  const pw = await bcrypt.hash("Parnas2026!", 12);

  // Demo accounts
  const accounts = [
    { email: "admin@parnas.co.kr", name: "시스템관리자", department: "인재육성팀", role: "admin" },
    { email: "hrd@parnas.co.kr", name: "HRD매니저", department: "인재육성팀", role: "hrd_manager" },
    { email: "user@parnas.co.kr", name: "일반직원", department: "마케팅팀", role: "general" },
  ] as const;

  for (const acc of accounts) {
    await prisma.user.upsert({
      where: { email: acc.email },
      update: {},
      create: {
        email: acc.email,
        passwordHash: pw,
        name: acc.name,
        department: acc.department,
        role: acc.role,
      },
    });
  }

  // Default survey template
  const existing = await prisma.surveyTemplate.findFirst({ where: { isDefault: true } });
  if (!existing) {
    await prisma.surveyTemplate.create({
      data: {
        name: "기본 교육 만족도 설문",
        description: "교육 종료 후 사용하는 표준 만족도 조사 템플릿",
        isDefault: true,
        isActive: true,
        questions: {
          create: [
            { orderIndex: 0, questionText: "교육 전반 만족도", questionType: "rating_5", isRequired: true },
            { orderIndex: 1, questionText: "강의 내용 만족도", questionType: "rating_5", isRequired: true },
            { orderIndex: 2, questionText: "강사 전달력", questionType: "rating_5", isRequired: true },
            { orderIndex: 3, questionText: "실무 활용도", questionType: "rating_5", isRequired: true },
            { orderIndex: 4, questionText: "재참여 의향", questionType: "rating_5", isRequired: true },
            { orderIndex: 5, questionText: "가장 좋았던 점", questionType: "text_long", isRequired: false },
            { orderIndex: 6, questionText: "개선이 필요한 점", questionType: "text_long", isRequired: false },
            { orderIndex: 7, questionText: "추가 의견", questionType: "text_long", isRequired: false },
          ],
        },
      },
    });
  }

  console.log("✅ 시드 완료!");
  console.log("\n데모 계정 (공통 비밀번호: Parnas2026!):");
  console.log("   admin@parnas.co.kr  → 관리자");
  console.log("   hrd@parnas.co.kr    → HRD 매니저");
  console.log("   user@parnas.co.kr   → 일반 직원");
  console.log("\n팀원들은 /register 에서 직접 회원가입 가능합니다.");
}

main()
  .catch((e) => { console.error(e); process.exit(1); })
  .finally(() => prisma.$disconnect());
