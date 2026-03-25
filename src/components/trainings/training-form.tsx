"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import type { Training, User } from "@/types";

interface TrainingFormProps {
  training?: Training;
  operators: User[];
}

export function TrainingForm({ training, operators }: TrainingFormProps) {
  const router = useRouter();
  const isEdit = !!training;
  const [saving, setSaving] = useState(false);

  const [form, setForm] = useState({
    title: training?.title ?? "",
    description: training?.description ?? "",
    startDate: training?.startDate ? new Date(training.startDate).toISOString().slice(0, 16) : "",
    endDate: training?.endDate ? new Date(training.endDate).toISOString().slice(0, 16) : "",
    location: training?.location ?? "",
    instructorName: training?.instructorName ?? "",
    trainingType: training?.trainingType ?? "offline",
    status: training?.status ?? "scheduled",
    maxAttendees: training?.maxAttendees?.toString() ?? "",
    surveyStatus: training?.surveyStatus ?? "hidden",
    operatorId: training?.operatorId ?? "",
  });

  function handleChange(e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) {
    setForm((prev) => ({ ...prev, [e.target.name]: e.target.value }));
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!form.title || !form.startDate || !form.endDate) {
      alert("교육명, 시작일, 종료일은 필수입니다.");
      return;
    }
    setSaving(true);
    try {
      const body = {
        ...form,
        maxAttendees: form.maxAttendees ? parseInt(form.maxAttendees) : null,
        operatorId: form.operatorId || null,
      };
      const url = isEdit ? `/api/trainings/${training.id}` : "/api/trainings";
      const method = isEdit ? "PATCH" : "POST";
      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      if (!res.ok) throw new Error(await res.text());
      const saved = await res.json();
      router.push(`/trainings/${saved.id}`);
    } catch (err: unknown) {
      alert("저장 중 오류가 발생했습니다: " + (err instanceof Error ? err.message : String(err)));
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      <Card>
        <CardHeader><CardTitle>기본 정보</CardTitle></CardHeader>
        <CardContent className="space-y-4">
          <div>
            <Label htmlFor="title">교육명 *</Label>
            <Input id="title" name="title" value={form.title} onChange={handleChange} placeholder="예: 2026년 상반기 CS 교육" className="mt-1" />
          </div>
          <div>
            <Label htmlFor="description">교육 설명</Label>
            <Textarea id="description" name="description" value={form.description} onChange={handleChange} placeholder="교육 목표, 대상, 내용 등을 입력하세요" className="mt-1" rows={3} />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <Label htmlFor="startDate">시작 일시 *</Label>
              <Input id="startDate" name="startDate" type="datetime-local" value={form.startDate} onChange={handleChange} className="mt-1" />
            </div>
            <div>
              <Label htmlFor="endDate">종료 일시 *</Label>
              <Input id="endDate" name="endDate" type="datetime-local" value={form.endDate} onChange={handleChange} className="mt-1" />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <Label htmlFor="location">교육 장소</Label>
              <Input id="location" name="location" value={form.location} onChange={handleChange} placeholder="장소 입력" className="mt-1" />
            </div>
            <div>
              <Label htmlFor="instructorName">강사명</Label>
              <Input id="instructorName" name="instructorName" value={form.instructorName} onChange={handleChange} placeholder="강사명 입력" className="mt-1" />
            </div>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader><CardTitle>교육 설정</CardTitle></CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <Label htmlFor="trainingType">교육 유형</Label>
              <select id="trainingType" name="trainingType" value={form.trainingType} onChange={handleChange}
                className="mt-1 flex h-9 w-full rounded-md border border-gray-300 bg-white px-3 py-1 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500">
                <option value="offline">오프라인</option>
                <option value="online">온라인</option>
                <option value="blended">혼합</option>
              </select>
            </div>
            <div>
              <Label htmlFor="status">교육 상태</Label>
              <select id="status" name="status" value={form.status} onChange={handleChange}
                className="mt-1 flex h-9 w-full rounded-md border border-gray-300 bg-white px-3 py-1 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500">
                <option value="scheduled">예정</option>
                <option value="ongoing">진행중</option>
                <option value="completed">완료</option>
                <option value="cancelled">취소</option>
              </select>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <Label htmlFor="maxAttendees">최대 인원</Label>
              <Input id="maxAttendees" name="maxAttendees" type="number" value={form.maxAttendees} onChange={handleChange} placeholder="제한 없으면 비워두세요" className="mt-1" />
            </div>
            <div>
              <Label htmlFor="surveyStatus">설문 상태</Label>
              <select id="surveyStatus" name="surveyStatus" value={form.surveyStatus} onChange={handleChange}
                className="mt-1 flex h-9 w-full rounded-md border border-gray-300 bg-white px-3 py-1 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500">
                <option value="hidden">비공개</option>
                <option value="open">오픈</option>
                <option value="closed">마감</option>
              </select>
            </div>
          </div>
          <div>
            <Label htmlFor="operatorId">담당 운영자</Label>
            <select id="operatorId" name="operatorId" value={form.operatorId} onChange={handleChange}
              className="mt-1 flex h-9 w-full rounded-md border border-gray-300 bg-white px-3 py-1 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500">
              <option value="">미지정</option>
              {operators.map((op) => (
                <option key={op.id} value={op.id}>{op.name} ({op.role === "admin" ? "관리자" : "운영자"})</option>
              ))}
            </select>
          </div>
        </CardContent>
      </Card>

      <div className="flex gap-3">
        <Button type="submit" disabled={saving}>
          {saving ? "저장 중..." : isEdit ? "수정 저장" : "교육 생성"}
        </Button>
        <Button type="button" variant="outline" onClick={() => router.back()}>취소</Button>
      </div>
    </form>
  );
}
