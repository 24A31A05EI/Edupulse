export type PageId =
  | "dashboard"
  | "students"
  | "warnings"
  | "insights"
  | "recommendations"
  | "interventions"
  | "monitoring"
  | "analytics"
  | "settings"
  | "solution";

export type DemoRole = "Administrator" | "Faculty Mentor" | "Student Support Staff";

export type AlertCategory = "Needs Review" | "Monitor" | "No Current Alert";
export type AlertReviewStatus = "Pending Review" | "Acknowledged" | "Intervention Created" | "Dismissed";
export type InterventionStatus = "Pending" | "Contacted" | "In Progress" | "Resolved" | "Closed";
export type ProgressStatus = "Improving" | "Stable" | "Declining" | "Insufficient data";

export type SupportActionType =
  | "Faculty mentor check-in"
  | "Academic counselling"
  | "Subject-specific academic support"
  | "Assignment assistance"
  | "Study-planning guidance"
  | "Follow-up conversation";

export interface MentorRecord {
  id: string;
  name: string;
  department: string;
  email: string;
  specialization: string;
}

export interface ObservationPoint {
  id?: number;
  label: string;
  date: string;
  attendance: number | null;
  marks: number | null;
  assignments: number | null;
  engagement: number | null;
  note?: string;
  isSimulated?: boolean;
}

export interface StudentRecord {
  id: string;
  name: string;
  email: string;
  department: string;
  academicYear: string;
  section: string;
  mentorId: string;
  mentorName: string;
  previousAttendance: number | null;
  currentAttendance: number | null;
  previousMarks: number | null;
  currentMarks: number | null;
  previousAssignments: number | null;
  currentAssignments: number | null;
  previousEngagement: number | null;
  currentEngagement: number | null;
  observations: ObservationPoint[];
  lastUpdated: string;
}

export interface ThresholdConfig {
  minAttendancePct: number;
  maxAttendanceDropPct: number;
  minInternalMarks: number;
  maxMarksDropPts: number;
  minAssignmentPct: number;
  maxAssignmentDropPct: number;
  minEngagementScore: number;
  maxEngagementDropPts: number;
}

export interface AppSettings {
  thresholds: ThresholdConfig;
  departments: string[];
  academicYears: string[];
}

export interface TriggeredRule {
  indicator: "Attendance" | "Internal Marks" | "Assignments" | "Engagement";
  ruleName: string;
  previousValue: number | null;
  currentValue: number | null;
  delta: number | null;
  thresholdLabel: string;
  explanation: string;
}

export interface EarlyWarningAlert {
  id: string;
  studentId: string;
  category: AlertCategory;
  triggeredRules: TriggeredRule[];
  missingIndicators: string[];
  explanation: string;
  reviewStatus: AlertReviewStatus;
  generatedAt: string;
  reviewedAt: string | null;
}

export interface SupportRecommendationItem {
  id: string;
  studentId: string;
  actionType: SupportActionType;
  rationale: string;
  priority: "High Priority" | "Advisory" | "Optional";
  decision: "accepted" | "rejected" | "pending";
}

export interface FollowUpRecord {
  id: string;
  interventionId: string;
  studentId: string;
  date: string;
  author: string;
  note: string;
  isSimulated: boolean;
}

export interface InterventionCase {
  id: string;
  alertId: string;
  studentId: string;
  mentorId: string;
  assignedMentor: string;
  supportAction: string;
  notes: string;
  status: InterventionStatus;
  dateCreated: string;
  followUpDate: string;
  followUps: FollowUpRecord[];
}

export interface WorkspaceState {
  students: StudentRecord[];
  mentors: MentorRecord[];
  alerts: EarlyWarningAlert[];
  interventions: InterventionCase[];
  settings: AppSettings;
}

export interface GeminiInsightResponse {
  executiveSummary: string;
  keyPatterns: string[];
  conversationPrompts: string[];
  ethicalNotice: string;
}

export interface GeminiSupportPlanResponse {
  priorityFocus: string;
  actionSteps: Array<{
    category: string;
    action: string;
    timeframe: string;
  }>;
}
