# HRD 통합 교육운영 관리 시스템

파르나스호텔 HRD팀을 위한 **통합 교육 스케줄링 및 교육운영 관리 애플리케이션** 프로토타입

---

## 🚀 실행 방법

### 사전 요구사항
- Node.js 18 이상 (현재 v24 확인됨)
- npm 사용 가능

### 1단계: 의존성 설치

```bash
cd hrd-training-app
npm install
```

### 2단계: 데이터베이스 초기화 (최초 1회)

```bash
# DB 마이그레이션 + 더미 데이터 자동 시드
npx prisma migrate dev
```

> 이미 dev.db가 있다면 아래 명령으로 초기화:
> ```bash
> npm run db:reset
> ```

### 3단계: 개발 서버 실행

```bash
npm run dev
```

브라우저에서 **http://localhost:3000** 접속 → 자동으로 `/dashboard`로 이동

---

## 📁 프로젝트 구조

```
hrd-training-app/
├── prisma/
│   ├── schema.prisma          # DB 스키마 (SQLite)
│   ├── seed.ts                # 더미 데이터
│   └── migrations/            # 마이그레이션 파일
├── src/
│   ├── app/
│   │   ├── (admin)/           # 관리자/운영자 화면 (사이드바 레이아웃)
│   │   │   ├── layout.tsx
│   │   │   ├── dashboard/     # 대시보드
│   │   │   ├── trainings/     # 교육 목록/상세/생성/수정/보고서
│   │   │   ├── learners/      # 교육생 목록
│   │   │   └── reports/       # 분석 & 보고
│   │   ├── survey/[token]/    # 교육생 설문 페이지 (공개 URL)
│   │   └── api/               # API Routes (REST)
│   │       ├── trainings/     # 교육 CRUD + 복사
│   │       ├── enrollments/   # 명단 등록/삭제
│   │       ├── attendance/    # 출석 관리
│   │       ├── survey/        # 설문 API
│   │       ├── notes/         # 운영 메모
│   │       ├── ai-summary/    # AI 요약 생성
│   │       └── excel/         # 엑셀 업로드/다운로드
│   ├── components/
│   │   ├── ui/                # 공통 UI 컴포넌트 (Button, Card, Dialog 등)
│   │   ├── layout/            # Sidebar, Header
│   │   ├── trainings/         # 교육 폼, 상세 탭 컴포넌트
│   │   ├── survey/            # QR코드 생성 컴포넌트
│   │   ├── charts/            # 만족도 차트 (Recharts)
│   │   └── reports/           # 보고서 클라이언트
│   ├── lib/
│   │   ├── prisma.ts          # Prisma 클라이언트 싱글톤
│   │   ├── utils.ts           # 공통 유틸리티 (날짜, 통계 계산 등)
│   │   ├── excel.ts           # 엑셀 파싱/생성 모듈 (분리됨)
│   │   └── ai.ts              # AI 요약 함수 (Mock → LLM API 교체 가능)
│   └── types/index.ts         # TypeScript 타입 정의
└── prisma.config.ts           # Prisma 설정
```

---

## 📊 화면 구성

| 화면 | 경로 | 설명 |
|------|------|------|
| 대시보드 | `/dashboard` | 전체 현황 카드, 최근 교육 목록 |
| 교육 목록 | `/trainings` | 검색/필터, 복사, 카드 뷰 |
| 교육 생성 | `/trainings/new` | 폼 기반 입력 |
| 교육 상세 | `/trainings/[id]` | 5개 탭 (개요/명단·출석/설문·결과/AI요약/메모) |
| 교육 수정 | `/trainings/[id]/edit` | 기존 데이터 기반 수정 |
| 결과 보고서 | `/trainings/[id]/report` | 인쇄용 교육 결과 보고서 |
| 교육생 목록 | `/learners` | 전체 교육생 조회 |
| 분석 & 보고 | `/reports` | 완료 교육 비교 분석 |
| **설문 (공개)** | `/survey/[token]` | 교육생 모바일 설문 페이지 |

---

## 📋 엑셀 업로드 형식

교육생 명단 엑셀 파일의 **컬럼명 예시** (첫 번째 시트 기준):

| 사번 | 이름 | 이메일 | 전화번호 | 부서 | 직급 |
|------|------|--------|----------|------|------|
| EMP001 | 홍길동 | hong@company.com | 010-1234-5678 | 영업팀 | 대리 |
| EMP002 | 이영희 | lee@company.com | 010-9876-5432 | 인사팀 | 과장 |

### 인식 가능한 컬럼명 별칭

- **사번 (필수)**: `사번`, `employee_id`, `employeeid`, `Employee ID`
- **이름 (필수)**: `이름`, `name`, `성명`
- **이메일**: `이메일`, `email`, `e-mail`
- **전화번호**: `전화번호`, `phone`, `휴대폰`, `연락처`, `핸드폰`
- **부서**: `부서`, `department`, `부서명`
- **직급**: `직급`, `jobtitle`, `직책`, `직위`

### 업로드 오류 처리

- 필수 컬럼(`사번`, `이름`) 누락 시 에러 표시
- 파일 내 중복 사번 경고
- 이메일 형식 오류 경고
- 업로드 전 미리보기 → 확인 후 등록

---

## 🗄️ 데이터베이스 관계

```
users (운영자/관리자)
  └── 담당하는 trainings (교육)

trainings (교육)
  ├── training_enrollments (수강 등록)  ←→  learners (교육생)
  │    ├── attendance_records (출석 기록)
  │    └── survey_responses (설문 응답)
  ├── training_notes (운영 메모)
  └── ai_summaries (AI 요약)

learners (교육생)
  - employee_id (사번) = 유일 식별자
  - 동명이인 허용 (사번이 다르면 다른 사람)
```

---

## 🤖 AI 요약 기능 연동

현재 `Mock 함수`로 동작합니다. **실제 LLM API**로 교체하려면:

`src/lib/ai.ts`의 `generateAiSummary` 함수 내부만 수정:

```typescript
// OpenAI 연동 예시
import OpenAI from "openai";

export async function generateAiSummary(data: SurveyData): Promise<AiSummaryResult> {
  const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });
  const response = await openai.chat.completions.create({
    model: "gpt-4o",
    messages: [{ role: "user", content: buildPrompt(data) }],
    response_format: { type: "json_object" },
  });
  return JSON.parse(response.choices[0].message.content!);
}
```

`.env`에 추가:
```
OPENAI_API_KEY=sk-...
```

---

## 👤 사용자 역할 (프로토타입)

| 역할 | 설명 | 더미 계정 |
|------|------|-----------|
| 관리자 (Admin) | 전체 데이터 관리, AI 요약, 보고서 확인 | admin@parnas.co.kr |
| 운영자 (Operator) | 교육 생성/수정, 명단 관리, 출석 체크 | hrd1@parnas.co.kr |
| 교육생 (Learner) | 설문 링크/QR로 접속, 응답 제출 | − |

> 프로토타입에서는 로그인 없이 관리자 화면으로 바로 접근합니다.

---

## 🔧 명령어 정리

```bash
npm run dev          # 개발 서버 시작 (http://localhost:3000)
npm run build        # 프로덕션 빌드
npm run db:seed      # 더미 데이터 재적재
npm run db:reset     # DB 초기화 + 재시드 (전체 삭제 후 재생성)
npm run db:studio    # Prisma Studio - DB GUI 브라우저 (http://localhost:5555)
```

---

## 📌 구현 가정 사항

1. **인증 없음**: 프로토타입이므로 로그인 없이 관리자 대시보드로 직접 접근. 실서비스에는 NextAuth.js 등 인증 추가 필요.
2. **설문 중복 방지**: 사번 기반 DB `unique` 제약으로 1회 제출 강제. 세션 기반 추가 방어는 TODO.
3. **QR 출석 미구현**: QR코드는 생성/공유 가능하나, 실제 QR 스캔 → 자동 출석 처리는 수동 출석과 연결 가능한 구조로만 설계됨.
4. **교육 상태 수동 전환**: 예정→진행중→완료는 운영자가 수동 변경. cron 기반 자동 전환은 TODO.
5. **파일 메모리 처리**: 엑셀 업로드는 서버 메모리 처리. 대용량 파일(1000명+)은 스트리밍 처리 필요.
6. **한국어 데이터**: 더미 데이터는 실제 호텔 HRD팀 운영에 가까운 가상 데이터로 구성.

---

## 🚧 TODO (추후 확장 포인트)

### 기능
- [ ] 로그인/인증 및 역할별 접근 제어 (NextAuth.js)
- [ ] 설문 미응답자 이메일/문자 리마인더 발송
- [ ] PDF 보고서 출력 (html2pdf / Puppeteer)
- [ ] 날짜 기반 교육 캘린더 뷰
- [ ] QR코드 스캔 → 자동 출석 체크
- [ ] 교육생 수강 이력 조회 화면
- [ ] 교육 상태 자동 전환 (cron)
- [ ] 설문 문항 커스터마이징
- [ ] 알림 기능 (메일/Slack)

### 인프라
- [ ] PostgreSQL 마이그레이션 (`prisma.config.ts`만 변경)
- [ ] Vercel / AWS 배포
- [ ] 파일 업로드 S3 연동
- [ ] 실시간 알림 (WebSocket / SSE)

---

## 🛠️ 기술 스택

| 구분 | 기술 | 버전 |
|------|------|------|
| 프레임워크 | Next.js (App Router) | 16.x |
| 언어 | TypeScript | 5.x |
| 스타일링 | Tailwind CSS | 4.x |
| UI 컴포넌트 | Radix UI | latest |
| 데이터베이스 | SQLite | - |
| ORM | Prisma | 6.x |
| 차트 | Recharts | 3.x |
| 엑셀 | xlsx | 0.18.x |
| QR코드 | qrcode | 1.5.x |
