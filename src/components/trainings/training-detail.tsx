"use client";

import { useState, useCallback } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Progress } from "@/components/ui/progress";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  TRAINING_STATUS_MAP, TRAINING_TYPE_MAP, SURVEY_STATUS_MAP,
  ATTENDANCE_STATUS_MAP, formatDate, calcAttendanceRate, calcAverageScore
} from "@/lib/utils";
import {
  Calendar, MapPin, User, Users, Download, Upload,
  QrCode, Pencil, Trash2, Plus, CheckCircle2, X,
  FileSpreadsheet, MessageSquare, Sparkles, BarChart3,
  ExternalLink, AlertCircle, Copy, FileText
} from "lucide-react";
import { QRCodeDisplay } from "@/components/survey/qr-code";
import { SurveyResultsChart } from "@/components/charts/survey-results-chart";

interface Props {
  training: any;
}

export function TrainingDetail({ training: initialTraining }: Props) {
  const router = useRouter();
  const [training, setTraining] = useState(initialTraining);
  const [activeTab, setActiveTab] = useState("overview");
  const [uploading, setUploading] = useState(false);
  const [uploadErrors, setUploadErrors] = useState<string[]>([]);
  const [previewData, setPreviewData] = useState<any[] | null>(null);
  const [noteText, setNoteText] = useState("");
  const [addingLearner, setAddingLearner] = useState(false);
  const [newLearner, setNewLearner] = useState({ employeeId: "", name: "", department: "", position: "", email: "", phone: "" });
  const [generatingAI, setGeneratingAI] = useState(false);
  const [showQR, setShowQR] = useState(false);
  const [showTemplateModal, setShowTemplateModal] = useState(false);
  const [allTemplates, setAllTemplates] = useState<any[]>([]);
  const [loadingTemplates, setLoadingTemplates] = useState(false);
  const [linkCopied, setLinkCopied] = useState(false);

  const surveyUrl = typeof window !== "undefined"
    ? `${window.location.origin}/survey/${training.surveyToken}`
    : `/survey/${training.surveyToken}`;

  const enrollments = training.enrollments || [];
  const responses = enrollments.filter((e: any) => e.surveyResponse);
  const attendanceRecords = enrollments.map((e: any) => e.attendanceRecord).filter(Boolean);
  const attendanceRate = calcAttendanceRate(attendanceRecords);
  const responseRate = enrollments.length > 0 ? Math.round((responses.length / enrollments.length) * 100) : 0;

  const avgScores = {
    overall: calcAverageScore(responses.map((e: any) => e.surveyResponse?.scoreOverall)),
    content: calcAverageScore(responses.map((e: any) => e.surveyResponse?.scoreContent)),
    instructor: calcAverageScore(responses.map((e: any) => e.surveyResponse?.scoreInstructor)),
    applicability: calcAverageScore(responses.map((e: any) => e.surveyResponse?.scoreApplicability)),
    recommend: calcAverageScore(responses.map((e: any) => e.surveyResponse?.scoreRecommend)),
  };
  const totalAvg = calcAverageScore(Object.values(avgScores).filter((v) => v > 0));

  const aiSummary = training.aiSummaries?.[0];

  async function refreshTraining() {
    const res = await fetch(`/api/trainings/${training.id}`);
    if (res.ok) setTraining(await res.json());
  }

  async function handleFileUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    setUploadErrors([]);
    setPreviewData(null);

    const formData = new FormData();
    formData.append("file", file);
    try {
      const res = await fetch("/api/excel/upload", { method: "POST", body: formData });
      const data = await res.json();
      if (data.errors?.length > 0) {
        setUploadErrors(data.errors);
      }
      if (data.rows?.length > 0) {
        setPreviewData(data.rows);
      }
    } catch {
      setUploadErrors(["파일 파싱 중 오류가 발생했습니다."]);
    } finally {
      setUploading(false);
      e.target.value = "";
    }
  }

  async function handleEnrollFromPreview() {
    if (!previewData?.length) return;
    const validRows = previewData.filter((r) => !r.error);
    const res = await fetch("/api/enrollments", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ trainingId: training.id, learners: validRows }),
    });
    if (res.ok) {
      const result = await res.json();
      alert(`등록 완료: ${result.created}명 추가, ${result.skipped}명 중복 스킵`);
      setPreviewData(null);
      await refreshTraining();
    }
  }

  async function handleAddLearner() {
    if (!newLearner.employeeId || !newLearner.name) {
      alert("사번과 이름은 필수입니다.");
      return;
    }
    const res = await fetch("/api/enrollments", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ trainingId: training.id, learners: [newLearner] }),
    });
    if (res.ok) {
      setAddingLearner(false);
      setNewLearner({ employeeId: "", name: "", department: "", position: "", email: "", phone: "" });
      await refreshTraining();
    }
  }

  async function handleRemoveEnrollment(enrollmentId: string, learnerName: string) {
    if (!confirm(`${learnerName}을(를) 명단에서 삭제하시겠습니까?`)) return;
    const res = await fetch(`/api/enrollments/${enrollmentId}`, { method: "DELETE" });
    if (res.ok) await refreshTraining();
  }

  async function handleAttendanceChange(enrollmentId: string, status: string) {
    const res = await fetch("/api/attendance", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ enrollmentId, status }),
    });
    if (res.ok) await refreshTraining();
  }

  async function handleDownload(type: string) {
    window.open(`/api/excel/download/${training.id}?type=${type}`, "_blank");
  }

  async function handleAddNote() {
    if (!noteText.trim()) return;
    const res = await fetch("/api/notes", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ trainingId: training.id, content: noteText }),
    });
    if (res.ok) {
      setNoteText("");
      await refreshTraining();
    }
  }

  async function handleDeleteNote(noteId: string) {
    if (!confirm("메모를 삭제하시겠습니까?")) return;
    const res = await fetch(`/api/notes/${noteId}`, { method: "DELETE" });
    if (res.ok) await refreshTraining();
  }

  async function handleGenerateAI() {
    setGeneratingAI(true);
    try {
      const res = await fetch("/api/ai-summary", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ trainingId: training.id }),
      });
      if (res.ok) {
        await refreshTraining();
        setActiveTab("survey");
      } else {
        const err = await res.json();
        alert("AI 요약 생성 실패: " + err.error);
      }
    } finally {
      setGeneratingAI(false);
    }
  }

  async function handleDeleteTraining() {
    if (!confirm(`'${training.title}' 교육을 삭제하시겠습니까? 모든 데이터가 삭제됩니다.`)) return;
    const res = await fetch(`/api/trainings/${training.id}`, { method: "DELETE" });
    if (res.ok) router.push("/trainings");
  }

  async function handleSurveyStatusChange(newStatus: string) {
    const res = await fetch(`/api/trainings/${training.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...training, surveyStatus: newStatus }),
    });
    if (res.ok) await refreshTraining();
  }

  async function handleOpenTemplateModal() {
    setShowTemplateModal(true);
    if (allTemplates.length === 0) {
      setLoadingTemplates(true);
      try {
        const res = await fetch("/api/survey-templates");
        if (res.ok) setAllTemplates(await res.json());
      } finally {
        setLoadingTemplates(false);
      }
    }
  }

  async function handleSelectTemplate(templateId: string | null) {
    const res = await fetch(`/api/trainings/${training.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ surveyTemplateId: templateId }),
    });
    if (res.ok) {
      setShowTemplateModal(false);
      await refreshTraining();
    }
  }

  function handleCopyLink() {
    navigator.clipboard.writeText(surveyUrl).then(() => {
      setLinkCopied(true);
      setTimeout(() => setLinkCopied(false), 2000);
    });
  }

  const statusInfo = TRAINING_STATUS_MAP[training.status];
  const surveyInfo = SURVEY_STATUS_MAP[training.surveyStatus];

  return (
    <div className="p-6 space-y-6">
      {/* Top action bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2 flex-wrap">
          <span className={`inline-flex items-center rounded-full px-3 py-1 text-sm font-medium ${statusInfo.color}`}>
            {statusInfo.label}
          </span>
          <span className="inline-flex items-center rounded-full px-3 py-1 text-sm font-medium bg-gray-100 text-gray-700">
            {TRAINING_TYPE_MAP[training.trainingType]}
          </span>
          <span className={`inline-flex items-center rounded-full px-3 py-1 text-sm font-medium ${surveyInfo.color}`}>
            설문 {surveyInfo.label}
          </span>
        </div>
        <div className="flex gap-2">
          <Link href={`/trainings/${training.id}/edit`}>
            <Button variant="outline" size="sm"><Pencil className="h-3.5 w-3.5 mr-1" />수정</Button>
          </Link>
          <Button variant="outline" size="sm" className="text-red-600 border-red-200 hover:bg-red-50" onClick={handleDeleteTraining}>
            <Trash2 className="h-3.5 w-3.5 mr-1" />삭제
          </Button>
        </div>
      </div>

      {/* Summary cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {[
          { label: "수강 인원", value: `${enrollments.length}명${training.maxAttendees ? ` / ${training.maxAttendees}명` : ""}`, icon: Users, color: "text-blue-600", bg: "bg-blue-50" },
          { label: "출석률", value: `${attendanceRate}%`, icon: CheckCircle2, color: "text-green-600", bg: "bg-green-50" },
          { label: "설문 응답률", value: `${responseRate}%`, icon: BarChart3, color: "text-purple-600", bg: "bg-purple-50" },
          { label: "평균 만족도", value: totalAvg > 0 ? `${totalAvg}점` : "−", icon: Sparkles, color: "text-orange-600", bg: "bg-orange-50" },
        ].map((s) => {
          const Icon = s.icon;
          return (
            <Card key={s.label}>
              <CardContent className="p-4 flex items-center gap-3">
                <div className={`p-2 rounded-lg ${s.bg}`}><Icon className={`h-5 w-5 ${s.color}`} /></div>
                <div>
                  <div className="text-xl font-bold">{s.value}</div>
                  <div className="text-xs text-gray-500">{s.label}</div>
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>

      {/* Main tabs */}
      <Tabs value={activeTab} onValueChange={setActiveTab}>
        <TabsList className="grid w-full grid-cols-5">
          <TabsTrigger value="overview">개요</TabsTrigger>
          <TabsTrigger value="learners">명단/출석</TabsTrigger>
          <TabsTrigger value="survey">설문/결과</TabsTrigger>
          <TabsTrigger value="ai">AI 요약</TabsTrigger>
          <TabsTrigger value="notes">운영 메모</TabsTrigger>
        </TabsList>

        {/* ── Overview Tab ── */}
        <TabsContent value="overview" className="space-y-4">
          <Card>
            <CardHeader><CardTitle>교육 기본 정보</CardTitle></CardHeader>
            <CardContent className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {[
                { icon: Calendar, label: "일시", value: `${formatDate(training.startDate, "datetime")} ~ ${formatDate(training.endDate, "datetime")}` },
                { icon: MapPin, label: "장소", value: training.location || "미지정" },
                { icon: User, label: "강사", value: training.instructorName || "미지정" },
                { icon: Users, label: "담당 운영자", value: training.operator?.name || "미지정" },
              ].map((item) => {
                const Icon = item.icon;
                return (
                  <div key={item.label} className="flex items-start gap-3">
                    <div className="mt-0.5 p-1.5 bg-gray-100 rounded"><Icon className="h-3.5 w-3.5 text-gray-500" /></div>
                    <div>
                      <div className="text-xs text-gray-400">{item.label}</div>
                      <div className="text-sm font-medium text-gray-800">{item.value}</div>
                    </div>
                  </div>
                );
              })}
            </CardContent>
          </Card>
          {training.description && (
            <Card>
              <CardHeader><CardTitle>교육 설명</CardTitle></CardHeader>
              <CardContent><p className="text-sm text-gray-700 whitespace-pre-wrap">{training.description}</p></CardContent>
            </Card>
          )}
        </TabsContent>

        {/* ── Learners / Attendance Tab ── */}
        <TabsContent value="learners" className="space-y-4">
          <div className="flex flex-wrap gap-2 items-center justify-between">
            <div className="flex gap-2">
              <label className="cursor-pointer">
                <Button variant="outline" size="sm" asChild>
                  <span><Upload className="h-3.5 w-3.5 mr-1" />엑셀 업로드</span>
                </Button>
                <input type="file" accept=".xlsx,.xls" className="hidden" onChange={handleFileUpload} />
              </label>
              <Button variant="outline" size="sm" onClick={() => handleDownload("learners")}>
                <Download className="h-3.5 w-3.5 mr-1" />명단 다운로드
              </Button>
              <Button variant="outline" size="sm" onClick={() => handleDownload("attendance")}>
                <FileSpreadsheet className="h-3.5 w-3.5 mr-1" />출석현황 다운로드
              </Button>
            </div>
            <Button size="sm" onClick={() => setAddingLearner(true)}>
              <Plus className="h-3.5 w-3.5 mr-1" />교육생 추가
            </Button>
          </div>

          {/* Upload errors */}
          {uploadErrors.length > 0 && (
            <div className="rounded-lg bg-red-50 border border-red-200 p-3">
              <div className="flex items-center gap-2 mb-1">
                <AlertCircle className="h-4 w-4 text-red-500" />
                <span className="text-sm font-medium text-red-700">업로드 오류 ({uploadErrors.length}건)</span>
              </div>
              <ul className="text-xs text-red-600 space-y-0.5">
                {uploadErrors.slice(0, 5).map((e, i) => <li key={i}>• {e}</li>)}
                {uploadErrors.length > 5 && <li>... 외 {uploadErrors.length - 5}건</li>}
              </ul>
            </div>
          )}

          {/* Preview */}
          {previewData && (
            <Card className="border-blue-200 bg-blue-50">
              <CardContent className="p-4">
                <div className="flex items-center justify-between mb-3">
                  <p className="text-sm font-medium text-blue-800">엑셀 미리보기 ({previewData.length}명)</p>
                  <div className="flex gap-2">
                    <Button size="sm" onClick={handleEnrollFromPreview}>등록 확인</Button>
                    <Button size="sm" variant="outline" onClick={() => setPreviewData(null)}>취소</Button>
                  </div>
                </div>
                <div className="overflow-x-auto">
                  <table className="text-xs w-full">
                    <thead><tr className="bg-white/60">
                      {["사번", "이름", "부서", "직급", "이메일"].map((h) => (
                        <th key={h} className="px-2 py-1.5 text-left text-gray-500">{h}</th>
                      ))}
                    </tr></thead>
                    <tbody>
                      {previewData.slice(0, 5).map((row, i) => (
                        <tr key={i} className={row.error ? "bg-red-50" : ""}>
                          <td className="px-2 py-1">{row.employeeId}</td>
                          <td className="px-2 py-1">{row.name}</td>
                          <td className="px-2 py-1">{row.department}</td>
                          <td className="px-2 py-1">{row.jobTitle ?? row.position}</td>
                          <td className="px-2 py-1">{row.email}</td>
                        </tr>
                      ))}
                      {previewData.length > 5 && (
                        <tr><td colSpan={5} className="px-2 py-1 text-gray-400">... 외 {previewData.length - 5}명</td></tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </CardContent>
            </Card>
          )}

          {/* Add learner inline form */}
          {addingLearner && (
            <Card className="border-green-200 bg-green-50">
              <CardContent className="p-4">
                <p className="text-sm font-medium text-green-800 mb-3">교육생 직접 추가</p>
                <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
                  {[
                    { key: "employeeId", label: "사번 *", placeholder: "EMP001" },
                    { key: "name", label: "이름 *", placeholder: "홍길동" },
                    { key: "department", label: "부서", placeholder: "객실부" },
                    { key: "position", label: "직급", placeholder: "사원" },
                    { key: "email", label: "이메일", placeholder: "email@example.com" },
                    { key: "phone", label: "전화번호", placeholder: "010-0000-0000" },
                  ].map((f) => (
                    <div key={f.key}>
                      <label className="text-xs text-gray-600 mb-1 block">{f.label}</label>
                      <Input
                        size={undefined}
                        className="h-8 text-xs"
                        placeholder={f.placeholder}
                        value={(newLearner as any)[f.key]}
                        onChange={(e) => setNewLearner((prev) => ({ ...prev, [f.key]: e.target.value }))}
                      />
                    </div>
                  ))}
                </div>
                <div className="flex gap-2 mt-3">
                  <Button size="sm" onClick={handleAddLearner}>추가</Button>
                  <Button size="sm" variant="outline" onClick={() => setAddingLearner(false)}>취소</Button>
                </div>
              </CardContent>
            </Card>
          )}

          {/* Stats */}
          <div className="flex gap-4 text-sm text-gray-600">
            <span>전체 {enrollments.length}명</span>
            <span className="text-green-600">출석 {attendanceRecords.filter((r: any) => r.status === "present").length}명</span>
            <span className="text-yellow-600">지각 {attendanceRecords.filter((r: any) => r.status === "late").length}명</span>
            <span className="text-red-600">결석 {attendanceRecords.filter((r: any) => r.status === "absent").length + (enrollments.length - attendanceRecords.length)}명</span>
            <span className="text-purple-600 ml-auto font-medium">출석률 {attendanceRate}%</span>
          </div>

          <Progress value={attendanceRate} className="h-2" />

          {/* Learner table */}
          <Card>
            <CardContent className="p-0">
              <table className="w-full text-sm">
                <thead className="bg-gray-50 border-b">
                  <tr>
                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">사번</th>
                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">이름</th>
                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">부서/직급</th>
                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">출석</th>
                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">설문</th>
                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase"></th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {enrollments.map((enrollment: any) => {
                    const learner = enrollment.learner;
                    const att = enrollment.attendanceRecord;
                    const attStatus = att?.status || "absent";
                    const attInfo = ATTENDANCE_STATUS_MAP[attStatus];
                    return (
                      <tr key={enrollment.id} className="hover:bg-gray-50">
                        <td className="px-4 py-3 font-mono text-xs text-gray-500">{learner.employeeId}</td>
                        <td className="px-4 py-3 font-medium text-gray-900">{learner.name}</td>
                        <td className="px-4 py-3 text-gray-500 text-xs">{learner.department}{learner.position ? ` · ${learner.position}` : ""}</td>
                        <td className="px-4 py-3">
                          <select
                            value={attStatus}
                            onChange={(e) => handleAttendanceChange(enrollment.id, e.target.value)}
                            className={`text-xs rounded-full px-2 py-1 border-0 font-medium cursor-pointer ${attInfo.color}`}
                          >
                            <option value="present">출석</option>
                            <option value="absent">결석</option>
                            <option value="late">지각</option>
                          </select>
                        </td>
                        <td className="px-4 py-3">
                          {enrollment.surveyResponse ? (
                            <span className="text-xs text-green-600 font-medium">응답완료</span>
                          ) : (
                            <span className="text-xs text-gray-400">미응답</span>
                          )}
                        </td>
                        <td className="px-4 py-3">
                          <button
                            onClick={() => handleRemoveEnrollment(enrollment.id, learner.name)}
                            className="text-gray-300 hover:text-red-500 transition-colors"
                          >
                            <X className="h-4 w-4" />
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                  {enrollments.length === 0 && (
                    <tr><td colSpan={6} className="px-4 py-10 text-center text-gray-400">등록된 교육생이 없습니다.</td></tr>
                  )}
                </tbody>
              </table>
            </CardContent>
          </Card>
        </TabsContent>

        {/* ── Survey Tab ── */}
        <TabsContent value="survey" className="space-y-4">

          {/* Template section */}
          <Card>
            <CardHeader><CardTitle className="text-sm">연결된 설문 템플릿</CardTitle></CardHeader>
            <CardContent>
              {training.surveyTemplate ? (
                <div className="flex items-start justify-between gap-3 p-3 bg-gray-50 rounded-lg border border-gray-200">
                  <div className="flex items-start gap-2">
                    <FileText className="h-4 w-4 text-blue-500 mt-0.5 shrink-0" />
                    <div>
                      <p className="text-sm font-medium text-gray-900">{training.surveyTemplate.name}</p>
                      <p className="text-xs text-gray-400 mt-0.5">
                        문항 {training.surveyTemplate.questions?.length ?? 0}개
                        {training.surveyTemplate.updatedAt
                          ? ` · 최종수정 ${new Date(training.surveyTemplate.updatedAt).toLocaleDateString("ko-KR")}`
                          : ""}
                      </p>
                    </div>
                  </div>
                  <div className="flex gap-1.5 shrink-0">
                    <Button size="sm" variant="outline" className="h-7 text-xs" onClick={handleOpenTemplateModal}>
                      템플릿 변경
                    </Button>
                    <a href={surveyUrl} target="_blank" rel="noreferrer">
                      <Button size="sm" variant="outline" className="h-7 text-xs">
                        미리보기
                      </Button>
                    </a>
                  </div>
                </div>
              ) : (
                <div className="flex items-start gap-3 p-4 bg-orange-50 border border-orange-200 rounded-lg">
                  <AlertCircle className="h-4 w-4 text-orange-500 mt-0.5 shrink-0" />
                  <div className="flex-1">
                    <p className="text-sm text-orange-700 font-medium">설문 템플릿이 연결되지 않았습니다.</p>
                    <p className="text-xs text-orange-600 mt-0.5">설문 링크 생성 전 템플릿을 선택해주세요.</p>
                  </div>
                  <Button size="sm" variant="outline" className="h-7 text-xs shrink-0 border-orange-300 text-orange-700 hover:bg-orange-100" onClick={handleOpenTemplateModal}>
                    템플릿 선택
                  </Button>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Template selection modal */}
          {showTemplateModal && (
            <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40">
              <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md">
                <div className="flex items-center justify-between p-5 border-b">
                  <h3 className="font-semibold text-gray-900">설문 템플릿 선택</h3>
                  <button onClick={() => setShowTemplateModal(false)} className="text-gray-400 hover:text-gray-600">
                    <X className="h-5 w-5" />
                  </button>
                </div>
                <div className="p-4 max-h-80 overflow-y-auto space-y-2">
                  {loadingTemplates && (
                    <p className="text-sm text-gray-400 text-center py-4">불러오는 중...</p>
                  )}
                  {!loadingTemplates && allTemplates.length === 0 && (
                    <p className="text-sm text-gray-400 text-center py-4">등록된 템플릿이 없습니다.</p>
                  )}
                  {/* Option to unlink */}
                  {training.surveyTemplate && (
                    <button
                      onClick={() => handleSelectTemplate(null)}
                      className="w-full text-left p-3 rounded-lg border border-dashed border-gray-300 text-sm text-gray-500 hover:bg-gray-50 transition-colors"
                    >
                      연결 해제 (템플릿 없음)
                    </button>
                  )}
                  {allTemplates.filter((t: any) => t.isActive).map((tpl: any) => (
                    <button
                      key={tpl.id}
                      onClick={() => handleSelectTemplate(tpl.id)}
                      className={`w-full text-left p-3 rounded-lg border transition-colors ${
                        training.surveyTemplate?.id === tpl.id
                          ? "border-blue-500 bg-blue-50"
                          : "border-gray-200 hover:border-gray-300 hover:bg-gray-50"
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-sm font-medium text-gray-900">{tpl.name}</span>
                        <div className="flex gap-1">
                          {tpl.isDefault && (
                            <span className="text-xs bg-blue-100 text-blue-700 px-1.5 py-0.5 rounded-full">기본</span>
                          )}
                          {training.surveyTemplate?.id === tpl.id && (
                            <span className="text-xs bg-green-100 text-green-700 px-1.5 py-0.5 rounded-full">현재</span>
                          )}
                        </div>
                      </div>
                      <p className="text-xs text-gray-400 mt-0.5">문항 {tpl.questions?.length ?? 0}개</p>
                    </button>
                  ))}
                </div>
                <div className="p-4 border-t">
                  <Button variant="outline" className="w-full" onClick={() => setShowTemplateModal(false)}>닫기</Button>
                </div>
              </div>
            </div>
          )}

          {/* Survey link & QR */}
          <Card>
            <CardHeader><CardTitle>설문 링크 & QR코드</CardTitle></CardHeader>
            <CardContent className="space-y-3">
              {!training.surveyTemplate && (
                <div className="flex items-center gap-2 p-3 bg-orange-50 border border-orange-200 rounded-lg">
                  <AlertCircle className="h-4 w-4 text-orange-500 shrink-0" />
                  <p className="text-xs text-orange-700">템플릿을 연결한 후 설문을 오픈하세요.</p>
                </div>
              )}
              <div className="flex items-center gap-2">
                <span className="text-sm text-gray-600">설문 상태:</span>
                <select
                  value={training.surveyStatus}
                  onChange={(e) => handleSurveyStatusChange(e.target.value)}
                  className="h-8 rounded-md border border-gray-300 bg-white px-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  <option value="hidden">비공개</option>
                  <option value="open">오픈</option>
                  <option value="closed">마감</option>
                </select>
              </div>
              <div className="flex items-center gap-2 bg-gray-50 rounded-lg p-3">
                <code className="flex-1 text-xs text-gray-700 break-all">{surveyUrl}</code>
                <Button size="sm" variant="outline" onClick={handleCopyLink} className={linkCopied ? "text-green-600 border-green-400" : ""}>
                  <Copy className="h-3.5 w-3.5 mr-1" />{linkCopied ? "복사됨!" : "링크 복사"}
                </Button>
                <a href={surveyUrl} target="_blank" rel="noreferrer">
                  <Button size="sm" variant="outline"><ExternalLink className="h-3.5 w-3.5" /></Button>
                </a>
                <Button size="sm" variant="outline" onClick={() => setShowQR(!showQR)}>
                  <QrCode className="h-3.5 w-3.5 mr-1" />{showQR ? "QR 숨기기" : "QR 보기"}
                </Button>
              </div>
              {showQR && <QRCodeDisplay url={surveyUrl} title={training.title} />}
            </CardContent>
          </Card>

          {/* Response stats */}
          <div className="grid grid-cols-3 gap-4">
            <Card><CardContent className="p-4 text-center">
              <div className="text-2xl font-bold text-gray-900">{responses.length}</div>
              <div className="text-xs text-gray-500 mt-1">응답자 수</div>
            </CardContent></Card>
            <Card><CardContent className="p-4 text-center">
              <div className="text-2xl font-bold text-purple-600">{responseRate}%</div>
              <div className="text-xs text-gray-500 mt-1">응답률</div>
            </CardContent></Card>
            <Card><CardContent className="p-4 text-center">
              <div className="text-2xl font-bold text-green-600">{enrollments.length - responses.length}</div>
              <div className="text-xs text-gray-500 mt-1">미응답자</div>
            </CardContent></Card>
          </div>

          {responses.length > 0 && (
            <>
              <SurveyResultsChart enrollments={enrollments} avgScores={avgScores} totalAvg={totalAvg} />

              {/* Non-respondents */}
              {enrollments.filter((e: any) => !e.surveyResponse).length > 0 && (
                <Card>
                  <CardHeader><CardTitle className="text-sm">미응답자 목록</CardTitle></CardHeader>
                  <CardContent className="p-0">
                    <table className="w-full text-sm">
                      <thead className="bg-gray-50 border-b"><tr>
                        <th className="px-4 py-2.5 text-left text-xs text-gray-500 font-medium">사번</th>
                        <th className="px-4 py-2.5 text-left text-xs text-gray-500 font-medium">이름</th>
                        <th className="px-4 py-2.5 text-left text-xs text-gray-500 font-medium">부서</th>
                      </tr></thead>
                      <tbody className="divide-y divide-gray-100">
                        {enrollments.filter((e: any) => !e.surveyResponse).map((e: any) => (
                          <tr key={e.id} className="hover:bg-gray-50">
                            <td className="px-4 py-2.5 font-mono text-xs text-gray-500">{e.learner.employeeId}</td>
                            <td className="px-4 py-2.5 font-medium">{e.learner.name}</td>
                            <td className="px-4 py-2.5 text-gray-500 text-xs">{e.learner.department || "−"}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </CardContent>
                </Card>
              )}

              {/* Text responses */}
              <Card>
                <CardHeader><CardTitle className="text-sm">서술형 의견</CardTitle></CardHeader>
                <CardContent className="space-y-4">
                  {[
                    { label: "가장 좋았던 점", key: "textGood", color: "bg-green-50 border-green-200" },
                    { label: "개선이 필요한 점", key: "textImprove", color: "bg-orange-50 border-orange-200" },
                    { label: "추가 의견", key: "textExtra", color: "bg-blue-50 border-blue-200" },
                  ].map(({ label, key, color }) => {
                    const texts = responses.map((e: any) => e.surveyResponse?.[key]).filter(Boolean);
                    if (!texts.length) return null;
                    return (
                      <div key={key}>
                        <h4 className="text-sm font-medium text-gray-700 mb-2">{label}</h4>
                        <div className="space-y-1.5">
                          {texts.map((t: string, i: number) => (
                            <div key={i} className={`text-sm p-2.5 rounded border ${color}`}>"{t}"</div>
                          ))}
                        </div>
                      </div>
                    );
                  })}
                </CardContent>
              </Card>
            </>
          )}

          {responses.length === 0 && (
            <div className="text-center py-12 text-gray-400">
              <BarChart3 className="mx-auto h-10 w-10 mb-3 text-gray-300" />
              <p>아직 설문 응답이 없습니다.</p>
              <p className="text-xs mt-1">설문을 오픈하면 교육생이 링크/QR로 접속할 수 있습니다.</p>
            </div>
          )}
        </TabsContent>

        {/* ── AI Summary Tab ── */}
        <TabsContent value="ai" className="space-y-4">
          <div className="flex justify-between items-center">
            <h3 className="font-medium text-gray-900">AI 교육 결과 요약</h3>
            <Button onClick={handleGenerateAI} disabled={generatingAI || responses.length === 0}>
              <Sparkles className="h-4 w-4 mr-1" />
              {generatingAI ? "생성 중..." : aiSummary ? "재생성" : "AI 요약 생성"}
            </Button>
          </div>

          {responses.length === 0 && (
            <div className="rounded-lg bg-yellow-50 border border-yellow-200 p-4 flex items-center gap-2">
              <AlertCircle className="h-4 w-4 text-yellow-500 flex-shrink-0" />
              <p className="text-sm text-yellow-700">설문 응답 데이터가 있어야 AI 요약을 생성할 수 있습니다.</p>
            </div>
          )}

          {aiSummary ? (
            <div className="space-y-4">
              <Card className="border-blue-100 bg-gradient-to-br from-blue-50 to-indigo-50">
                <CardContent className="p-5">
                  <div className="flex items-center gap-2 mb-3">
                    <Sparkles className="h-4 w-4 text-blue-600" />
                    <span className="text-sm font-medium text-blue-800">종합 요약</span>
                    <span className="ml-auto text-xs text-gray-400">{formatDate(aiSummary.generatedAt, "datetime")}</span>
                  </div>
                  <p className="text-sm text-gray-700 leading-relaxed">{aiSummary.overallSummary}</p>
                </CardContent>
              </Card>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <Card>
                  <CardHeader><CardTitle className="text-sm text-green-700">강점 3가지</CardTitle></CardHeader>
                  <CardContent className="space-y-2">
                    {(JSON.parse(aiSummary.strengths || "[]") as string[]).map((s, i) => (
                      <div key={i} className="flex items-start gap-2">
                        <span className="mt-0.5 flex-shrink-0 h-5 w-5 rounded-full bg-green-100 text-green-700 text-xs flex items-center justify-center font-bold">{i + 1}</span>
                        <p className="text-sm text-gray-700">{s}</p>
                      </div>
                    ))}
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader><CardTitle className="text-sm text-orange-700">개선 포인트</CardTitle></CardHeader>
                  <CardContent className="space-y-2">
                    {(JSON.parse(aiSummary.improvements || "[]") as string[]).map((s, i) => (
                      <div key={i} className="flex items-start gap-2">
                        <span className="mt-0.5 flex-shrink-0 h-5 w-5 rounded-full bg-orange-100 text-orange-700 text-xs flex items-center justify-center font-bold">{i + 1}</span>
                        <p className="text-sm text-gray-700">{s}</p>
                      </div>
                    ))}
                  </CardContent>
                </Card>
              </div>

              <Card>
                <CardHeader><CardTitle className="text-sm">핵심 키워드</CardTitle></CardHeader>
                <CardContent>
                  <div className="flex flex-wrap gap-2">
                    {(JSON.parse(aiSummary.keywords || "[]") as string[]).map((kw, i) => (
                      <span key={i} className="inline-flex items-center rounded-full bg-blue-100 text-blue-800 px-3 py-1 text-sm font-medium">
                        #{kw}
                      </span>
                    ))}
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardHeader><CardTitle className="text-sm">다음 교육 운영 제안사항</CardTitle></CardHeader>
                <CardContent className="space-y-2">
                  {(JSON.parse(aiSummary.suggestions || "[]") as string[]).map((s, i) => (
                    <div key={i} className="flex items-start gap-2 p-3 bg-gray-50 rounded-lg">
                      <span className="flex-shrink-0 h-5 w-5 rounded bg-gray-200 text-gray-600 text-xs flex items-center justify-center font-bold">{i + 1}</span>
                      <p className="text-sm text-gray-700">{s}</p>
                    </div>
                  ))}
                </CardContent>
              </Card>
            </div>
          ) : (
            !generatingAI && (
              <div className="text-center py-12 text-gray-400">
                <Sparkles className="mx-auto h-10 w-10 mb-3 text-gray-300" />
                <p>아직 AI 요약이 생성되지 않았습니다.</p>
                <p className="text-xs mt-1">설문 응답이 있는 상태에서 'AI 요약 생성' 버튼을 누르세요.</p>
              </div>
            )
          )}
          {generatingAI && (
            <div className="text-center py-12">
              <div className="inline-flex items-center gap-2 text-blue-600">
                <div className="h-5 w-5 animate-spin rounded-full border-2 border-blue-600 border-t-transparent" />
                AI가 결과를 분석하고 있습니다...
              </div>
            </div>
          )}
        </TabsContent>

        {/* ── Notes Tab ── */}
        <TabsContent value="notes" className="space-y-4">
          <Card>
            <CardContent className="p-4">
              <Textarea
                value={noteText}
                onChange={(e) => setNoteText(e.target.value)}
                placeholder="운영 메모를 입력하세요 (예: 강의장 변경, 참가자 변동, 특이사항 등)"
                rows={3}
              />
              <Button className="mt-2" size="sm" onClick={handleAddNote} disabled={!noteText.trim()}>
                <MessageSquare className="h-3.5 w-3.5 mr-1" />메모 저장
              </Button>
            </CardContent>
          </Card>

          <div className="space-y-3">
            {(training.notes || []).map((note: any) => (
              <Card key={note.id}>
                <CardContent className="p-4">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex-1">
                      <p className="text-sm text-gray-800 whitespace-pre-wrap">{note.content}</p>
                      <p className="text-xs text-gray-400 mt-2">
                        {note.author?.name || "운영자"} · {formatDate(note.createdAt, "datetime")}
                      </p>
                    </div>
                    <button onClick={() => handleDeleteNote(note.id)} className="text-gray-300 hover:text-red-400 transition-colors flex-shrink-0">
                      <X className="h-4 w-4" />
                    </button>
                  </div>
                </CardContent>
              </Card>
            ))}
            {(!training.notes || training.notes.length === 0) && (
              <div className="text-center py-10 text-gray-400">
                <MessageSquare className="mx-auto h-8 w-8 mb-2 text-gray-300" />
                <p className="text-sm">작성된 운영 메모가 없습니다.</p>
              </div>
            )}
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
}
