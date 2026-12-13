import { useState } from "react";
import { ArrowRight, Search } from "lucide-react";
import { HorizontalMetricBars, TrendLineChart } from "../components/Charts";
import {
  AlertCategoryIndicator,
  InterventionStatusText,
  ReviewStatusText,
} from "../components/StatusText";
import type {
  AppSettings,
  DemoRole,
  EarlyWarningAlert,
  InterventionCase,
  PageId,
  StudentRecord,
} from "../types/edupulse";

export function DashboardPage({
  students,
  alerts,
  interventions,
  settings,
  demoRole,
  onNavigate,
  onInspectStudent,
}: {
  students: StudentRecord[];
  alerts: EarlyWarningAlert[];
  interventions: InterventionCase[];
  settings: AppSettings;
  demoRole: DemoRole;
  onNavigate: (page: PageId) => void;
  onInspectStudent: (studentId: string) => void;
}) {
  const [search, setSearch] = useState("");
  const [deptFilter, setDeptFilter] = useState("All");
  const [yearFilter, setYearFilter] = useState("All");
  const [sectionFilter, setSectionFilter] = useState("All");

  const filteredStudents = students.filter((s) => {
    const q = search.trim().toLowerCase();
    const matchQ = !q || s.name.toLowerCase().includes(q) || s.id.toLowerCase().includes(q);
    const matchDept = deptFilter === "All" || s.department === deptFilter;
    const matchYear = yearFilter === "All" || s.academicYear === yearFilter;
    const matchSec = sectionFilter === "All" || s.section === sectionFilter;
    return matchQ && matchDept && matchYear && matchSec;
  });

  const filteredIds = new Set(filteredStudents.map((s) => s.id));
  const studentMap = new Map(students.map((s) => [s.id, s]));

  const filteredAlerts = alerts.filter((a) => filteredIds.has(a.studentId));
  const filteredInterventions = interventions.filter((i) => filteredIds.has(i.studentId));

  const needsReviewAlerts = filteredAlerts.filter((a) => a.category === "Needs Review");
  const monitorAlerts = filteredAlerts.filter((a) => a.category === "Monitor");
  const noAlertCount = filteredAlerts.filter((a) => a.category === "No Current Alert").length;
  const activeAlerts = filteredAlerts.filter((a) => a.category !== "No Current Alert");

  const pendingInterventions = filteredInterventions.filter(
    (i) => i.status === "Pending" || i.status === "Contacted"
  );
  const completedInterventions = filteredInterventions.filter(
    (i) => i.status === "Resolved" || i.status === "Closed"
  );
  const monitoringCount = filteredInterventions.filter(
    (i) => i.status === "In Progress" || i.status === "Contacted"
  ).length;

  // Compute dynamic cohort trend across observation indices 0..3
  const obsLabels = ["Obs 1 (Baseline)", "Obs 2 (Week 4)", "Obs 3 (Week 7)", "Obs 4 (Current)"];
  const cohortSeries = obsLabels.map((label, idx) => {
    let attSum = 0;
    let attCnt = 0;
    let marksSum = 0;
    let marksCnt = 0;
    let assignSum = 0;
    let assignCnt = 0;

    for (const st of filteredStudents) {
      const obs = st.observations[idx] ?? st.observations[st.observations.length - 1];
      if (!obs) continue;
      if (obs.attendance !== null) {
        attSum += obs.attendance;
        attCnt++;
      }
      if (obs.marks !== null) {
        marksSum += obs.marks;
        marksCnt++;
      }
      if (obs.assignments !== null) {
        assignSum += obs.assignments;
        assignCnt++;
      }
    }

    return {
      label: label.replace(/ \(.+\)/, ""),
      attendance: attCnt ? Math.round(attSum / attCnt) : null,
      marks: marksCnt ? Math.round(marksSum / marksCnt) : null,
      assignments: assignCnt ? Math.round(assignSum / assignCnt) : null,
    };
  });

  const deptRows = settings.departments.map((dept) => {
    const group = filteredStudents.filter((s) => s.department === dept);
    const attVals = group.map((s) => s.currentAttendance).filter((v): v is number => v !== null);
    const avgAtt = attVals.length ? Math.round(attVals.reduce((a, b) => a + b, 0) / attVals.length) : 0;
    const flagged = group.filter((s) =>
      activeAlerts.some((a) => a.studentId === s.id)
    ).length;
    return {
      label: dept,
      value: avgAtt,
      subtext: `${avgAtt}% avg att · ${flagged}/${group.length} alerts`,
      tone: (avgAtt < 78 ? "amber" : "blue") as "amber" | "blue",
    };
  });

  const sections = ["All", ...Array.from(new Set(students.map((s) => s.section))).sort()];

  return (
    <div className="space-y-6">
      {/* Header & Quick Actions */}
      <div className="bg-white border border-slate-200 rounded-lg p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="max-w-2xl">
          <p className="text-xs font-medium text-blue-700">
            Track 02 · Early Warning System · Active Demo Role: {demoRole}
          </p>
          <h1 className="font-display text-2xl font-bold text-slate-900 tracking-tight mt-1">
            Institution Academic Early-Warning Overview
          </h1>
          <p className="text-sm text-slate-600 mt-1 leading-relaxed">
            Spot students who may need help before crisis by unifying attendance, internal marks, assignment completion, and engagement indicators.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={() => onInspectStudent("S-104")}
            className="px-3.5 py-2 text-xs font-medium text-white bg-blue-700 hover:bg-blue-800 rounded-md whitespace-nowrap"
          >
            Inspect Rahul (S-104)
          </button>
          <button
            type="button"
            onClick={() => onNavigate("warnings")}
            className="px-3.5 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-md whitespace-nowrap"
          >
            Early Warning Detection
          </button>
          <button
            type="button"
            onClick={() => onNavigate("solution")}
            className="px-3.5 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-md whitespace-nowrap"
          >
            10-Min Demo Guide
          </button>
        </div>
      </div>

      {/* Filters Bar */}
      <div className="bg-white border border-slate-200 rounded-lg p-4 flex flex-wrap items-center gap-3">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Filter dashboard by student ID or name..."
            className="w-full pl-9 pr-3 py-1.5 text-sm border border-slate-200 rounded-md"
          />
        </div>
        <select
          value={deptFilter}
          onChange={(e) => setDeptFilter(e.target.value)}
          className="px-3 py-1.5 text-xs border border-slate-200 rounded-md bg-white"
          aria-label="Filter by department"
        >
          <option value="All">All Departments</option>
          {settings.departments.map((d) => (
            <option key={d} value={d}>{d}</option>
          ))}
        </select>
        <select
          value={yearFilter}
          onChange={(e) => setYearFilter(e.target.value)}
          className="px-3 py-1.5 text-xs border border-slate-200 rounded-md bg-white"
          aria-label="Filter by academic year"
        >
          <option value="All">All Years</option>
          {settings.academicYears.map((y) => (
            <option key={y} value={y}>{y}</option>
          ))}
        </select>
        <select
          value={sectionFilter}
          onChange={(e) => setSectionFilter(e.target.value)}
          className="px-3 py-1.5 text-xs border border-slate-200 rounded-md bg-white"
          aria-label="Filter by section"
        >
          {sections.map((sec) => (
            <option key={sec} value={sec}>
              {sec === "All" ? "All Sections" : `Section ${sec}`}
            </option>
          ))}
        </select>
      </div>

      {/* 6 Required KPI Cards */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
        <div className="bg-white border border-slate-200 rounded-lg p-4">
          <p className="text-xs font-medium text-slate-500">Total Monitored</p>
          <p className="font-display text-2xl font-bold text-slate-900 tabular-nums mt-1">
            {filteredStudents.length}
          </p>
          <p className="text-[11px] text-slate-500 mt-1">Students in scope</p>
        </div>

        <div className="bg-white border border-slate-200 rounded-lg p-4">
          <p className="text-xs font-medium text-slate-500">Needs Review</p>
          <p className="font-display text-2xl font-bold text-red-700 tabular-nums mt-1">
            {needsReviewAlerts.length}
          </p>
          <p className="text-[11px] text-slate-500 mt-1">Priority alerts</p>
        </div>

        <div className="bg-white border border-slate-200 rounded-lg p-4">
          <p className="text-xs font-medium text-slate-500">Active Alerts</p>
          <p className="font-display text-2xl font-bold text-amber-700 tabular-nums mt-1">
            {activeAlerts.length}
          </p>
          <p className="text-[11px] text-slate-500 mt-1">
            {monitorAlerts.length} watch · {needsReviewAlerts.length} review
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-lg p-4">
          <p className="text-xs font-medium text-slate-500">Pending Interventions</p>
          <p className="font-display text-2xl font-bold text-blue-700 tabular-nums mt-1">
            {pendingInterventions.length}
          </p>
          <p className="text-[11px] text-slate-500 mt-1">Awaiting / contacted</p>
        </div>

        <div className="bg-white border border-slate-200 rounded-lg p-4">
          <p className="text-xs font-medium text-slate-500">Under Monitoring</p>
          <p className="font-display text-2xl font-bold text-indigo-700 tabular-nums mt-1">
            {monitoringCount}
          </p>
          <p className="text-[11px] text-slate-500 mt-1">Active follow-up</p>
        </div>

        <div className="bg-white border border-slate-200 rounded-lg p-4">
          <p className="text-xs font-medium text-slate-500">Completed</p>
          <p className="font-display text-2xl font-bold text-emerald-700 tabular-nums mt-1">
            {completedInterventions.length}
          </p>
          <p className="text-[11px] text-slate-500 mt-1">Resolved / closed</p>
        </div>
      </div>

      {/* Visualizations Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 bg-white border border-slate-200 rounded-lg p-5">
          <div className="flex items-center justify-between mb-1">
            <h2 className="font-display text-base font-semibold text-slate-900">
              Attendance, Marks &amp; Assignment Trends
            </h2>
            <span className="text-xs text-slate-500 font-mono">
              n = {filteredStudents.length}
            </span>
          </div>
          <p className="text-xs text-slate-500 mb-4">
            Calculated directly from longitudinal student observations in SQLite.
          </p>
          <TrendLineChart data={cohortSeries} height={240} />
        </div>

        <div className="lg:col-span-5 bg-white border border-slate-200 rounded-lg p-5 space-y-6">
          <div>
            <h2 className="font-display text-base font-semibold text-slate-900 mb-3">
              Alert Distribution
            </h2>
            <HorizontalMetricBars
              rows={[
                {
                  label: "Needs Review",
                  value: needsReviewAlerts.length,
                  max: Math.max(1, filteredStudents.length),
                  subtext: `${needsReviewAlerts.length} students`,
                  tone: "red",
                },
                {
                  label: "Monitor",
                  value: monitorAlerts.length,
                  max: Math.max(1, filteredStudents.length),
                  subtext: `${monitorAlerts.length} students`,
                  tone: "amber",
                },
                {
                  label: "No Current Alert",
                  value: noAlertCount,
                  max: Math.max(1, filteredStudents.length),
                  subtext: `${noAlertCount} students`,
                  tone: "emerald",
                },
              ]}
            />
          </div>

          <div className="pt-4 border-t border-slate-200">
            <h2 className="font-display text-base font-semibold text-slate-900 mb-3">
              Department-Wise Attendance &amp; Alerts
            </h2>
            <HorizontalMetricBars rows={deptRows} />
          </div>
        </div>
      </div>

      {/* Recent Alerts & Recent Intervention Activities */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 bg-white border border-slate-200 rounded-lg overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
            <h2 className="font-display text-base font-semibold text-slate-900">
              Recent Early-Warning Alerts
            </h2>
            <button
              type="button"
              onClick={() => onNavigate("warnings")}
              className="inline-flex items-center gap-1 text-xs font-medium text-blue-700 hover:text-blue-900"
            >
              Open Detection Console
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-xs font-medium text-slate-500">
                  <th className="py-2.5 px-4">Student</th>
                  <th className="py-2.5 px-3 text-right">Att</th>
                  <th className="py-2.5 px-3 text-right">Marks</th>
                  <th className="py-2.5 px-3 text-right">Assign</th>
                  <th className="py-2.5 px-3">Category</th>
                  <th className="py-2.5 px-4 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 text-sm">
                {activeAlerts.slice(0, 6).map((alert) => {
                  const st = studentMap.get(alert.studentId);
                  if (!st) return null;
                  return (
                    <tr key={alert.id} className="hover:bg-slate-50">
                      <td className="py-2.5 px-4">
                        <div className="font-medium text-slate-900">{st.name}</div>
                        <div className="text-xs text-slate-500">
                          <span className="font-mono">{st.id}</span> · {st.department}
                        </div>
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono tabular-nums text-xs">
                        {st.previousAttendance ?? "N/A"}% →{" "}
                        <span className="font-semibold text-red-700">{st.currentAttendance ?? "N/A"}%</span>
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono tabular-nums text-xs">
                        {st.previousMarks ?? "N/A"} →{" "}
                        <span className="font-semibold text-slate-900">{st.currentMarks ?? "N/A"}</span>
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono tabular-nums text-xs">
                        {st.previousAssignments ?? "N/A"}% →{" "}
                        <span className="font-semibold text-slate-900">{st.currentAssignments ?? "N/A"}%</span>
                      </td>
                      <td className="py-2.5 px-3">
                        <AlertCategoryIndicator category={alert.category} />
                        <div className="mt-0.5">
                          <ReviewStatusText status={alert.reviewStatus} />
                        </div>
                      </td>
                      <td className="py-2.5 px-4 text-right">
                        <button
                          type="button"
                          onClick={() => onInspectStudent(st.id)}
                          className="text-xs font-medium text-blue-700 hover:text-blue-900 whitespace-nowrap"
                        >
                          Inspect
                        </button>
                      </td>
                    </tr>
                  );
                })}
                {activeAlerts.length === 0 && (
                  <tr>
                    <td colSpan={6} className="py-8 text-center text-sm text-slate-500">
                      No active alerts for the selected filters.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>

        <div className="lg:col-span-5 bg-white border border-slate-200 rounded-lg overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
            <h2 className="font-display text-base font-semibold text-slate-900">
              Recent Intervention Activities
            </h2>
            <button
              type="button"
              onClick={() => onNavigate("interventions")}
              className="text-xs font-medium text-blue-700 hover:text-blue-900"
            >
              Manage All
            </button>
          </div>
          <div className="divide-y divide-slate-200">
            {filteredInterventions.slice(0, 5).map((item) => {
              const st = studentMap.get(item.studentId);
              const latestFu = item.followUps[item.followUps.length - 1];
              return (
                <div key={item.id} className="p-4 space-y-1.5">
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="font-semibold text-slate-900">
                      {st?.name ?? item.studentId} ({item.studentId})
                    </span>
                    <InterventionStatusText status={item.status} />
                  </div>
                  <p className="text-xs text-slate-600">
                    {item.supportAction} · Mentor: {item.assignedMentor}
                  </p>
                  {latestFu && (
                    <p className="text-xs text-slate-500">
                      Latest ({latestFu.date}): {latestFu.note}
                    </p>
                  )}
                </div>
              );
            })}
            {filteredInterventions.length === 0 && (
              <div className="p-8 text-center text-sm text-slate-500">
                No intervention cases logged for these filters yet.
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
