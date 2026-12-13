import { useEffect, useState } from "react";
import { AlertCircle, Sliders, Sparkles } from "lucide-react";
import { ComparisonBarChart, TrendLineChart } from "../components/Charts";
import { AlertCategoryIndicator, InterventionStatusText } from "../components/StatusText";
import type {
  EarlyWarningAlert,
  GeminiInsightResponse,
  InterventionCase,
  StudentRecord,
  ThresholdConfig,
} from "../types/edupulse";
import {
  calculateObservationTrend,
  detectFirstSignalIndex,
  evaluateSingleStudent,
} from "../utils/warningEngine";

export function StudentInsightsPage({
  students,
  alerts,
  interventions,
  thresholds,
  selectedStudentId,
  onSelectStudent,
  onOpenRecommendations,
}: {
  students: StudentRecord[];
  alerts: EarlyWarningAlert[];
  interventions: InterventionCase[];
  thresholds: ThresholdConfig;
  selectedStudentId: string;
  onSelectStudent: (studentId: string) => void;
  onOpenRecommendations: (studentId: string) => void;
}) {
  const student = students.find((s) => s.id === selectedStudentId) ?? students[0];

  const [simAtt, setSimAtt] = useState<number>(student?.currentAttendance ?? 75);
  const [simMarks, setSimMarks] = useState<number>(student?.currentMarks ?? 70);
  const [simAssign, setSimAssign] = useState<number>(student?.currentAssignments ?? 75);
  const [simEng, setSimEng] = useState<number>(student?.currentEngagement ?? 6);
  const [simActive, setSimActive] = useState(false);

  const [aiLoading, setAiLoading] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);
  const [aiInsights, setAiInsights] = useState<Record<string, GeminiInsightResponse>>({});

  useEffect(() => {
    if (student) {
      setSimAtt(student.currentAttendance ?? 75);
      setSimMarks(student.currentMarks ?? 70);
      setSimAssign(student.currentAssignments ?? 75);
      setSimEng(student.currentEngagement ?? 6);
      setSimActive(false);
    }
  }, [student?.id]);

  if (!student) {
    return (
      <div className="bg-white border border-slate-200 rounded-lg p-8 text-center text-sm text-slate-500">
        No student records available.
      </div>
    );
  }

  const alert = alerts.find((a) => a.studentId === student.id);
  const studentInterventions = interventions.filter((i) => i.studentId === student.id);
  const firstSignalIdx = detectFirstSignalIndex(student.observations, thresholds);
  const progress = calculateObservationTrend(student);
  const currentAi = aiInsights[student.id];

  // What-If Simulation calculation
  const simulatedStudent: StudentRecord = {
    ...student,
    currentAttendance: simAtt,
    currentMarks: simMarks,
    currentAssignments: simAssign,
    currentEngagement: simEng,
  };
  const simulatedAlert = evaluateSingleStudent(simulatedStudent, thresholds);

  // Support Feedback Loop stages
  const hasAlert = Boolean(alert && alert.category !== "No Current Alert");
  const isReviewed = Boolean(alert && alert.reviewStatus !== "Pending Review");
  const hasIntervention = studentInterventions.length > 0;
  const hasFollowUp = studentInterventions.some((i) => i.followUps.length > 0);
  const hasPostObservation = student.observations.length > 4 || progress.status === "Improving";

  const loopSteps = [
    { label: "Alert Generated", done: hasAlert },
    { label: "Reviewed", done: isReviewed },
    { label: "Mentor Assigned", done: hasIntervention },
    { label: "Support Recorded", done: hasIntervention },
    { label: "Follow-up Completed", done: hasFollowUp },
    { label: "Progress Reviewed", done: hasPostObservation },
  ];

  const handleGenerateAiBrief = async () => {
    setAiLoading(true);
    setAiError(null);
    try {
      const res = await fetch("/api/ai/explain", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          student,
          reasons: alert?.triggeredRules.map((r) => r.explanation) ?? [alert?.explanation ?? "No active alert."],
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Unable to generate AI briefing.");
      setAiInsights((prev) => ({ ...prev, [student.id]: data as GeminiInsightResponse }));
    } catch (err) {
      setAiError(err instanceof Error ? err.message : "Failed to reach optional Gemini service.");
    } finally {
      setAiLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-xl font-bold text-slate-900">Student Insights</h1>
          <p className="text-sm text-slate-600 mt-0.5">
            Detailed academic profile, Early Signal Timeline, Support Feedback Loop, and What-If Simulation.
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <label htmlFor="insights-student-select" className="text-xs font-medium text-slate-600">
            Student:
          </label>
          <select
            id="insights-student-select"
            value={student.id}
            onChange={(e) => {
              onSelectStudent(e.target.value);
              setAiError(null);
            }}
            className="px-3 py-1.5 text-sm bg-white border border-slate-200 rounded-md"
          >
            {students.map((s) => (
              <option key={s.id} value={s.id}>
                {s.id} — {s.name}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Student Profile Summary */}
      <div className="bg-white border border-slate-200 rounded-lg p-5">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-slate-200">
          <div>
            <div className="flex flex-wrap items-center gap-3">
              <h2 className="font-display text-lg font-bold text-slate-900">
                {student.name} ({student.id})
              </h2>
              <AlertCategoryIndicator category={alert?.category ?? "No Current Alert"} />
            </div>
            <p className="text-xs text-slate-500 mt-1">
              {student.department} · {student.academicYear} · Section {student.section} · Mentor: {student.mentorName}
            </p>
          </div>
          <button
            type="button"
            onClick={() => onOpenRecommendations(student.id)}
            className="px-4 py-2 text-xs font-medium text-white bg-blue-700 hover:bg-blue-800 rounded-md whitespace-nowrap shrink-0"
          >
            Open Support Recommendations
          </button>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 pt-4">
          <div>
            <p className="text-xs text-slate-500">Attendance (Prev → Curr)</p>
            <p className="font-mono tabular-nums text-lg font-semibold text-slate-900 mt-1">
              {student.previousAttendance ?? "N/A"}% →{" "}
              <span className={student.currentAttendance !== null && student.previousAttendance !== null && student.currentAttendance < student.previousAttendance ? "text-red-700" : "text-emerald-700"}>
                {student.currentAttendance ?? "N/A"}%
              </span>
            </p>
          </div>
          <div>
            <p className="text-xs text-slate-500">Internal Marks (Prev → Curr)</p>
            <p className="font-mono tabular-nums text-lg font-semibold text-slate-900 mt-1">
              {student.previousMarks ?? "N/A"} →{" "}
              <span className={student.currentMarks !== null && student.previousMarks !== null && student.currentMarks < student.previousMarks ? "text-red-700" : "text-emerald-700"}>
                {student.currentMarks ?? "N/A"}
              </span>
            </p>
          </div>
          <div>
            <p className="text-xs text-slate-500">Assignment Completion</p>
            <p className="font-mono tabular-nums text-lg font-semibold text-slate-900 mt-1">
              {student.previousAssignments ?? "N/A"}% →{" "}
              <span className={student.currentAssignments !== null && student.previousAssignments !== null && student.currentAssignments < student.previousAssignments ? "text-red-700" : "text-emerald-700"}>
                {student.currentAssignments ?? "N/A"}%
              </span>
            </p>
          </div>
          <div>
            <p className="text-xs text-slate-500">Engagement Indicator</p>
            <p className="font-mono tabular-nums text-lg font-semibold text-slate-900 mt-1">
              {student.previousEngagement ?? "N/A"} → {student.currentEngagement ?? "N/A"} / 10
            </p>
          </div>
        </div>
      </div>

      {/* Special Feature C: Support Feedback Loop */}
      <div className="bg-white border border-slate-200 rounded-lg p-5">
        <h3 className="font-display text-sm font-semibold text-slate-900 mb-3">
          Support Feedback Loop
        </h3>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
          {loopSteps.map((step, i) => (
            <div
              key={step.label}
              className={`border rounded-md p-3 text-xs ${
                step.done
                  ? "bg-blue-50/60 border-blue-200 text-blue-900"
                  : "bg-slate-50 border-slate-200 text-slate-500"
              }`}
            >
              <div className="font-mono text-[11px]">0{i + 1}</div>
              <div className="font-semibold mt-0.5">{step.label}</div>
              <div className="mt-1 text-[11px]">{step.done ? "Completed" : "Pending"}</div>
            </div>
          ))}
        </div>
      </div>

      {/* Charts: Previous vs Current + Special Feature A: Early Signal Timeline */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white border border-slate-200 rounded-lg p-5">
          <h3 className="font-display text-sm font-semibold text-slate-900 mb-1">
            Previous vs. Current Performance Comparison
          </h3>
          <p className="text-xs text-slate-500 mb-4">
            Shows exact shifts across attendance, internal marks, and assignment completion.
          </p>
          <ComparisonBarChart
            items={[
              { label: "Attendance", previous: student.previousAttendance, current: student.currentAttendance, unit: "%" },
              { label: "Internal Marks", previous: student.previousMarks, current: student.currentMarks, unit: "" },
              { label: "Assignments", previous: student.previousAssignments, current: student.currentAssignments, unit: "%" },
            ]}
          />
        </div>

        <div className="bg-white border border-slate-200 rounded-lg p-5">
          <h3 className="font-display text-sm font-semibold text-slate-900 mb-1">
            Early Signal Timeline
          </h3>
          <p className="text-xs text-slate-500 mb-4">
            Longitudinal trajectory highlighting when configured threshold conditions were first met.
          </p>
          <TrendLineChart
            data={student.observations.map((o) => ({
              label: o.label,
              attendance: o.attendance,
              marks: o.marks,
              assignments: o.assignments,
              isSimulated: o.isSimulated,
            }))}
            firstSignalIndex={firstSignalIdx}
            height={220}
          />
        </div>
      </div>

      {/* Data-Driven Explanation + Special Feature D: What-If Simulation */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-6 bg-white border border-slate-200 rounded-lg p-5 space-y-4">
          <h3 className="font-display text-sm font-semibold text-slate-900">
            Data-Backed Alert Explanation
          </h3>
          <p className="text-sm text-slate-700 bg-slate-50 border border-slate-200 rounded-md p-3.5 leading-relaxed">
            {alert?.explanation ?? "No threshold conditions crossed."}
          </p>

          <div className="pt-2 border-t border-slate-200 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div>
                <p className="text-xs font-semibold text-slate-900">Optional Gemini AI Explanation</p>
                <p className="text-[11px] text-slate-500">Advisory natural-language briefing (works offline without API key)</p>
              </div>
              <button
                type="button"
                onClick={handleGenerateAiBrief}
                disabled={aiLoading}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-blue-700 bg-blue-50 border border-blue-200 hover:bg-blue-100 rounded-md whitespace-nowrap"
              >
                <Sparkles className="w-3.5 h-3.5" />
                {aiLoading ? "Generating..." : "Enhance with Gemini"}
              </button>
            </div>

            {aiError && (
              <div className="flex items-start gap-2 p-3 bg-amber-50 border border-amber-200 rounded-md text-xs text-amber-800">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{aiError}</span>
              </div>
            )}

            {currentAi && (
              <div className="text-xs space-y-2 bg-slate-50 border border-slate-200 rounded-md p-3.5">
                <p className="text-slate-800 leading-relaxed">{currentAi.executiveSummary}</p>
                <ul className="list-disc pl-4 space-y-1 text-slate-600">
                  {currentAi.conversationPrompts.map((p, idx) => (
                    <li key={idx}>{p}</li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        </div>

        {/* Special Feature D: Interactive What-If Simulation */}
        <div className="lg:col-span-6 bg-white border border-slate-200 rounded-lg p-5 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h3 className="font-display text-sm font-semibold text-slate-900 flex items-center gap-1.5">
                <Sliders className="w-4 h-4 text-indigo-600" />
                What-If Simulation (Hypothetical / Simulated)
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Test how hypothetical improvements change the early-warning alert without altering saved records.
              </p>
            </div>
            {simActive && (
              <button
                type="button"
                onClick={() => {
                  setSimAtt(student.currentAttendance ?? 75);
                  setSimMarks(student.currentMarks ?? 70);
                  setSimAssign(student.currentAssignments ?? 75);
                  setSimEng(student.currentEngagement ?? 6);
                  setSimActive(false);
                }}
                className="text-xs font-medium text-blue-700 hover:underline whitespace-nowrap"
              >
                Reset Sliders
              </button>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
            <div>
              <div className="flex justify-between mb-1">
                <span className="font-medium text-slate-700">Hypothetical Attendance</span>
                <span className="font-mono font-semibold">{simAtt}%</span>
              </div>
              <input
                type="range"
                min={0}
                max={100}
                value={simAtt}
                onChange={(e) => {
                  setSimAtt(Number(e.target.value));
                  setSimActive(true);
                }}
                className="w-full accent-indigo-600"
              />
            </div>

            <div>
              <div className="flex justify-between mb-1">
                <span className="font-medium text-slate-700">Hypothetical Assignments</span>
                <span className="font-mono font-semibold">{simAssign}%</span>
              </div>
              <input
                type="range"
                min={0}
                max={100}
                value={simAssign}
                onChange={(e) => {
                  setSimAssign(Number(e.target.value));
                  setSimActive(true);
                }}
                className="w-full accent-indigo-600"
              />
            </div>

            <div>
              <div className="flex justify-between mb-1">
                <span className="font-medium text-slate-700">Hypothetical Marks</span>
                <span className="font-mono font-semibold">{simMarks}/100</span>
              </div>
              <input
                type="range"
                min={0}
                max={100}
                value={simMarks}
                onChange={(e) => {
                  setSimMarks(Number(e.target.value));
                  setSimActive(true);
                }}
                className="w-full accent-indigo-600"
              />
            </div>

            <div>
              <div className="flex justify-between mb-1">
                <span className="font-medium text-slate-700">Hypothetical Engagement</span>
                <span className="font-mono font-semibold">{simEng}/10</span>
              </div>
              <input
                type="range"
                min={1}
                max={10}
                value={simEng}
                onChange={(e) => {
                  setSimEng(Number(e.target.value));
                  setSimActive(true);
                }}
                className="w-full accent-indigo-600"
              />
            </div>
          </div>

          <div className="bg-slate-50 border border-slate-200 rounded-md p-3.5 space-y-1.5">
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold text-indigo-800">
                Simulated Result (Not Saved)
              </span>
              <AlertCategoryIndicator category={simulatedAlert.category} />
            </div>
            <p className="text-xs text-slate-600 leading-relaxed">{simulatedAlert.explanation}</p>
          </div>
        </div>
      </div>

      {/* Previous Interventions & Follow-Up History */}
      <div className="bg-white border border-slate-200 rounded-lg p-5 space-y-3">
        <h3 className="font-display text-sm font-semibold text-slate-900">
          Intervention &amp; Follow-up History ({studentInterventions.length})
        </h3>
        {studentInterventions.length === 0 ? (
          <p className="text-xs text-slate-500">
            No interventions created for {student.name} yet. Click &ldquo;Open Support Recommendations&rdquo; above to plan support.
          </p>
        ) : (
          <div className="space-y-3">
            {studentInterventions.map((c) => (
              <div key={c.id} className="border border-slate-200 rounded-md p-3.5 text-xs space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-semibold text-slate-900">
                    {c.id} · {c.supportAction} · Mentor: {c.assignedMentor}
                  </span>
                  <InterventionStatusText status={c.status} />
                </div>
                <p className="text-slate-600">{c.notes}</p>
                {c.followUps.length > 0 && (
                  <div className="pt-2 border-t border-slate-100 space-y-1">
                    {c.followUps.map((f) => (
                      <div key={f.id} className="text-slate-600">
                        <span className="font-mono text-slate-500">{f.date}</span> ·{" "}
                        <span className="font-medium text-slate-800">{f.author}:</span> {f.note}
                        {f.isSimulated ? " (Simulated)" : ""}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
