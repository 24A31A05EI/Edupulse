import { useState } from "react";
import type { FormEvent } from "react";
import { Info } from "lucide-react";
import { TrendLineChart } from "../components/Charts";
import { InterventionStatusText, ProgressStatusIndicator } from "../components/StatusText";
import type {
  InterventionCase,
  ObservationPoint,
  StudentRecord,
  ThresholdConfig,
} from "../types/edupulse";
import {
  calculateObservationTrend,
  detectFirstSignalIndex,
} from "../utils/warningEngine";

export function ProgressMonitoringPage({
  students,
  interventions,
  thresholds,
  selectedStudentId,
  onSelectStudent,
  onLogObservation,
}: {
  students: StudentRecord[];
  interventions: InterventionCase[];
  thresholds: ThresholdConfig;
  selectedStudentId: string;
  onSelectStudent: (studentId: string) => void;
  onLogObservation: (studentId: string, observation: ObservationPoint) => void;
}) {
  const activeStudent = students.find((s) => s.id === selectedStudentId) ?? students[0];

  const [label, setLabel] = useState("Obs 5 (Follow-up)");
  const [attendance, setAttendance] = useState<string>(
    activeStudent?.currentAttendance !== null && activeStudent?.currentAttendance !== undefined
      ? String(Math.min(100, activeStudent.currentAttendance + 10))
      : "78"
  );
  const [marks, setMarks] = useState<string>(
    activeStudent?.currentMarks !== null && activeStudent?.currentMarks !== undefined
      ? String(Math.min(100, activeStudent.currentMarks + 9))
      : "72"
  );
  const [assignments, setAssignments] = useState<string>(
    activeStudent?.currentAssignments !== null && activeStudent?.currentAssignments !== undefined
      ? String(Math.min(100, activeStudent.currentAssignments + 18))
      : "80"
  );
  const [engagement, setEngagement] = useState<string>(
    activeStudent?.currentEngagement !== null && activeStudent?.currentEngagement !== undefined
      ? String(Math.min(10, activeStudent.currentEngagement + 2))
      : "7"
  );
  const [note, setNote] = useState("");
  const [isSimulated, setIsSimulated] = useState(false);
  const [savedNotice, setSavedNotice] = useState<string | null>(null);

  if (!activeStudent) {
    return (
      <div className="bg-white border border-slate-200 rounded-lg p-8 text-center text-sm text-slate-500">
        No student records available for monitoring.
      </div>
    );
  }

  const handleStudentChange = (id: string) => {
    onSelectStudent(id);
    const next = students.find((s) => s.id === id);
    if (next) {
      setAttendance(String(Math.min(100, (next.currentAttendance ?? 70) + 10)));
      setMarks(String(Math.min(100, (next.currentMarks ?? 65) + 8)));
      setAssignments(String(Math.min(100, (next.currentAssignments ?? 65) + 15)));
      setEngagement(String(Math.min(10, (next.currentEngagement ?? 5) + 2)));
    }
    setSavedNotice(null);
  };

  const applySimulatedFollowUpPreset = () => {
    setIsSimulated(true);
    setLabel("Obs 5 (Simulated Follow-up)");
    setAttendance(String(Math.min(100, (activeStudent.currentAttendance ?? 68) + 14)));
    setMarks(String(Math.min(100, (activeStudent.currentMarks ?? 61) + 11)));
    setAssignments(String(Math.min(100, (activeStudent.currentAssignments ?? 60) + 22)));
    setEngagement(String(Math.min(10, (activeStudent.currentEngagement ?? 4) + 3)));
    setNote("Simulated post-mentoring observation for presentation demonstration.");
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const today = new Date().toISOString().slice(0, 10);
    const parseOpt = (val: string, max: number) => {
      const t = val.trim();
      if (!t) return null;
      const n = Number(t);
      return Number.isNaN(n) ? null : Math.max(0, Math.min(max, n));
    };

    onLogObservation(activeStudent.id, {
      label: label.trim() || `Obs ${activeStudent.observations.length + 1}`,
      date: today,
      attendance: parseOpt(attendance, 100),
      marks: parseOpt(marks, 100),
      assignments: parseOpt(assignments, 100),
      engagement: parseOpt(engagement, 10),
      note: note.trim() || "Follow-up academic observation recorded.",
      isSimulated,
    });
    setNote("");
    setSavedNotice(
      `Saved ${isSimulated ? "simulated " : ""}observation for ${activeStudent.name} (${activeStudent.id}) to SQLite.`
    );
  };

  const trend = calculateObservationTrend(activeStudent);
  const firstSignalIdx = detectFirstSignalIndex(activeStudent.observations, thresholds);
  const studentInterventions = interventions.filter((i) => i.studentId === activeStudent.id);

  const fmtDelta = (d: number | null, unit = "") => {
    if (d === null) return "N/A";
    return `${d > 0 ? "+" : ""}${d}${unit}`;
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-xl font-bold text-slate-900">Progress Monitoring</h1>
          <p className="text-sm text-slate-600 mt-0.5">
            Record subsequent observations after support and review attendance, marks, assignment, and engagement shifts.
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <label htmlFor="monitor-student-select" className="text-xs font-medium text-slate-600">
            Student:
          </label>
          <select
            id="monitor-student-select"
            value={activeStudent.id}
            onChange={(e) => handleStudentChange(e.target.value)}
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

      {/* Non-causation Notice */}
      <div className="bg-white border border-slate-200 rounded-lg px-4 py-3 flex items-start gap-2.5 text-xs text-slate-600">
        <Info className="w-4 h-4 text-blue-700 shrink-0 mt-0.5" />
        <span>
          Observed improvements show changes in subsequent academic records following mentoring and do not by themselves prove causation.
        </span>
      </div>

      {savedNotice && (
        <div className="bg-emerald-50 border border-emerald-200 rounded-lg px-4 py-3 text-xs text-emerald-800">
          {savedNotice}
        </div>
      )}

      {/* Latest Delta Summary Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
        <div className="bg-white border border-slate-200 rounded-lg p-4">
          <p className="text-xs text-slate-500">Progress Status</p>
          <div className="mt-2">
            <ProgressStatusIndicator status={trend.status} />
          </div>
        </div>
        <div className="bg-white border border-slate-200 rounded-lg p-4">
          <p className="text-xs text-slate-500">Attendance Change</p>
          <p className="font-mono tabular-nums text-lg font-bold text-slate-900 mt-1">
            {fmtDelta(trend.attendanceDelta, " pts")}
          </p>
        </div>
        <div className="bg-white border border-slate-200 rounded-lg p-4">
          <p className="text-xs text-slate-500">Marks Change</p>
          <p className="font-mono tabular-nums text-lg font-bold text-slate-900 mt-1">
            {fmtDelta(trend.marksDelta, " pts")}
          </p>
        </div>
        <div className="bg-white border border-slate-200 rounded-lg p-4">
          <p className="text-xs text-slate-500">Assignments Change</p>
          <p className="font-mono tabular-nums text-lg font-bold text-slate-900 mt-1">
            {fmtDelta(trend.assignmentsDelta, " pts")}
          </p>
        </div>
        <div className="bg-white border border-slate-200 rounded-lg p-4">
          <p className="text-xs text-slate-500">Engagement Change</p>
          <p className="font-mono tabular-nums text-lg font-bold text-slate-900 mt-1">
            {fmtDelta(trend.engagementDelta, "")}
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 bg-white border border-slate-200 rounded-lg p-5 space-y-5">
          <div>
            <h2 className="font-display text-base font-semibold text-slate-900">
              {activeStudent.name} ({activeStudent.id}) — Observation &amp; Intervention Timeline
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Compares latest observation against prior checkpoints across the semester.
            </p>
          </div>

          <TrendLineChart
            data={activeStudent.observations.map((o) => ({
              label: o.label,
              attendance: o.attendance,
              marks: o.marks,
              assignments: o.assignments,
              isSimulated: o.isSimulated,
            }))}
            firstSignalIndex={firstSignalIdx}
            height={240}
          />

          <div className="border-t border-slate-200 pt-4 space-y-2">
            <p className="text-xs font-semibold text-slate-800">Recorded Observations</p>
            <div className="divide-y divide-slate-200">
              {activeStudent.observations.map((obs, idx) => (
                <div key={idx} className="py-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
                  <div>
                    <span className="font-medium text-slate-900">{obs.label}</span>
                    {obs.isSimulated && (
                      <span className="ml-2 font-medium text-indigo-700">(Simulated)</span>
                    )}
                    <span className="text-slate-400 mx-2">·</span>
                    <span className="font-mono text-slate-500">{obs.date}</span>
                    {obs.note && <p className="text-slate-600 mt-0.5">{obs.note}</p>}
                  </div>
                  <div className="font-mono tabular-nums text-slate-700 shrink-0">
                    Att {obs.attendance ?? "N/A"}% · Marks {obs.marks ?? "N/A"} · Assign {obs.assignments ?? "N/A"}%
                  </div>
                </div>
              ))}
            </div>
          </div>

          {studentInterventions.length > 0 && (
            <div className="border-t border-slate-200 pt-4 space-y-2">
              <p className="text-xs font-semibold text-slate-800">Intervention Timeline</p>
              {studentInterventions.map((c) => (
                <div key={c.id} className="text-xs bg-slate-50 border border-slate-200 rounded-md p-3 flex items-center justify-between gap-2">
                  <div>
                    <span className="font-mono font-semibold text-blue-700">{c.id}</span> ·{" "}
                    <span>{c.supportAction}</span> · <span>Mentor: {c.assignedMentor}</span>
                  </div>
                  <InterventionStatusText status={c.status} />
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Log Subsequent Observation Form */}
        <div className="lg:col-span-5 bg-white border border-slate-200 rounded-lg p-5 space-y-4 h-fit">
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-display text-base font-semibold text-slate-900">
              Record Later Observation
            </h2>
            <button
              type="button"
              onClick={applySimulatedFollowUpPreset}
              className="text-xs font-medium text-indigo-700 hover:underline whitespace-nowrap"
            >
              Simulate Follow-up (Demo)
            </button>
          </div>
          <p className="text-xs text-slate-500">
            Enter actual post-intervention observations or use the clearly labeled simulated follow-up option during a live presentation.
          </p>

          <form onSubmit={handleSubmit} className="space-y-3.5">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Observation Label</label>
              <input
                type="text"
                required
                value={label}
                onChange={(e) => setLabel(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-md"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Attendance %</label>
                <input
                  type="text"
                  value={attendance}
                  onChange={(e) => setAttendance(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-200 rounded-md font-mono"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Internal Marks</label>
                <input
                  type="text"
                  value={marks}
                  onChange={(e) => setMarks(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-200 rounded-md font-mono"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Assignments %</label>
                <input
                  type="text"
                  value={assignments}
                  onChange={(e) => setAssignments(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-200 rounded-md font-mono"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Engagement (1–10)</label>
                <input
                  type="text"
                  value={engagement}
                  onChange={(e) => setEngagement(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-200 rounded-md font-mono"
                />
              </div>
            </div>

            <label className="flex items-center gap-2 text-xs text-slate-700">
              <input
                type="checkbox"
                checked={isSimulated}
                onChange={(e) => setIsSimulated(e.target.checked)}
                className="rounded border-slate-300"
              />
              Mark as Simulated Follow-up (Presentation Demo)
            </label>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Observation Notes</label>
              <textarea
                rows={2}
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="Note attendance consistency, completed assignments, or mentor follow-up..."
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-md"
              />
            </div>

            <button
              type="submit"
              className="w-full px-4 py-2.5 text-xs font-medium text-white bg-blue-700 hover:bg-blue-800 rounded-md"
            >
              Save Observation to SQLite
            </button>
          </form>
        </div>
      </div>

      {/* Cohort Trajectory Table */}
      <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200">
          <h2 className="font-display text-base font-semibold text-slate-900">
            Cohort Progress Summary
          </h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-xs font-medium text-slate-500">
                <th className="py-2.5 px-4">Student</th>
                <th className="py-2.5 px-3">Department · Year</th>
                <th className="py-2.5 px-3 text-right">Att</th>
                <th className="py-2.5 px-3 text-right">Marks</th>
                <th className="py-2.5 px-3 text-right">Assign</th>
                <th className="py-2.5 px-4 text-right">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 text-xs">
              {students.slice(0, 14).map((s) => {
                const stTrend = calculateObservationTrend(s);
                return (
                  <tr
                    key={s.id}
                    onClick={() => handleStudentChange(s.id)}
                    className="hover:bg-slate-50 cursor-pointer"
                  >
                    <td className="py-2.5 px-4 font-medium text-slate-900">
                      {s.name} <span className="font-mono text-slate-500 ml-1">{s.id}</span>
                    </td>
                    <td className="py-2.5 px-3 text-slate-600">
                      {s.department} · {s.academicYear}
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono tabular-nums">{s.currentAttendance ?? "N/A"}%</td>
                    <td className="py-2.5 px-3 text-right font-mono tabular-nums">{s.currentMarks ?? "N/A"}</td>
                    <td className="py-2.5 px-3 text-right font-mono tabular-nums">{s.currentAssignments ?? "N/A"}%</td>
                    <td className="py-2.5 px-4 text-right">
                      <ProgressStatusIndicator status={stTrend.status} />
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
