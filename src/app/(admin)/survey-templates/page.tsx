"use client";

import { useEffect, useState } from "react";
import { Header } from "@/components/layout/header";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Plus, Trash2, Star, AlignLeft, FileText, Check,
  Pencil, X, Copy, ChevronUp, ChevronDown, AlertTriangle,
  ToggleLeft, ToggleRight,
} from "lucide-react";

interface SurveyQuestion {
  id: string;
  questionText: string;
  questionType: string;
  isRequired: boolean;
  orderIndex: number;
}

interface SurveyTemplate {
  id: string;
  name: string;
  description?: string | null;
  isDefault: boolean;
  isActive: boolean;
  updatedAt?: string;
  questions: SurveyQuestion[];
  _count?: { trainings: number };
}

const QUESTION_TYPES: Record<string, { label: string; icon: React.ReactNode }> = {
  rating_5: { label: "5점 척도", icon: <Star className="h-3.5 w-3.5" /> },
  text_short: { label: "단답형", icon: <AlignLeft className="h-3.5 w-3.5" /> },
  text_long: { label: "장문형", icon: <FileText className="h-3.5 w-3.5" /> },
};

export default function SurveyTemplatesPage() {
  const [templates, setTemplates] = useState<SurveyTemplate[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedId, setSelectedId] = useState<string | null>(null);

  // Left panel: creating new template inline
  const [addingTemplate, setAddingTemplate] = useState(false);
  const [newTemplateName, setNewTemplateName] = useState("");
  const [saving, setSaving] = useState(false);

  // Right panel: editing template meta
  const [editingName, setEditingName] = useState(false);
  const [editNameVal, setEditNameVal] = useState("");
  const [editingDesc, setEditingDesc] = useState(false);
  const [editDescVal, setEditDescVal] = useState("");

  // Right panel: question editing
  const [editingQ, setEditingQ] = useState<Record<string, { text: string; type: string; required: boolean } | null>>({});
  const [newQuestion, setNewQuestion] = useState({ text: "", type: "rating_5", required: true });

  useEffect(() => {
    loadTemplates();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function loadTemplates() {
    const res = await fetch("/api/survey-templates");
    const data = await res.json();
    setTemplates(data);
    setLoading(false);
    if (data.length > 0) setSelectedId(data[0].id);
  }

  const selected = templates.find((t) => t.id === selectedId) ?? null;
  const hasResponses = (selected?._count?.trainings ?? 0) > 0;

  // ── Template CRUD ──

  async function createTemplate() {
    if (!newTemplateName.trim()) return;
    setSaving(true);
    const res = await fetch("/api/survey-templates", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: newTemplateName.trim() }),
    });
    if (res.ok) {
      const t = await res.json();
      setTemplates((prev) => [...prev, t]);
      setSelectedId(t.id);
      setNewTemplateName("");
      setAddingTemplate(false);
    }
    setSaving(false);
  }

  async function duplicateTemplate(id: string) {
    setSaving(true);
    const res = await fetch(`/api/survey-templates/${id}/duplicate`, { method: "POST" });
    if (res.ok) {
      const t = await res.json();
      setTemplates((prev) => [...prev, t]);
      setSelectedId(t.id);
    }
    setSaving(false);
  }

  async function deleteTemplate(id: string) {
    const tpl = templates.find((t) => t.id === id);
    if (!tpl) return;
    if ((tpl._count?.trainings ?? 0) > 0) {
      alert("응답이 있는 템플릿은 삭제할 수 없습니다.");
      return;
    }
    if (!confirm(`"${tpl.name}" 템플릿을 삭제하시겠습니까?`)) return;
    const res = await fetch(`/api/survey-templates/${id}`, { method: "DELETE" });
    if (res.ok) {
      setTemplates((prev) => prev.filter((t) => t.id !== id));
      if (selectedId === id) {
        const remaining = templates.filter((t) => t.id !== id);
        setSelectedId(remaining.length > 0 ? remaining[0].id : null);
      }
    }
  }

  async function setDefault(id: string) {
    await fetch(`/api/survey-templates/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ isDefault: true }),
    });
    setTemplates((prev) => prev.map((t) => ({ ...t, isDefault: t.id === id })));
  }

  async function patchTemplate(id: string, data: Partial<SurveyTemplate>) {
    const res = await fetch(`/api/survey-templates/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data),
    });
    if (res.ok) {
      const updated = await res.json();
      setTemplates((prev) => prev.map((t) => (t.id === id ? { ...t, ...updated } : t)));
    }
  }

  // ── Question CRUD ──

  async function addQuestion() {
    if (!selected || !newQuestion.text.trim()) return;
    setSaving(true);
    const res = await fetch(`/api/survey-templates/${selected.id}/questions`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        questionText: newQuestion.text.trim(),
        questionType: newQuestion.type,
        isRequired: newQuestion.required,
      }),
    });
    if (res.ok) {
      const q = await res.json();
      setTemplates((prev) =>
        prev.map((t) =>
          t.id === selected.id ? { ...t, questions: [...t.questions, q] } : t
        )
      );
      setNewQuestion({ text: "", type: "rating_5", required: true });
    }
    setSaving(false);
  }

  async function deleteQuestion(questionId: string) {
    if (!selected) return;
    await fetch(`/api/survey-templates/${selected.id}/questions/${questionId}`, {
      method: "DELETE",
    });
    setTemplates((prev) =>
      prev.map((t) =>
        t.id === selected.id
          ? { ...t, questions: t.questions.filter((q) => q.id !== questionId) }
          : t
      )
    );
  }

  async function saveEditQuestion(questionId: string) {
    if (!selected) return;
    const edit = editingQ[questionId];
    if (!edit) return;
    setSaving(true);
    const questions = selected.questions.map((q) =>
      q.id === questionId
        ? { ...q, questionText: edit.text, questionType: edit.type, isRequired: edit.required }
        : q
    );
    const res = await fetch(`/api/survey-templates/${selected.id}/questions`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ questions }),
    });
    if (res.ok) {
      const updated = await res.json();
      setTemplates((prev) =>
        prev.map((t) => (t.id === selected.id ? { ...t, questions: updated } : t))
      );
      setEditingQ((prev) => ({ ...prev, [questionId]: null }));
    }
    setSaving(false);
  }

  async function moveQuestion(fromIndex: number, direction: "up" | "down") {
    if (!selected) return;
    const qs = [...selected.questions];
    const toIndex = direction === "up" ? fromIndex - 1 : fromIndex + 1;
    if (toIndex < 0 || toIndex >= qs.length) return;
    [qs[fromIndex], qs[toIndex]] = [qs[toIndex], qs[fromIndex]];
    const reindexed = qs.map((q, i) => ({ ...q, orderIndex: i }));
    await fetch(`/api/survey-templates/${selected.id}/questions`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ questions: reindexed }),
    });
    setTemplates((prev) =>
      prev.map((t) => (t.id === selected.id ? { ...t, questions: reindexed } : t))
    );
  }

  if (loading) {
    return (
      <div>
        <Header title="설문 문항 관리" subtitle="교육 만족도 설문 템플릿과 문항을 관리합니다" />
        <div className="p-6 text-gray-400">불러오는 중...</div>
      </div>
    );
  }

  return (
    <div>
      <Header title="설문 문항 관리" subtitle="교육 만족도 설문 템플릿과 문항을 관리합니다" />
      <div className="p-6">
        <div className="flex gap-4 h-[calc(100vh-160px)] min-h-[600px]">

          {/* ── LEFT PANEL: Template list (1/3) ── */}
          <div className="w-1/3 flex flex-col gap-2 overflow-hidden">
            <div className="flex items-center justify-between mb-1">
              <h2 className="text-sm font-semibold text-gray-700">템플릿 목록</h2>
              <Button
                size="sm"
                variant="outline"
                className="h-7 text-xs"
                onClick={() => { setAddingTemplate(true); setNewTemplateName(""); }}
              >
                <Plus className="h-3.5 w-3.5 mr-1" />새 템플릿
              </Button>
            </div>

            {/* Inline new template input */}
            {addingTemplate && (
              <Card className="border-blue-300 bg-blue-50">
                <CardContent className="p-3">
                  <p className="text-xs font-medium text-blue-700 mb-2">새 템플릿 이름</p>
                  <Input
                    autoFocus
                    className="text-sm h-8 mb-2"
                    placeholder="템플릿 이름..."
                    value={newTemplateName}
                    onChange={(e) => setNewTemplateName(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") createTemplate();
                      if (e.key === "Escape") { setAddingTemplate(false); setNewTemplateName(""); }
                    }}
                  />
                  <div className="flex gap-1.5">
                    <Button
                      size="sm"
                      className="h-7 text-xs flex-1"
                      onClick={createTemplate}
                      disabled={saving || !newTemplateName.trim()}
                    >
                      생성
                    </Button>
                    <Button
                      size="sm"
                      variant="ghost"
                      className="h-7 text-xs"
                      onClick={() => { setAddingTemplate(false); setNewTemplateName(""); }}
                    >
                      취소
                    </Button>
                  </div>
                </CardContent>
              </Card>
            )}

            {/* Template list */}
            <div className="flex-1 overflow-y-auto space-y-1.5 pr-1">
              {templates.length === 0 && !addingTemplate && (
                <div className="text-center py-10 text-gray-400 text-sm">
                  <p>템플릿이 없습니다.</p>
                  <p className="text-xs mt-1">새 템플릿을 추가해주세요.</p>
                </div>
              )}
              {templates.map((tpl) => (
                <div
                  key={tpl.id}
                  onClick={() => setSelectedId(tpl.id)}
                  className={`rounded-lg border p-3 cursor-pointer transition-all ${
                    selectedId === tpl.id
                      ? "border-blue-500 bg-blue-50 shadow-sm"
                      : "border-gray-200 bg-white hover:border-gray-300 hover:bg-gray-50"
                  }`}
                >
                  <div className="flex items-start justify-between gap-1">
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span className="text-sm font-medium text-gray-900 truncate">{tpl.name}</span>
                        {tpl.isDefault && (
                          <span className="text-xs bg-blue-100 text-blue-700 px-1.5 py-0.5 rounded-full font-medium whitespace-nowrap">기본</span>
                        )}
                        {!tpl.isActive && (
                          <span className="text-xs bg-gray-100 text-gray-500 px-1.5 py-0.5 rounded-full whitespace-nowrap">비활성</span>
                        )}
                      </div>
                      <p className="text-xs text-gray-400 mt-0.5">
                        문항 {tpl.questions.length}개 · 연결 교육 {tpl._count?.trainings ?? 0}건
                      </p>
                    </div>
                    {/* Action buttons – visible on hover or when selected */}
                    <div className="flex items-center gap-0.5 shrink-0" onClick={(e) => e.stopPropagation()}>
                      {!tpl.isDefault && (
                        <button
                          title="기본 설정"
                          onClick={() => setDefault(tpl.id)}
                          className="p-1 text-gray-400 hover:text-blue-600 transition-colors"
                        >
                          <Check className="h-3.5 w-3.5" />
                        </button>
                      )}
                      <button
                        title="복제"
                        onClick={() => duplicateTemplate(tpl.id)}
                        className="p-1 text-gray-400 hover:text-green-600 transition-colors"
                        disabled={saving}
                      >
                        <Copy className="h-3.5 w-3.5" />
                      </button>
                      <button
                        title="삭제"
                        onClick={() => deleteTemplate(tpl.id)}
                        className="p-1 text-gray-400 hover:text-red-500 transition-colors"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* ── RIGHT PANEL: Template detail + question editor (2/3) ── */}
          <div className="w-2/3 flex flex-col overflow-hidden">
            {!selected ? (
              <div className="flex-1 flex items-center justify-center text-gray-400">
                <div className="text-center">
                  <FileText className="mx-auto h-10 w-10 mb-3 text-gray-300" />
                  <p className="text-sm">템플릿을 선택하거나 새로 만들어주세요.</p>
                </div>
              </div>
            ) : (
              <div className="flex-1 flex flex-col overflow-hidden border border-gray-200 rounded-xl bg-white">
                {/* Template meta header */}
                <div className="p-5 border-b border-gray-100">
                  {/* Name */}
                  <div className="flex items-center gap-2 mb-2">
                    {editingName ? (
                      <>
                        <Input
                          autoFocus
                          className="text-base font-semibold h-9"
                          value={editNameVal}
                          onChange={(e) => setEditNameVal(e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === "Enter") {
                              patchTemplate(selected.id, { name: editNameVal });
                              setEditingName(false);
                            }
                            if (e.key === "Escape") setEditingName(false);
                          }}
                        />
                        <Button
                          size="sm"
                          className="h-8 text-xs"
                          onClick={() => { patchTemplate(selected.id, { name: editNameVal }); setEditingName(false); }}
                        >
                          저장
                        </Button>
                        <Button size="sm" variant="ghost" className="h-8" onClick={() => setEditingName(false)}>
                          <X className="h-3.5 w-3.5" />
                        </Button>
                      </>
                    ) : (
                      <>
                        <h2 className="text-lg font-bold text-gray-900">{selected.name}</h2>
                        {selected.isDefault && (
                          <span className="text-xs bg-blue-100 text-blue-700 px-2 py-0.5 rounded-full font-medium">기본</span>
                        )}
                        <button
                          className="ml-1 text-gray-400 hover:text-gray-600"
                          onClick={() => { setEditNameVal(selected.name); setEditingName(true); }}
                        >
                          <Pencil className="h-3.5 w-3.5" />
                        </button>
                      </>
                    )}
                  </div>

                  {/* Description */}
                  <div className="mb-3">
                    {editingDesc ? (
                      <div className="flex gap-2 items-start">
                        <textarea
                          autoFocus
                          className="flex-1 rounded-md border border-gray-300 px-3 py-2 text-sm resize-none focus:outline-none focus:ring-2 focus:ring-blue-500"
                          rows={2}
                          value={editDescVal}
                          onChange={(e) => setEditDescVal(e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === "Escape") setEditingDesc(false);
                          }}
                          placeholder="설명 입력..."
                        />
                        <div className="flex flex-col gap-1">
                          <Button
                            size="sm"
                            className="h-7 text-xs"
                            onClick={() => { patchTemplate(selected.id, { description: editDescVal || null }); setEditingDesc(false); }}
                          >
                            저장
                          </Button>
                          <Button size="sm" variant="ghost" className="h-7 text-xs" onClick={() => setEditingDesc(false)}>취소</Button>
                        </div>
                      </div>
                    ) : (
                      <button
                        className="flex items-center gap-1.5 text-left w-full group"
                        onClick={() => { setEditDescVal(selected.description ?? ""); setEditingDesc(true); }}
                      >
                        <span className={`text-sm ${selected.description ? "text-gray-600" : "text-gray-400 italic"}`}>
                          {selected.description || "설명 없음 (클릭하여 추가)"}
                        </span>
                        <Pencil className="h-3 w-3 text-gray-300 group-hover:text-gray-500 shrink-0" />
                      </button>
                    )}
                  </div>

                  {/* Controls row */}
                  <div className="flex items-center gap-3">
                    <button
                      className="flex items-center gap-1.5 text-sm"
                      onClick={() => patchTemplate(selected.id, { isActive: !selected.isActive })}
                    >
                      {selected.isActive ? (
                        <ToggleRight className="h-5 w-5 text-blue-500" />
                      ) : (
                        <ToggleLeft className="h-5 w-5 text-gray-400" />
                      )}
                      <span className={selected.isActive ? "text-blue-600 font-medium" : "text-gray-400"}>
                        {selected.isActive ? "활성" : "비활성"}
                      </span>
                    </button>
                    {!selected.isDefault && (
                      <Button
                        size="sm"
                        variant="outline"
                        className="h-7 text-xs"
                        onClick={() => setDefault(selected.id)}
                      >
                        <Check className="h-3.5 w-3.5 mr-1" />기본 설정
                      </Button>
                    )}
                    <Button
                      size="sm"
                      variant="outline"
                      className="h-7 text-xs"
                      onClick={() => duplicateTemplate(selected.id)}
                      disabled={saving}
                    >
                      <Copy className="h-3.5 w-3.5 mr-1" />복제
                    </Button>
                  </div>
                </div>

                {/* Warning banner if template has linked trainings */}
                {hasResponses && (
                  <div className="mx-4 mt-4 flex items-start gap-2 rounded-lg bg-amber-50 border border-amber-200 p-3">
                    <AlertTriangle className="h-4 w-4 text-amber-500 shrink-0 mt-0.5" />
                    <p className="text-xs text-amber-700 leading-relaxed">
                      이 템플릿에는 응답 데이터가 있습니다. 문항 수정 시 기존 응답과 불일치가 발생할 수 있습니다.
                      복제 후 수정하는 것을 권장합니다.
                    </p>
                  </div>
                )}

                {/* Question list */}
                <div className="flex-1 overflow-y-auto p-4 space-y-2">
                  <div className="flex items-center justify-between mb-1">
                    <h3 className="text-sm font-semibold text-gray-700">
                      문항 목록
                      <span className="ml-2 text-xs text-gray-400 font-normal">{selected.questions.length}개</span>
                    </h3>
                  </div>

                  {selected.questions.length === 0 && (
                    <div className="py-8 text-center text-gray-400 text-sm">
                      <p>등록된 문항이 없습니다.</p>
                      <p className="text-xs mt-1">아래에서 문항을 추가해주세요.</p>
                    </div>
                  )}

                  {selected.questions.map((q, qi) => (
                    <div key={q.id} className="flex items-start gap-2 p-3 bg-gray-50 rounded-lg border border-gray-100">
                      {/* Reorder arrows */}
                      <div className="flex flex-col gap-0.5 mt-0.5 shrink-0">
                        <button
                          className="text-gray-300 hover:text-gray-600 disabled:opacity-20 transition-colors"
                          disabled={qi === 0}
                          onClick={() => moveQuestion(qi, "up")}
                          title="위로"
                        >
                          <ChevronUp className="h-4 w-4" />
                        </button>
                        <button
                          className="text-gray-300 hover:text-gray-600 disabled:opacity-20 transition-colors"
                          disabled={qi === selected.questions.length - 1}
                          onClick={() => moveQuestion(qi, "down")}
                          title="아래로"
                        >
                          <ChevronDown className="h-4 w-4" />
                        </button>
                      </div>
                      <span className="text-xs text-gray-400 font-mono mt-1 w-5 shrink-0 text-center">{qi + 1}</span>

                      {editingQ[q.id] ? (
                        <div className="flex-1 space-y-2">
                          <Input
                            value={editingQ[q.id]!.text}
                            onChange={(e) =>
                              setEditingQ((prev) => ({ ...prev, [q.id]: { ...prev[q.id]!, text: e.target.value } }))
                            }
                            className="text-sm h-8"
                          />
                          <div className="flex flex-wrap gap-2 items-center">
                            <select
                              value={editingQ[q.id]!.type}
                              onChange={(e) =>
                                setEditingQ((prev) => ({ ...prev, [q.id]: { ...prev[q.id]!, type: e.target.value } }))
                              }
                              className="h-8 rounded-md border border-gray-300 bg-white px-2 text-xs focus:outline-none focus:ring-2 focus:ring-blue-500"
                            >
                              {Object.entries(QUESTION_TYPES).map(([v, { label }]) => (
                                <option key={v} value={v}>{label}</option>
                              ))}
                            </select>
                            <label className="flex items-center gap-1 text-xs text-gray-600 cursor-pointer">
                              <input
                                type="checkbox"
                                checked={editingQ[q.id]!.required}
                                onChange={(e) =>
                                  setEditingQ((prev) => ({
                                    ...prev,
                                    [q.id]: { ...prev[q.id]!, required: e.target.checked },
                                  }))
                                }
                              />
                              필수
                            </label>
                            <Button
                              size="sm"
                              className="h-8 text-xs"
                              onClick={() => saveEditQuestion(q.id)}
                              disabled={saving}
                            >
                              저장
                            </Button>
                            <Button
                              size="sm"
                              variant="ghost"
                              className="h-8 text-xs"
                              onClick={() => setEditingQ((p) => ({ ...p, [q.id]: null }))}
                            >
                              <X className="h-3.5 w-3.5" />
                            </Button>
                          </div>
                        </div>
                      ) : (
                        <div className="flex-1 flex items-start justify-between gap-2 min-w-0">
                          <div className="min-w-0">
                            <p className="text-sm text-gray-800 leading-relaxed">{q.questionText}</p>
                            <div className="flex items-center gap-2 mt-1 flex-wrap">
                              <span className="flex items-center gap-1 text-xs text-gray-400">
                                {QUESTION_TYPES[q.questionType]?.icon}
                                {QUESTION_TYPES[q.questionType]?.label ?? q.questionType}
                              </span>
                              {q.isRequired && (
                                <span className="text-xs text-red-500 font-medium">필수</span>
                              )}
                            </div>
                          </div>
                          <div className="flex gap-0.5 shrink-0">
                            <button
                              className="p-1.5 text-gray-400 hover:text-blue-600 transition-colors rounded"
                              title="편집"
                              onClick={() =>
                                setEditingQ((p) => ({
                                  ...p,
                                  [q.id]: { text: q.questionText, type: q.questionType, required: q.isRequired },
                                }))
                              }
                            >
                              <Pencil className="h-3.5 w-3.5" />
                            </button>
                            <button
                              className="p-1.5 text-gray-400 hover:text-red-500 transition-colors rounded"
                              title="삭제"
                              onClick={() => deleteQuestion(q.id)}
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                  ))}
                </div>

                {/* Add question form */}
                <div className="p-4 border-t border-gray-100 bg-gray-50">
                  <p className="text-xs font-medium text-gray-600 mb-2">문항 추가</p>
                  <div className="flex gap-2 flex-wrap">
                    <Input
                      className="flex-1 min-w-0 text-sm h-9"
                      placeholder="새 문항 내용 입력..."
                      value={newQuestion.text}
                      onChange={(e) => setNewQuestion((prev) => ({ ...prev, text: e.target.value }))}
                      onKeyDown={(e) => e.key === "Enter" && addQuestion()}
                    />
                    <select
                      value={newQuestion.type}
                      onChange={(e) => setNewQuestion((prev) => ({ ...prev, type: e.target.value }))}
                      className="h-9 rounded-md border border-gray-300 bg-white px-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                    >
                      {Object.entries(QUESTION_TYPES).map(([v, { label }]) => (
                        <option key={v} value={v}>{label}</option>
                      ))}
                    </select>
                    <label className="flex items-center gap-1.5 text-sm text-gray-600 cursor-pointer whitespace-nowrap">
                      <input
                        type="checkbox"
                        checked={newQuestion.required}
                        onChange={(e) => setNewQuestion((prev) => ({ ...prev, required: e.target.checked }))}
                      />
                      필수
                    </label>
                    <Button
                      size="sm"
                      className="h-9"
                      onClick={addQuestion}
                      disabled={saving || !newQuestion.text.trim()}
                    >
                      <Plus className="h-4 w-4 mr-1" />추가
                    </Button>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
