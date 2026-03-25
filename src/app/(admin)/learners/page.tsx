"use client";

import { useEffect, useState, useMemo } from "react";
import { Header } from "@/components/layout/header";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Search, X } from "lucide-react";
import { formatDate } from "@/lib/utils";

interface Learner {
  id: string;
  employeeId: string;
  name: string;
  division?: string | null;
  department?: string | null;
  position?: string | null;
  phone?: string | null;
  email?: string | null;
  notes?: string | null;
  createdAt: string;
  _count: { enrollments: number };
}

export default function LearnersPage() {
  const [learners, setLearners] = useState<Learner[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [filterDivision, setFilterDivision] = useState("");
  const [filterDepartment, setFilterDepartment] = useState("");
  const [filterPosition, setFilterPosition] = useState("");

  useEffect(() => {
    fetch("/api/learners")
      .then((r) => r.json())
      .then((data) => { setLearners(data); setLoading(false); });
  }, []);

  const divisions = useMemo(() =>
    [...new Set(learners.map((l) => l.division).filter(Boolean) as string[])].sort(),
    [learners]
  );
  const departments = useMemo(() =>
    [...new Set(learners.map((l) => l.department).filter(Boolean) as string[])].sort(),
    [learners]
  );
  const positions = useMemo(() =>
    [...new Set(learners.map((l) => l.position).filter(Boolean) as string[])].sort(),
    [learners]
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return learners.filter((l) => {
      if (q) {
        const match =
          l.name.toLowerCase().includes(q) ||
          l.employeeId.toLowerCase().includes(q) ||
          (l.phone ?? "").replace(/-/g, "").includes(q.replace(/-/g, ""));
        if (!match) return false;
      }
      if (filterDivision && l.division !== filterDivision) return false;
      if (filterDepartment && l.department !== filterDepartment) return false;
      if (filterPosition && l.position !== filterPosition) return false;
      return true;
    });
  }, [learners, search, filterDivision, filterDepartment, filterPosition]);

  const hasFilter = search || filterDivision || filterDepartment || filterPosition;

  function resetFilters() {
    setSearch("");
    setFilterDivision("");
    setFilterDepartment("");
    setFilterPosition("");
  }

  return (
    <div>
      <Header title="교육생 관리" subtitle="등록된 교육생 목록을 조회합니다" />
      <div className="p-6 space-y-4">
        {/* Search & Filters */}
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
            <Input
              placeholder="이름, 사번, 전화번호로 검색..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-9"
            />
          </div>
          <select
            value={filterDivision}
            onChange={(e) => setFilterDivision(e.target.value)}
            className="h-9 rounded-md border border-gray-300 bg-white px-3 text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-blue-500"
          >
            <option value="">전체 부문</option>
            {divisions.map((d) => <option key={d} value={d}>{d}</option>)}
          </select>
          <select
            value={filterDepartment}
            onChange={(e) => setFilterDepartment(e.target.value)}
            className="h-9 rounded-md border border-gray-300 bg-white px-3 text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-blue-500"
          >
            <option value="">전체 부서</option>
            {departments.map((d) => <option key={d} value={d}>{d}</option>)}
          </select>
          <select
            value={filterPosition}
            onChange={(e) => setFilterPosition(e.target.value)}
            className="h-9 rounded-md border border-gray-300 bg-white px-3 text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-blue-500"
          >
            <option value="">전체 직급</option>
            {positions.map((p) => <option key={p} value={p}>{p}</option>)}
          </select>
          {hasFilter && (
            <Button variant="ghost" size="sm" onClick={resetFilters} className="gap-1 text-gray-500">
              <X className="h-3.5 w-3.5" /> 초기화
            </Button>
          )}
        </div>

        <p className="text-sm text-gray-500">
          {hasFilter
            ? `${filtered.length}명 검색됨 (전체 ${learners.length}명)`
            : `전체 ${learners.length}명`}
        </p>

        <Card>
          <CardContent className="p-0">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-gray-50 border-b border-gray-100">
                  <tr>
                    <th className="px-4 py-3 text-left font-medium text-gray-500 text-xs uppercase">사번</th>
                    <th className="px-4 py-3 text-left font-medium text-gray-500 text-xs uppercase">이름</th>
                    <th className="px-4 py-3 text-left font-medium text-gray-500 text-xs uppercase">부문</th>
                    <th className="px-4 py-3 text-left font-medium text-gray-500 text-xs uppercase">부서</th>
                    <th className="px-4 py-3 text-left font-medium text-gray-500 text-xs uppercase">직급</th>
                    <th className="px-4 py-3 text-left font-medium text-gray-500 text-xs uppercase">전화번호</th>
                    <th className="px-4 py-3 text-left font-medium text-gray-500 text-xs uppercase">이메일</th>
                    <th className="px-4 py-3 text-left font-medium text-gray-500 text-xs uppercase">수강</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {loading ? (
                    <tr><td colSpan={8} className="px-4 py-12 text-center text-gray-400">불러오는 중...</td></tr>
                  ) : filtered.length === 0 ? (
                    <tr><td colSpan={8} className="px-4 py-12 text-center text-gray-400">교육생이 없습니다.</td></tr>
                  ) : filtered.map((learner) => (
                    <tr key={learner.id} className="hover:bg-gray-50">
                      <td className="px-4 py-3 font-mono text-xs text-gray-500">{learner.employeeId}</td>
                      <td className="px-4 py-3 font-medium text-gray-900">{learner.name}</td>
                      <td className="px-4 py-3 text-gray-600 text-xs">{learner.division ?? "−"}</td>
                      <td className="px-4 py-3 text-gray-600">{learner.department ?? "−"}</td>
                      <td className="px-4 py-3 text-gray-600">{learner.position ?? "−"}</td>
                      <td className="px-4 py-3 text-gray-500 text-xs">{learner.phone ?? "−"}</td>
                      <td className="px-4 py-3 text-gray-500 text-xs">{learner.email ?? "−"}</td>
                      <td className="px-4 py-3">
                        <span className="inline-flex items-center rounded-full bg-blue-100 text-blue-800 px-2 py-0.5 text-xs font-medium">
                          {learner._count.enrollments}건
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
