import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export const TRAINING_STATUS_MAP: Record<string, { label: string; color: string }> = {
  scheduled: { label: "예정", color: "bg-blue-100 text-blue-800" },
  ongoing: { label: "진행중", color: "bg-green-100 text-green-800" },
  completed: { label: "완료", color: "bg-gray-100 text-gray-700" },
  cancelled: { label: "취소", color: "bg-red-100 text-red-700" },
};

export const TRAINING_TYPE_MAP: Record<string, string> = {
  offline: "오프라인",
  online: "온라인",
  blended: "혼합",
};

export const SURVEY_STATUS_MAP: Record<string, { label: string; color: string }> = {
  hidden: { label: "비공개", color: "bg-gray-100 text-gray-700" },
  open: { label: "오픈", color: "bg-green-100 text-green-700" },
  closed: { label: "마감", color: "bg-orange-100 text-orange-700" },
};

export const ATTENDANCE_STATUS_MAP: Record<string, { label: string; color: string }> = {
  present: { label: "출석", color: "bg-green-100 text-green-800" },
  absent: { label: "결석", color: "bg-red-100 text-red-800" },
  late: { label: "지각", color: "bg-yellow-100 text-yellow-800" },
};

export function formatDate(date: Date | string, format = "short") {
  const d = new Date(date);
  if (format === "short") {
    return d.toLocaleDateString("ko-KR", { year: "numeric", month: "2-digit", day: "2-digit" });
  }
  if (format === "datetime") {
    return d.toLocaleDateString("ko-KR", { year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit" });
  }
  return d.toLocaleDateString("ko-KR");
}

export function calcAttendanceRate(records: Array<{ status: string }>) {
  if (!records.length) return 0;
  const present = records.filter((r) => r.status === "present" || r.status === "late").length;
  return Math.round((present / records.length) * 100);
}

export function calcSurveyResponseRate(enrollments: number, responses: number) {
  if (!enrollments) return 0;
  return Math.round((responses / enrollments) * 100);
}

export function calcAverageScore(scores: (number | null | undefined)[]) {
  const valid = scores.filter((s): s is number => s !== null && s !== undefined);
  if (!valid.length) return 0;
  return Math.round((valid.reduce((a, b) => a + b, 0) / valid.length) * 10) / 10;
}
