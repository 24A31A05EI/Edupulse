import { useState } from "react";
import { RefreshCw, Search } from "lucide-react";
import { AlertCategoryIndicator, ReviewStatusText } from "../components/StatusText";
import type {
  AlertCategory,
  AlertReviewStatus,
  EarlyWarningAlert,
  StudentRecord,
  ThresholdConfig,
} from "../types/edupulse";

export function EarlyWarningPage({
  students,
  alerts,
  thresholds,
  onRunScan,
  onUpdateAlertStatus,
  onInspectStudent,
  onOpenRecommendations,
}: {
  students: StudentRecord[];
  alerts: EarlyWarningAlert[];
  thresholds: ThresholdConfig;
  onRunScan: () => void;
  onUpdateAlertStatus: (alertId: string, status: AlertReviewStatus) => void;
  onInspectStudent: (studentId: string) => void;
  onOpenRecommendations: (studentId: string) => void;
}) {
  const [categoryFilter, setCategoryFilter] = useState<"All" | AlertCategory>("All");
  const [search, setSearch] = useState("");
  const [selectedAlertId, setSelectedAlertId] = useState<string>("ALT-S-104");

  const studentMap = new Map(students.map((s) => [s.id, s]));

  const needsReviewCnt = alerts.filter((a) => a.category === "Needs Review").length;
  const monitorCnt = alerts.filter((a) => a.category === "Monitor").length;
  const noAlertCnt = alerts.filter((a) => a.category === "No Current Alert").length;

  const visibleAlerts = alerts.filter((a) => {
    const st = studentMap.get(a.studentId);
    const q = search.trim().toLowerCase();
    const matchQ =
      !q ||
      a.studentId.toLowerCase().includes(q) ||
      (st?.name.toLowerCase().includes(q) ?? false);
    const matchCat = categoryFilter === "All" || a.category === categoryFilter;
    return matchQ && matchCat;
  });

  const activeAlert =
    visibleAlerts.find((a) => a.id === selectedAlertId) ?? visibleAlerts[0] ?? alerts[0];
  const activeStudent = activeAlert ? studentMap.get(activeAlert.studentId) : undefined;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-xl font-bold text-slate-900">Early Warning Detection</h1>
          <p className="text-sm text-slate-600 mt-0.5">
            Transparent rule-based detection comparing current vs. historical observations. Missing values are excluded rather than treated as zero.
          </p>
        </div>

        <button
          type="button"
          onClick={onRunScan}
          className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-blue-700 hover:bg-blue-800 rounded-md whitespace-nowrap shrink-0"
        >
          <RefreshCw className="w-3.5 h-3.5" />
          Generate Alerts
        </button>
      </div>

      {/* Alert Summary & Active Demonstration Thresholds */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-white border border-slate-200 rounded-lg p-4">
          <p className="text-xs font-medium text-slate-500">Needs Review</p>
          <p className="font-display text-2xl font-bold text-red-700 tabular-nums mt-1">{needsReviewCnt}</p>
          <p className="text-xs text-slate-500 mt-1">Multiple thresholds crossed or sharp drop</p>
        </div>
        <div className="bg-white border border-slate-200 rounded-lg p-4">
          <p className="text-xs font-medium text-slate-500">Monitor</p>
          <p className="font-display text-2xl font-bold text-amber-700 tabular-nums mt-1">{monitorCnt}</p>
          <p className="text-xs text-slate-500 mt-1">Single indicator shift worth watching</p>
        </div>
        <div className="bg-white border border-slate-200 rounded-lg p-4">
          <p className="text-xs font-medium text-slate-500">No Current Alert</p>
          <p className="font-display text-2xl font-bold text-emerald-700 tabular-nums mt-1">{noAlertCnt}</p>
          <p className="text-xs text-slate-500 mt-1">Within demonstration thresholds</p>
        </div>
      </div>

      {/* Configured Demonstration Defaults */}
      <div className="bg-white border border-slate-200 rounded-lg p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-x-5 gap-y-1.5 text-xs text-slate-600">
          <span className="font-semibold text-slate-900">Demonstration Defaults:</span>
          <span>Attendance drop ≥ <strong className="font-mono text-slate-900">{thresholds.maxAttendanceDropPct} pts</strong> or &lt; {thresholds.minAttendancePct}%</span>
          <span>Assignments drop ≥ <strong className="font-mono text-slate-900">{thresholds.maxAssignmentDropPct} pts</strong> or &lt; {thresholds.minAssignmentPct}%</span>
          <span>Marks drop ≥ <strong className="font-mono text-slate-900">{thresholds.maxMarksDropPts} pts</strong> or &lt; {thresholds.minInternalMarks}</span>
          <span>Engagement ≤ <strong className="font-mono text-slate-900">{thresholds.minEngagementScore}/10</strong></span>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search student..."
              className="pl-8 pr-2.5 py-1 text-xs border border-slate-200 rounded-md"
            />
          </div>
          <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-md">
            {(["All", "Needs Review", "Monitor", "No Current Alert"] as const).map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setCategoryFilter(cat)}
                className={`px-2.5 py-1 text-xs font-medium rounded transition-colors whitespace-nowrap ${
                  categoryFilter === cat
                    ? "bg-white text-slate-900 shadow-xs"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Split View: Alert Table + Explainable Alert Details */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 bg-white border border-slate-200 rounded-lg overflow-hidden">
          <div className="px-5 py-3.5 border-b border-slate-200">
            <h2 className="font-display text-sm font-semibold text-slate-900">
              Student Alert Table ({visibleAlerts.length})
            </h2>
          </div>
          <div className="overflow-x-auto max-h-[540px] overflow-y-auto">
            <table className="w-full text-left border-collapse">
              <thead className="sticky top-0 bg-slate-50 border-b border-slate-200 text-xs font-medium text-slate-500">
                <tr>
                  <th className="py-2.5 px-4">Student</th>
                  <th className="py-2.5 px-3 text-right">Att Δ</th>
                  <th className="py-2.5 px-3 text-right">Assign Δ</th>
                  <th className="py-2.5 px-3 text-right">Marks Δ</th>
                  <th className="py-2.5 px-4">Category</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 text-xs">
                {visibleAlerts.map((alert) => {
                  const st = studentMap.get(alert.studentId);
                  if (!st) return null;
                  const attDelta =
                    st.currentAttendance !== null && st.previousAttendance !== null
                      ? st.currentAttendance - st.previousAttendance
                      : null;
                  const assignDelta =
                    st.currentAssignments !== null && st.previousAssignments !== null
                      ? st.currentAssignments - st.previousAssignments
                      : null;
                  const marksDelta =
                    st.currentMarks !== null && st.previousMarks !== null
                      ? st.currentMarks - st.previousMarks
                      : null;
                  const selected = activeAlert?.id === alert.id;

                  return (
                    <tr
                      key={alert.id}
                      onClick={() => setSelectedAlertId(alert.id)}
                      className={`cursor-pointer transition-colors ${
                        selected ? "bg-blue-50/70" : "hover:bg-slate-50"
                      }`}
                    >
                      <td className="py-2.5 px-4">
                        <div className="font-semibold text-slate-900">{st.name}</div>
                        <div className="font-mono text-slate-500">{st.id} · {st.department}</div>
                      </td>
                      <td className={`py-2.5 px-3 text-right font-mono tabular-nums ${attDelta !== null && attDelta <= -15 ? "text-red-700 font-semibold" : "text-slate-600"}`}>
                        {attDelta !== null ? `${attDelta > 0 ? "+" : ""}${attDelta} pts` : "N/A"}
                      </td>
                      <td className={`py-2.5 px-3 text-right font-mono tabular-nums ${assignDelta !== null && assignDelta <= -20 ? "text-red-700 font-semibold" : "text-slate-600"}`}>
                        {assignDelta !== null ? `${assignDelta > 0 ? "+" : ""}${assignDelta} pts` : "N/A"}
                      </td>
                      <td className={`py-2.5 px-3 text-right font-mono tabular-nums ${marksDelta !== null && marksDelta <= -15 ? "text-red-700 font-semibold" : "text-slate-600"}`}>
                        {marksDelta !== null ? `${marksDelta > 0 ? "+" : ""}${marksDelta} pts` : "N/A"}
                      </td>
                      <td className="py-2.5 px-4">
                        <AlertCategoryIndicator category={alert.category} />
                        <div className="mt-0.5">
                          <ReviewStatusText status={alert.reviewStatus} />
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>

        {/* Explainable Alert Detail Panel */}
        <div className="lg:col-span-5 bg-white border border-slate-200 rounded-lg p-5 space-y-4 h-fit">
          {activeAlert && activeStudent ? (
            <>
              <div className="border-b border-slate-200 pb-3">
                <div className="flex items-center justify-between gap-2">
                  <h2 className="font-display text-base font-bold text-slate-900">
                    {activeStudent.name} ({activeStudent.id})
                  </h2>
                  <AlertCategoryIndicator category={activeAlert.category} />
                </div>
                <p className="text-xs text-slate-500 mt-1">
                  {activeStudent.department} · {activeStudent.academicYear} · Sec {activeStudent.section} · Mentor:{" "}
                  {activeStudent.mentorName}
                </p>
              </div>

              <div>
                <p className="text-xs font-semibold text-slate-900 mb-1.5">
                  Explainable Alert Summary
                </p>
                <p className="text-sm text-slate-700 leading-relaxed bg-slate-50 border border-slate-200 rounded-md p-3.5">
                  {activeAlert.explanation}
                </p>
              </div>

              {activeAlert.triggeredRules.length > 0 && (
                <div className="space-y-2">
                  <p className="text-xs font-semibold text-slate-900">
                    Contributing Indicators &amp; Threshold Rules
                  </p>
                  {activeAlert.triggeredRules.map((rule, idx) => (
                    <div key={idx} className="text-xs border border-slate-200 rounded-md p-3 space-y-1">
                      <div className="flex items-center justify-between font-medium text-slate-900">
                        <span>{rule.ruleName}</span>
                        <span className="font-mono tabular-nums text-red-700">
                          {rule.previousValue ?? "N/A"} → {rule.currentValue ?? "N/A"}
                        </span>
                      </div>
                      <p className="text-slate-600">{rule.explanation}</p>
                      <p className="text-slate-400">Configured threshold: {rule.thresholdLabel}</p>
                    </div>
                  ))}
                </div>
              )}

              {activeAlert.missingIndicators.length > 0 && (
                <div className="text-xs text-slate-600 bg-slate-50 border border-slate-200 rounded-md p-3">
                  <span className="font-semibold text-slate-800">Missing Data Handling:</span>{" "}
                  {activeAlert.missingIndicators.join("; ")}. Missing fields are never treated as zero.
                </div>
              )}

              <div className="pt-2 border-t border-slate-200 flex flex-wrap items-center gap-2">
                {activeAlert.category !== "No Current Alert" &&
                  activeAlert.reviewStatus === "Pending Review" && (
                    <button
                      type="button"
                      onClick={() => onUpdateAlertStatus(activeAlert.id, "Acknowledged")}
                      className="px-3 py-1.5 text-xs font-medium text-slate-700 border border-slate-200 hover:bg-slate-50 rounded-md"
                    >
                      Acknowledge Review
                    </button>
                  )}
                <button
                  type="button"
                  onClick={() => onInspectStudent(activeStudent.id)}
                  className="px-3 py-1.5 text-xs font-medium text-slate-700 border border-slate-200 hover:bg-slate-50 rounded-md"
                >
                  Open Student Insights
                </button>
                {activeAlert.category !== "No Current Alert" && (
                  <button
                    type="button"
                    onClick={() => onOpenRecommendations(activeStudent.id)}
                    className="px-3.5 py-1.5 text-xs font-medium text-white bg-blue-700 hover:bg-blue-800 rounded-md"
                  >
                    View Support Recommendations
                  </button>
                )}
              </div>
            </>
          ) : (
            <p className="text-sm text-slate-500">Select a student alert to inspect its explanation.</p>
          )}
        </div>
      </div>
    </div>
  );
}
