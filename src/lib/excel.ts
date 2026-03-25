import * as XLSX from "xlsx";

export interface LearnerRow {
  employeeId: string;
  name: string;
  email?: string;
  phone?: string;
  department?: string;
  division?: string;
  jobTitle?: string;
  error?: string;
}

// 엑셀 컬럼명을 표준 필드명으로 매핑
const COLUMN_ALIASES: Record<string, keyof LearnerRow> = {
  // 사번 (employee ID)
  사번: "employeeId",
  사원번호: "employeeId",
  employee_id: "employeeId",
  employeeid: "employeeId",
  "employee id": "employeeId",
  // 이름
  이름: "name",
  name: "name",
  성명: "name",
  // 이메일
  이메일: "email",
  email: "email",
  "e-mail": "email",
  "e-mail주소": "email",
  // 전화번호
  전화번호: "phone",
  phone: "phone",
  휴대폰: "phone",
  연락처: "phone",
  핸드폰: "phone",
  휴대폰번호: "phone",
  // 부서 (department = 조직명/부서명)
  부서: "department",
  department: "department",
  부서명: "department",
  조직명: "department",
  // 부문 (division = 상세부문)
  division: "division",
  부문: "division",
  상세부문: "division",
  // 직급
  직급: "jobTitle",
  jobtitle: "jobTitle",
  "job title": "jobTitle",
  직책: "jobTitle",
  직위: "jobTitle",
};

export interface ParseResult {
  rows: LearnerRow[];
  errors: string[];
  duplicateEmployeeIds: string[];
}

export function parseExcelBuffer(buffer: ArrayBuffer): ParseResult {
  const workbook = XLSX.read(buffer, { type: "array" });
  const sheetName = workbook.SheetNames[0];
  const worksheet = workbook.Sheets[sheetName];
  const rawData = XLSX.utils.sheet_to_json<Record<string, unknown>>(worksheet, { defval: "" });

  const errors: string[] = [];
  const rows: LearnerRow[] = [];
  const seenIds = new Set<string>();
  const duplicateEmployeeIds: string[] = [];

  if (!rawData.length) {
    errors.push("엑셀 파일에 데이터가 없습니다.");
    return { rows, errors, duplicateEmployeeIds };
  }

  // 헤더 매핑
  const headers = Object.keys(rawData[0]);
  const fieldMap: Record<string, keyof LearnerRow> = {};
  for (const header of headers) {
    const normalized = header.trim().toLowerCase();
    if (COLUMN_ALIASES[normalized] || COLUMN_ALIASES[header.trim()]) {
      fieldMap[header] = COLUMN_ALIASES[normalized] || COLUMN_ALIASES[header.trim()];
    }
  }

  if (!Object.values(fieldMap).includes("employeeId")) {
    errors.push("필수 컬럼 '사번'이 없습니다. 컬럼명을 확인해주세요.");
  }
  if (!Object.values(fieldMap).includes("name")) {
    errors.push("필수 컬럼 '이름'이 없습니다. 컬럼명을 확인해주세요.");
  }
  if (errors.length) return { rows, errors, duplicateEmployeeIds };

  for (let i = 0; i < rawData.length; i++) {
    const raw = rawData[i];
    const row: LearnerRow = { employeeId: "", name: "" };
    const rowErrors: string[] = [];

    for (const [header, field] of Object.entries(fieldMap)) {
      (row as unknown as Record<string, unknown>)[field] = String(raw[header] ?? "").trim();
    }

    if (!row.employeeId) rowErrors.push(`${i + 2}행: 사번이 비어 있습니다.`);
    if (!row.name) rowErrors.push(`${i + 2}행: 이름이 비어 있습니다.`);

    // 이메일 형식 검사
    if (row.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(row.email)) {
      rowErrors.push(`${i + 2}행: 이메일 형식이 잘못되었습니다 (${row.email})`);
    }

    // 중복 사번 검사
    if (row.employeeId) {
      if (seenIds.has(row.employeeId)) {
        duplicateEmployeeIds.push(row.employeeId);
        rowErrors.push(`${i + 2}행: 사번 중복 (${row.employeeId})`);
      } else {
        seenIds.add(row.employeeId);
      }
    }

    if (rowErrors.length) {
      row.error = rowErrors.join(", ");
      errors.push(...rowErrors);
    }

    rows.push(row);
  }

  return { rows, errors, duplicateEmployeeIds };
}

export function generateLearnerExcel(learners: LearnerRow[]): Buffer {
  const wsData = [
    ["사번", "이름", "이메일", "전화번호", "부서", "직급"],
    ...learners.map((l) => [
      l.employeeId,
      l.name,
      l.email ?? "",
      l.phone ?? "",
      l.department ?? "",
      l.jobTitle ?? "",
    ]),
  ];
  const wb = XLSX.utils.book_new();
  const ws = XLSX.utils.aoa_to_sheet(wsData);

  // 헤더 스타일 설정
  ws["!cols"] = [
    { wch: 12 }, { wch: 12 }, { wch: 25 }, { wch: 16 }, { wch: 15 }, { wch: 10 },
  ];

  XLSX.utils.book_append_sheet(wb, ws, "교육생명단");
  return XLSX.write(wb, { type: "buffer", bookType: "xlsx" }) as Buffer;
}

export function generateAttendanceExcel(
  trainingTitle: string,
  learners: Array<{
    employeeId: string;
    name: string;
    department?: string | null;
    jobTitle?: string | null;
    attendanceStatus?: string;
  }>
): Buffer {
  const wsData = [
    [`교육명: ${trainingTitle}`],
    [],
    ["사번", "이름", "부서", "직급", "출석상태"],
    ...learners.map((l) => [
      l.employeeId,
      l.name,
      l.department ?? "",
      l.jobTitle ?? "",
      l.attendanceStatus === "present" ? "출석" : l.attendanceStatus === "late" ? "지각" : "결석",
    ]),
  ];
  const wb = XLSX.utils.book_new();
  const ws = XLSX.utils.aoa_to_sheet(wsData);
  ws["!cols"] = [{ wch: 12 }, { wch: 12 }, { wch: 15 }, { wch: 10 }, { wch: 10 }];
  XLSX.utils.book_append_sheet(wb, ws, "출석현황");
  return XLSX.write(wb, { type: "buffer", bookType: "xlsx" }) as Buffer;
}
