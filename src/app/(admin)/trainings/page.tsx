"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Header } from "@/components/layout/header";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent } from "@/components/ui/card";
import {
  Plus, Search, Calendar, MapPin, User, Users,
  Copy, Pencil, ArrowRight, LayoutList, CalendarDays
} from "lucide-react";
import {
  TRAINING_STATUS_MAP, TRAINING_TYPE_MAP, SURVEY_STATUS_MAP,
  formatDate
} from "@/lib/utils";
import { TrainingCalendar } from "@/components/trainings/training-calendar";
import type { Training } from "@/types";

const STATUS_OPTIONS = [
  { value: "", label: "전체 상태" },
  { value: "scheduled", label: "예정" },
  { value: "ongoing", label: "진행중" },
  { value: "completed", label: "완료" },
];

const TYPE_OPTIONS = [
  { value: "", label: "전체 유형" },
  { value: "offline", label: "오프라인" },
  { value: "online", label: "온라인" },
  { value: "blended", label: "혼합" },
];

export default function TrainingsPage() {
  const [trainings, setTrainings] = useState<(Training & { _count: { enrollments: number } })[]>([]);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [typeFilter, setTypeFilter] = useState("");
  const [loading, setLoading] = useState(true);
  const [view, setView] = useState<"list" | "calendar">("list");

  useEffect(() => {
    fetchTrainings();
  }, []);

  async function fetchTrainings() {
    setLoading(true);
    try {
      const res = await fetch("/api/trainings");
      const data = await res.json();
      setTrainings(data);
    } finally {
      setLoading(false);
    }
  }

  async function handleCopy(id: string) {
    if (!confirm("이 교육을 복사하여 새 교육을 생성하시겠습니까?")) return;
    const res = await fetch(`/api/trainings/${id}/copy`, { method: "POST" });
    if (res.ok) {
      fetchTrainings();
      alert("교육이 복사되었습니다.");
    }
  }

  const filtered = trainings.filter((t) => {
    const matchSearch =
      !search ||
      t.title.toLowerCase().includes(search.toLowerCase()) ||
      t.instructorName?.toLowerCase().includes(search.toLowerCase()) ||
      t.location?.toLowerCase().includes(search.toLowerCase());
    const matchStatus = !statusFilter || t.status === statusFilter;
    const matchType = !typeFilter || t.trainingType === typeFilter;
    return matchSearch && matchStatus && matchType;
  });

  return (
    <div>
      <Header title="교육 관리" subtitle="교육 일정을 관리하고 현황을 파악하세요" />
      <div className="p-6">
        {/* Toolbar */}
        <div className="flex flex-col sm:flex-row gap-3 mb-6">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
            <Input
              placeholder="교육명, 강사명, 장소로 검색..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-9"
            />
          </div>
          <div className="flex gap-2">
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="h-9 rounded-md border border-gray-300 bg-white px-3 text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              {STATUS_OPTIONS.map((o) => (
                <option key={o.value} value={o.value}>{o.label}</option>
              ))}
            </select>
            <select
              value={typeFilter}
              onChange={(e) => setTypeFilter(e.target.value)}
              className="h-9 rounded-md border border-gray-300 bg-white px-3 text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              {TYPE_OPTIONS.map((o) => (
                <option key={o.value} value={o.value}>{o.label}</option>
              ))}
            </select>
            {/* View toggle */}
            <div className="flex border border-gray-300 rounded-md overflow-hidden">
              <button
                onClick={() => setView("list")}
                className={`px-2.5 py-1.5 flex items-center gap-1 text-sm transition-colors ${
                  view === "list" ? "bg-blue-600 text-white" : "bg-white text-gray-600 hover:bg-gray-50"
                }`}
              >
                <LayoutList className="h-4 w-4" />
              </button>
              <button
                onClick={() => setView("calendar")}
                className={`px-2.5 py-1.5 flex items-center gap-1 text-sm transition-colors border-l border-gray-300 ${
                  view === "calendar" ? "bg-blue-600 text-white" : "bg-white text-gray-600 hover:bg-gray-50"
                }`}
              >
                <CalendarDays className="h-4 w-4" />
              </button>
            </div>
            <Link href="/trainings/new">
              <Button>
                <Plus className="h-4 w-4" />
                교육 생성
              </Button>
            </Link>
          </div>
        </div>

        {loading ? (
          <div className="text-center py-20 text-gray-400">불러오는 중...</div>
        ) : view === "calendar" ? (
          <TrainingCalendar trainings={trainings} />
        ) : (
          <>
            <p className="text-sm text-gray-500 mb-4">총 {filtered.length}건의 교육</p>
            {filtered.length === 0 ? (
              <div className="text-center py-20">
                <CalendarDays className="mx-auto h-10 w-10 text-gray-300 mb-3" />
                <p className="text-gray-400">교육이 없습니다.</p>
                <Link href="/trainings/new">
                  <Button variant="outline" className="mt-3">새 교육 만들기</Button>
                </Link>
              </div>
            ) : (
              <div className="grid gap-4">
                {filtered.map((training) => {
                  const statusInfo = TRAINING_STATUS_MAP[training.status];
                  const surveyInfo = SURVEY_STATUS_MAP[training.surveyStatus];
                  return (
                    <Card key={training.id} className="hover:shadow-md transition-shadow">
                      <CardContent className="p-0">
                        <div className="flex items-start gap-4 p-5">
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-2 flex-wrap mb-2">
                              <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ${statusInfo.color}`}>
                                {statusInfo.label}
                              </span>
                              <span className="inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium bg-gray-100 text-gray-700">
                                {TRAINING_TYPE_MAP[training.trainingType]}
                              </span>
                              <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ${surveyInfo.color}`}>
                                설문 {surveyInfo.label}
                              </span>
                            </div>
                            <h3 className="text-base font-semibold text-gray-900 mb-2 truncate">
                              {training.title}
                            </h3>
                            <div className="flex flex-wrap gap-x-4 gap-y-1 text-sm text-gray-500">
                              <span className="flex items-center gap-1.5">
                                <Calendar className="h-3.5 w-3.5" />
                                {formatDate(training.startDate, "datetime")}
                              </span>
                              {training.location && (
                                <span className="flex items-center gap-1.5">
                                  <MapPin className="h-3.5 w-3.5" />
                                  {training.location}
                                </span>
                              )}
                              {training.instructorName && (
                                <span className="flex items-center gap-1.5">
                                  <User className="h-3.5 w-3.5" />
                                  {training.instructorName}
                                </span>
                              )}
                              <span className="flex items-center gap-1.5">
                                <Users className="h-3.5 w-3.5" />
                                {training._count.enrollments}명
                                {training.maxAttendees ? ` / ${training.maxAttendees}명` : ""}
                              </span>
                            </div>
                            {training.description && (
                              <p className="mt-2 text-sm text-gray-400 line-clamp-1">{training.description}</p>
                            )}
                          </div>
                          <div className="flex flex-col gap-2 flex-shrink-0">
                            <Link href={`/trainings/${training.id}`}>
                              <Button size="sm" variant="outline" className="w-full gap-1">
                                상세 <ArrowRight className="h-3.5 w-3.5" />
                              </Button>
                            </Link>
                            <Link href={`/trainings/${training.id}/edit`}>
                              <Button size="sm" variant="ghost" className="w-full gap-1">
                                <Pencil className="h-3.5 w-3.5" /> 수정
                              </Button>
                            </Link>
                            <Button
                              size="sm"
                              variant="ghost"
                              className="gap-1"
                              onClick={() => handleCopy(training.id)}
                            >
                              <Copy className="h-3.5 w-3.5" /> 복사
                            </Button>
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  );
                })}
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
