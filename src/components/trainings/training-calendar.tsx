"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { TRAINING_STATUS_MAP } from "@/lib/utils";

interface Training {
  id: string;
  title: string;
  startDate: string;
  endDate: string;
  status: string;
  trainingType: string;
  location?: string | null;
  _count: { enrollments: number };
}

interface Props {
  trainings: Training[];
}

const DAY_LABELS = ["일", "월", "화", "수", "목", "금", "토"];

export function TrainingCalendar({ trainings }: Props) {
  const router = useRouter();
  const today = new Date();
  const [viewYear, setViewYear] = useState(today.getFullYear());
  const [viewMonth, setViewMonth] = useState(today.getMonth());

  function navigate(delta: number) {
    const d = new Date(viewYear, viewMonth + delta, 1);
    setViewYear(d.getFullYear());
    setViewMonth(d.getMonth());
  }

  // Build calendar grid
  const firstDay = new Date(viewYear, viewMonth, 1);
  const lastDay = new Date(viewYear, viewMonth + 1, 0);
  const startDow = firstDay.getDay(); // 0=Sun
  const daysInMonth = lastDay.getDate();

  // Map trainings to days they fall on within this month
  const trainingsByDay: Record<number, Training[]> = {};
  for (const t of trainings) {
    const start = new Date(t.startDate);
    const end = new Date(t.endDate);
    // check each day in this month
    for (let d = 1; d <= daysInMonth; d++) {
      const dayDate = new Date(viewYear, viewMonth, d);
      if (dayDate >= new Date(start.getFullYear(), start.getMonth(), start.getDate()) &&
          dayDate <= new Date(end.getFullYear(), end.getMonth(), end.getDate())) {
        if (!trainingsByDay[d]) trainingsByDay[d] = [];
        // avoid duplicates
        if (!trainingsByDay[d].find((x) => x.id === t.id)) {
          trainingsByDay[d].push(t);
        }
      }
    }
  }

  // Build grid of weeks
  const cells: (number | null)[] = [
    ...Array(startDow).fill(null),
    ...Array.from({ length: daysInMonth }, (_, i) => i + 1),
  ];
  // Pad to full weeks
  while (cells.length % 7 !== 0) cells.push(null);

  const weeks: (number | null)[][] = [];
  for (let i = 0; i < cells.length; i += 7) {
    weeks.push(cells.slice(i, i + 7));
  }

  const isToday = (d: number) =>
    today.getFullYear() === viewYear &&
    today.getMonth() === viewMonth &&
    today.getDate() === d;

  const label = new Date(viewYear, viewMonth, 1).toLocaleDateString("ko-KR", {
    year: "numeric",
    month: "long",
  });

  return (
    <div>
      {/* Header */}
      <div className="flex items-center gap-3 mb-4">
        <Button variant="outline" size="sm" onClick={() => navigate(-1)}>
          <ChevronLeft className="h-4 w-4" />
        </Button>
        <span className="text-lg font-semibold text-gray-900 min-w-[120px] text-center">{label}</span>
        <Button variant="outline" size="sm" onClick={() => navigate(1)}>
          <ChevronRight className="h-4 w-4" />
        </Button>
        {(viewYear !== today.getFullYear() || viewMonth !== today.getMonth()) && (
          <Button variant="ghost" size="sm" className="text-blue-600"
            onClick={() => { setViewYear(today.getFullYear()); setViewMonth(today.getMonth()); }}>
            이번 달
          </Button>
        )}
      </div>

      {/* Grid */}
      <div className="border border-gray-200 rounded-lg overflow-hidden">
        {/* Day labels */}
        <div className="grid grid-cols-7 bg-gray-50 border-b border-gray-200">
          {DAY_LABELS.map((d, i) => (
            <div key={d} className={`py-2 text-center text-xs font-medium ${i === 0 ? "text-red-500" : i === 6 ? "text-blue-500" : "text-gray-500"}`}>
              {d}
            </div>
          ))}
        </div>

        {/* Weeks */}
        {weeks.map((week, wi) => (
          <div key={wi} className="grid grid-cols-7 border-b border-gray-100 last:border-b-0">
            {week.map((day, di) => (
              <div
                key={di}
                className={`min-h-[90px] p-1.5 border-r border-gray-100 last:border-r-0 ${
                  day === null ? "bg-gray-50/50" : ""
                }`}
              >
                {day !== null && (
                  <>
                    <div className={`text-xs font-medium mb-1 w-6 h-6 flex items-center justify-center rounded-full ${
                      isToday(day)
                        ? "bg-blue-600 text-white"
                        : di === 0
                        ? "text-red-500"
                        : di === 6
                        ? "text-blue-500"
                        : "text-gray-700"
                    }`}>
                      {day}
                    </div>
                    <div className="space-y-0.5">
                      {(trainingsByDay[day] ?? []).slice(0, 3).map((t) => {
                        const statusInfo = TRAINING_STATUS_MAP[t.status] ?? { label: t.status, color: "bg-gray-100 text-gray-700" };
                        return (
                          <button
                            key={t.id}
                            onClick={() => router.push(`/trainings/${t.id}`)}
                            className={`w-full text-left text-xs px-1.5 py-0.5 rounded truncate font-medium cursor-pointer hover:opacity-80 transition-opacity ${
                              t.status === "scheduled" ? "bg-blue-100 text-blue-800" :
                              t.status === "ongoing" ? "bg-green-100 text-green-800" :
                              t.status === "completed" ? "bg-gray-200 text-gray-700" :
                              "bg-red-100 text-red-700"
                            }`}
                            title={t.title}
                          >
                            {t.title}
                          </button>
                        );
                      })}
                      {(trainingsByDay[day] ?? []).length > 3 && (
                        <div className="text-xs text-gray-400 px-1">
                          +{(trainingsByDay[day] ?? []).length - 3}개 더
                        </div>
                      )}
                    </div>
                  </>
                )}
              </div>
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}
