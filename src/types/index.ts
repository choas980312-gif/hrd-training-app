export interface User {
  id: string;
  email: string;
  name: string;
  role: "admin" | "operator";
  createdAt: string;
}

export interface Training {
  id: string;
  title: string;
  description?: string | null;
  startDate: string;
  endDate: string;
  location?: string | null;
  instructorName?: string | null;
  trainingType: "offline" | "online" | "blended";
  status: "scheduled" | "ongoing" | "completed" | "cancelled";
  maxAttendees?: number | null;
  surveyStatus: "hidden" | "open" | "closed";
  surveyToken: string;
  operatorId?: string | null;
  operator?: User | null;
  createdAt: string;
  updatedAt: string;
  _count?: {
    enrollments: number;
  };
}

export interface Learner {
  id: string;
  employeeId: string;
  name: string;
  email?: string | null;
  phone?: string | null;
  division?: string | null;
  department?: string | null;
  position?: string | null;
  notes?: string | null;
  createdAt: string;
}

export interface TrainingEnrollment {
  id: string;
  trainingId: string;
  learnerId: string;
  enrolledAt: string;
  learner: Learner;
  attendanceRecord?: AttendanceRecord | null;
  surveyResponse?: SurveyResponse | null;
}

export interface AttendanceRecord {
  id: string;
  enrollmentId: string;
  status: "present" | "absent" | "late";
  checkedAt?: string | null;
  note?: string | null;
}

export interface SurveyResponse {
  id: string;
  enrollmentId: string;
  scoreOverall?: number | null;
  scoreContent?: number | null;
  scoreInstructor?: number | null;
  scoreApplicability?: number | null;
  scoreRecommend?: number | null;
  textGood?: string | null;
  textImprove?: string | null;
  textExtra?: string | null;
  submittedAt: string;
}

export interface AiSummary {
  id: string;
  trainingId: string;
  overallSummary?: string | null;
  strengths?: string | null;
  improvements?: string | null;
  keywords?: string | null;
  suggestions?: string | null;
  model: string;
  generatedAt: string;
}

export interface TrainingNote {
  id: string;
  trainingId: string;
  content: string;
  authorId?: string | null;
  author?: User | null;
  createdAt: string;
}

export interface DashboardStats {
  totalTrainings: number;
  scheduledCount: number;
  ongoingCount: number;
  completedCount: number;
  avgSatisfactionScore: number;
  overallAttendanceRate: number;
  overallResponseRate: number;
  recentTrainings: Training[];
}
