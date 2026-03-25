"use client";

import { useRouter } from "next/navigation";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";

interface Props {
  year: number;
  month: number;
}

export function DashboardMonthSelector({ year, month }: Props) {
  const router = useRouter();

  function navigate(deltaMonth: number) {
    const d = new Date(year, month - 1 + deltaMonth, 1);
    router.push(`/dashboard?year=${d.getFullYear()}&month=${d.getMonth() + 1}`);
  }

  function goToday() {
    const today = new Date();
    router.push(`/dashboard?year=${today.getFullYear()}&month=${today.getMonth() + 1}`);
  }

  const today = new Date();
  const isCurrentMonth = today.getFullYear() === year && today.getMonth() + 1 === month;

  const label = new Date(year, month - 1, 1).toLocaleDateString("ko-KR", {
    year: "numeric",
    month: "long",
  });

  return (
    <div className="flex items-center gap-3">
      <Button variant="outline" size="sm" onClick={() => navigate(-1)}>
        <ChevronLeft className="h-4 w-4" />
      </Button>
      <span className="text-lg font-semibold text-gray-900 min-w-[120px] text-center">{label}</span>
      <Button variant="outline" size="sm" onClick={() => navigate(1)}>
        <ChevronRight className="h-4 w-4" />
      </Button>
      {!isCurrentMonth && (
        <Button variant="ghost" size="sm" className="text-blue-600" onClick={goToday}>
          이번 달
        </Button>
      )}
    </div>
  );
}
