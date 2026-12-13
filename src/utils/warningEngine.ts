import type {
  AlertCategory,
  AlertReviewStatus,
  EarlyWarningAlert,
  ObservationPoint,
  ProgressStatus,
  StudentRecord,
  SupportActionType,
  SupportRecommendationItem,
  ThresholdConfig,
  TriggeredRule,
} from "../types/edupulse";

export const ALL_SUPPORT_ACTIONS: SupportActionType[] = [
  "Faculty mentor check-in",
  "Academic counselling",
  "Subject-specific academic support",
  "Assignment assistance",
  "Study-planning guidance",
  "Follow-up conversation",
];

export function evaluateSingleStudent(
  student: StudentRecord,
  thresholds: ThresholdConfig,
  existingAlert?: EarlyWarningAlert
): EarlyWarningAlert {
  const rules: TriggeredRule[] = [];
  const missingIndicators: string[] = [];

  // 1. Attendance evaluation (missing values are never treated as zero)
  if (student.currentAttendance === null || student.previousAttendance === null) {
    missingIndicators.push("Attendance (missing baseline or current observation)");
  } else {
    const attDrop = student.previousAttendance - student.currentAttendance;
    if (
      student.currentAttendance < thresholds.minAttendancePct ||
      attDrop >= thresholds.maxAttendanceDropPct
    ) {
      const reasons: string[] = [];
      if (attDrop >= thresholds.maxAttendanceDropPct) {
        reasons.push(`declined by ${attDrop} percentage points`);
      }
      if (student.currentAttendance < thresholds.minAttendancePct) {
        reasons.push(`below the ${thresholds.minAttendancePct}% threshold`);
      }
      rules.push({
        indicator: "Attendance",
        ruleName: "Attendance Decline / Floor",
        previousValue: student.previousAttendance,
        currentValue: student.currentAttendance,
        delta: -attDrop,
        thresholdLabel: `< ${thresholds.minAttendancePct}% or ≥ ${thresholds.maxAttendanceDropPct} pt drop`,
        explanation: `Attendance decreased from ${student.previousAttendance}% to ${student.currentAttendance}% (${reasons.join(", ")}).`,
      });
    }
  }

  // 2. Assignment completion evaluation
  if (student.currentAssignments === null || student.previousAssignments === null) {
    missingIndicators.push("Assignments (missing baseline or current observation)");
  } else {
    const assignDrop = student.previousAssignments - student.currentAssignments;
    if (
      student.currentAssignments < thresholds.minAssignmentPct ||
      assignDrop >= thresholds.maxAssignmentDropPct
    ) {
      const reasons: string[] = [];
      if (assignDrop >= thresholds.maxAssignmentDropPct) {
        reasons.push(`declined by ${assignDrop} percentage points`);
      }
      if (student.currentAssignments < thresholds.minAssignmentPct) {
        reasons.push(`below the ${thresholds.minAssignmentPct}% threshold`);
      }
      rules.push({
        indicator: "Assignments",
        ruleName: "Assignment Completion Decline",
        previousValue: student.previousAssignments,
        currentValue: student.currentAssignments,
        delta: -assignDrop,
        thresholdLabel: `< ${thresholds.minAssignmentPct}% or ≥ ${thresholds.maxAssignmentDropPct} pt drop`,
        explanation: `Assignment completion decreased from ${student.previousAssignments}% to ${student.currentAssignments}% (${reasons.join(", ")}).`,
      });
    }
  }

  // 3. Internal marks evaluation
  if (student.currentMarks === null || student.previousMarks === null) {
    missingIndicators.push("Internal Marks (missing baseline or current observation)");
  } else {
    const marksDrop = student.previousMarks - student.currentMarks;
    if (
      student.currentMarks < thresholds.minInternalMarks ||
      marksDrop >= thresholds.maxMarksDropPts
    ) {
      const reasons: string[] = [];
      if (marksDrop >= thresholds.maxMarksDropPts) {
        reasons.push(`declined by ${marksDrop} points`);
      }
      if (student.currentMarks < thresholds.minInternalMarks) {
        reasons.push(`below the ${thresholds.minInternalMarks} mark threshold`);
      }
      rules.push({
        indicator: "Internal Marks",
        ruleName: "Internal Marks Decline",
        previousValue: student.previousMarks,
        currentValue: student.currentMarks,
        delta: -marksDrop,
        thresholdLabel: `< ${thresholds.minInternalMarks} or ≥ ${thresholds.maxMarksDropPts} pt drop`,
        explanation: `Internal marks decreased from ${student.previousMarks} to ${student.currentMarks} (${reasons.join(", ")}).`,
      });
    }
  }

  // 4. Engagement evaluation
  if (student.currentEngagement === null) {
    missingIndicators.push("Engagement (not recorded)");
  } else {
    const engDrop =
      student.previousEngagement !== null
        ? student.previousEngagement - student.currentEngagement
        : 0;
    if (
      student.currentEngagement <= thresholds.minEngagementScore ||
      engDrop >= thresholds.maxEngagementDropPts
    ) {
      rules.push({
        indicator: "Engagement",
        ruleName: "Engagement Indicator Shift",
        previousValue: student.previousEngagement,
        currentValue: student.currentEngagement,
        delta: student.previousEngagement !== null ? -engDrop : null,
        thresholdLabel: `≤ ${thresholds.minEngagementScore}/10 or ≥ ${thresholds.maxEngagementDropPts} pt drop`,
        explanation:
          student.previousEngagement !== null
            ? `Engagement moved from ${student.previousEngagement}/10 to ${student.currentEngagement}/10.`
            : `Engagement indicator recorded at ${student.currentEngagement}/10 (at or below ${thresholds.minEngagementScore}/10).`,
      });
    }
  }

  let category: AlertCategory = "No Current Alert";
  if (rules.length >= 2) {
    category = "Needs Review";
  } else if (rules.length === 1) {
    const r = rules[0];
    const sharpDrop =
      r.delta !== null && Math.abs(r.delta) >= 20;
    category = sharpDrop ? "Needs Review" : "Monitor";
  }

  let explanation = "";
  if (rules.length === 0) {
    explanation =
      missingIndicators.length > 0
        ? `No threshold conditions were crossed among available indicators. Note: ${missingIndicators.join("; ")}.`
        : "All monitored indicators remain within the configured demonstration thresholds.";
  } else {
    const details = rules.map((r) => r.explanation).join(" ");
    explanation = `${details} These changes exceed the configured demonstration thresholds. A faculty review is recommended.`;
  }

  const reviewStatus: AlertReviewStatus =
    category === "No Current Alert"
      ? "Dismissed"
      : existingAlert && existingAlert.category !== "No Current Alert"
        ? existingAlert.reviewStatus
        : "Pending Review";

  return {
    id: existingAlert?.id ?? `ALT-${student.id}`,
    studentId: student.id,
    category,
    triggeredRules: rules,
    missingIndicators,
    explanation,
    reviewStatus,
    generatedAt: existingAlert?.generatedAt ?? student.lastUpdated,
    reviewedAt: existingAlert?.reviewedAt ?? null,
  };
}

export function evaluateStudentWarnings(
  students: StudentRecord[],
  thresholds: ThresholdConfig,
  existingAlerts: EarlyWarningAlert[] = []
): EarlyWarningAlert[] {
  const existingMap = new Map(existingAlerts.map((a) => [a.studentId, a]));

  const evaluated = students.map((student) =>
    evaluateSingleStudent(student, thresholds, existingMap.get(student.id))
  );

  const rank: Record<AlertCategory, number> = {
    "Needs Review": 0,
    Monitor: 1,
    "No Current Alert": 2,
  };

  return evaluated.sort((a, b) => {
    if (rank[a.category] !== rank[b.category]) {
      return rank[a.category] - rank[b.category];
    }
    return b.triggeredRules.length - a.triggeredRules.length;
  });
}

export function detectFirstSignalIndex(
  observations: ObservationPoint[],
  thresholds: ThresholdConfig
): number | null {
  if (observations.length < 2) return null;
  const baseline = observations[0];

  for (let i = 1; i < observations.length; i++) {
    const obs = observations[i];
    const attMet =
      obs.attendance !== null &&
      baseline.attendance !== null &&
      (obs.attendance < thresholds.minAttendancePct ||
        baseline.attendance - obs.attendance >= thresholds.maxAttendanceDropPct);
    const marksMet =
      obs.marks !== null &&
      baseline.marks !== null &&
      (obs.marks < thresholds.minInternalMarks ||
        baseline.marks - obs.marks >= thresholds.maxMarksDropPts);
    const assignMet =
      obs.assignments !== null &&
      baseline.assignments !== null &&
      (obs.assignments < thresholds.minAssignmentPct ||
        baseline.assignments - obs.assignments >= thresholds.maxAssignmentDropPct);

    if (attMet || marksMet || assignMet) {
      return i;
    }
  }
  return null;
}

export function generateSupportRecommendations(
  student: StudentRecord,
  alert?: EarlyWarningAlert
): SupportRecommendationItem[] {
  const indicators = new Set(alert?.triggeredRules.map((r) => r.indicator) ?? []);
  const items: SupportRecommendationItem[] = [];

  items.push({
    id: `REC-${student.id}-checkin`,
    studentId: student.id,
    actionType: "Faculty mentor check-in",
    rationale: `Schedule a brief, supportive conversation with ${student.mentorName} to check on coursework workload and attendance barriers.`,
    priority: alert?.category === "Needs Review" ? "High Priority" : "Advisory",
    decision: "accepted",
  });

  if (indicators.has("Assignments")) {
    items.push({
      id: `REC-${student.id}-assign`,
      studentId: student.id,
      actionType: "Assignment assistance",
      rationale: `Assignment completion has declined (${student.previousAssignments ?? "N/A"}% → ${student.currentAssignments ?? "N/A"}%). A faculty mentor may check whether the student needs help understanding coursework or managing assignment deadlines.`,
      priority: "High Priority",
      decision: "accepted",
    });
  }

  if (indicators.has("Internal Marks")) {
    items.push({
      id: `REC-${student.id}-subject`,
      studentId: student.id,
      actionType: "Subject-specific academic support",
      rationale: `Internal marks shifted (${student.previousMarks ?? "N/A"} → ${student.currentMarks ?? "N/A"}). Consider peer tutoring, lab problem-solving sessions, or office hours review.`,
      priority: "High Priority",
      decision: "accepted",
    });
  }

  if (indicators.has("Attendance") || indicators.has("Engagement")) {
    items.push({
      id: `REC-${student.id}-counsel`,
      studentId: student.id,
      actionType: "Academic counselling",
      rationale: `Attendance (${student.currentAttendance ?? "N/A"}%) and engagement (${student.currentEngagement ?? "N/A"}/10) declined. Connecting with academic counselling may help align study schedules and support services.`,
      priority: alert?.category === "Needs Review" ? "High Priority" : "Advisory",
      decision: "pending",
    });
  }

  items.push({
    id: `REC-${student.id}-study`,
    studentId: student.id,
    actionType: "Study-planning guidance",
    rationale: "Co-create a realistic 2-week timetable prioritizing overdue labs and upcoming internal assessments.",
    priority: "Advisory",
    decision: "pending",
  });

  items.push({
    id: `REC-${student.id}-followup`,
    studentId: student.id,
    actionType: "Follow-up conversation",
    rationale: "Set a 14-day review checkpoint to check whether agreed support measures are helping.",
    priority: "Advisory",
    decision: "pending",
  });

  return items;
}

export function calculateObservationTrend(student: StudentRecord): {
  status: ProgressStatus;
  attendanceDelta: number | null;
  marksDelta: number | null;
  assignmentsDelta: number | null;
  engagementDelta: number | null;
} {
  const obs = student.observations;
  if (obs.length < 2) {
    return {
      status: "Insufficient data",
      attendanceDelta: null,
      marksDelta: null,
      assignmentsDelta: null,
      engagementDelta: null,
    };
  }

  const prev = obs[obs.length - 2];
  const latest = obs[obs.length - 1];

  const attendanceDelta =
    latest.attendance !== null && prev.attendance !== null
      ? latest.attendance - prev.attendance
      : null;
  const marksDelta =
    latest.marks !== null && prev.marks !== null ? latest.marks - prev.marks : null;
  const assignmentsDelta =
    latest.assignments !== null && prev.assignments !== null
      ? latest.assignments - prev.assignments
      : null;
  const engagementDelta =
    latest.engagement !== null && prev.engagement !== null
      ? latest.engagement - prev.engagement
      : null;

  const availableDeltas = [attendanceDelta, marksDelta, assignmentsDelta].filter(
    (d): d is number => d !== null
  );

  if (availableDeltas.length === 0) {
    return {
      status: "Insufficient data",
      attendanceDelta,
      marksDelta,
      assignmentsDelta,
      engagementDelta,
    };
  }

  const composite = availableDeltas.reduce((sum, v) => sum + v, 0);
  let status: ProgressStatus = "Stable";
  if (composite >= 8) {
    status = "Improving";
  } else if (composite <= -8) {
    status = "Declining";
  }

  return {
    status,
    attendanceDelta,
    marksDelta,
    assignmentsDelta,
    engagementDelta,
  };
}
