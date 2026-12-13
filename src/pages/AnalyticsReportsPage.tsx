import { useState } from "react";
import { Download } from "lucide-react";
import { HorizontalMetricBars, TrendLineChart } from "../components/Charts";
import type {
  AppSettings,
  EarlyWarningAlert,
  InterventionCase,
  StudentRecord,
} from "../types/edupulse";
import { downloadTextFile } from "../utils/csvHelper";
import { calculateObservationTrend } from "../utils/warningEngine";

export function AnalyticsReportsPage({
  students,
  alerts,
  interventions,
  settings,
}: {
  students: StudentRecord[];
  alerts: EarlyWarningAlert[];
  interventions: InterventionCase[];
  settings: AppSettings;
}) {
  const [deptFilter, setDeptFilter] = useState("All");
  const [yearFilter, setYearFilter] = useState("All");

  const filteredStudents = students.filter((s) => {
    const matchDept = deptFilter === "All" || s.department === deptFilter;
    const matchYear = yearFilter === "All" || s.academicYear === yearFilter;
    return matchDept && matchYear;
  });

  const filteredIds = new Set(filteredStudents.map((s) => s.id));
  const filteredAlerts = alerts.filter((a) => filteredIds.has(a.studentId));
  const filteredInterventions = interventions.filter((i) => filteredIds.has(i.studentId));

  // Department-wise alerts (anonymized aggregate stats)
  const deptRows = settings.departments.map((dept) => {
    const group = filteredStudents.filter((s) => s.department === dept);
    const needsReview = group.filter((s) =>
      filteredAlerts.some((a) => a.studentId === s.id && a.category === "Needs Review")
    ).length;
    const monitor = group.filter((s) =>
      filteredAlerts.some((a) => a.studentId === s.id && a.category === "Monitor")
    ).length;
    return {
      dept,
      total: group.length,
      needsReview,
      monitor,
    };
  });

  // Year-wise trends
  const yearRows = settings.academicYears.map((yr) => {
    const group = filteredStudents.filter((s) => s.academicYear === yr);
    const attVals = group.map((s) => s.currentAttendance).filter((v): v is number => v !== null);
    const marksVals = group.map((s) => s.currentMarks).filter((v): v is number => v !== null);
    const avgAtt = attVals.length ? Math.round(attVals.reduce((a, b) => a + b, 0) / attVals.length) : 0;
    const avgMarks = marksVals.length ? Math.round(marksVals.reduce((a, b) => a + b, 0) / marksVals.length) : 0;
    return { yr, count: group.length, avgAtt, avgMarks };
  });

  // Attendance distribution buckets
  const attDist = [
    {
      label: "90% – 100% (High Attendance)",
      count: filteredStudents.filter((s) => s.currentAttendance !== null && s.currentAttendance >= 90).length,
      tone: "emerald" as const,
    },
    {
      label: "75% – 89% (Nominal)",
      count: filteredStudents.filter((s) => s.currentAttendance !== null && s.currentAttendance >= 75 && s.currentAttendance < 90).length,
      tone: "blue" as const,
    },
    {
      label: "65% – 74% (Below Threshold)",
      count: filteredStudents.filter((s) => s.currentAttendance !== null && s.currentAttendance >= 65 && s.currentAttendance < 75).length,
      tone: "amber" as const,
    },
    {
      label: "< 65% or Missing",
      count: filteredStudents.filter((s) => s.currentAttendance === null || s.currentAttendance < 65).length,
      tone: "red" as const,
    },
  ];

  // Intervention & follow-up completion statistics
  const totalFollowUps = filteredInterventions.reduce((sum, i) => sum + i.followUps.length, 0);
  const resolvedCount = filteredInterventions.filter(
    (i) => i.status === "Resolved" || i.status === "Closed"
  ).length;
  const improvingCount = filteredStudents.filter(
    (s) => calculateObservationTrend(s).status === "Improving"
  ).length;

  const obsLabels = ["Obs 1", "Obs 2", "Obs 3", "Obs 4"];
  const trendSeries = obsLabels.map((label, idx) => {
    let attSum = 0;
    let attCnt = 0;
    let marksSum = 0;
    let marksCnt = 0;
    let assignSum = 0;
    let assignCnt = 0;
    for (const s of filteredStudents) {
      const o = s.observations[idx] ?? s.observations[s.observations.length - 1];
      if (!o) continue;
      if (o.attendance !== null) {
        attSum += o.attendance;
        attCnt++;
      }
      if (o.marks !== null) {
        marksSum += o.marks;
        marksCnt++;
      }
      if (o.assignments !== null) {
        assignSum += o.assignments;
        assignCnt++;
      }
    }
    return {
      label,
      attendance: attCnt ? Math.round(attSum / attCnt) : null,
      marks: marksCnt ? Math.round(marksSum / marksCnt) : null,
      assignments: assignCnt ? Math.round(assignSum / assignCnt) : null,
    };
  });

  const exportAggregateCsv = () => {
    const header = "Department,TotalStudents,NeedsReviewAlerts,MonitorAlerts";
    const rows = deptRows.map((d) => `"${d.dept}",${d.total},${d.needsReview},${d.monitor}`);
    downloadTextFile("edupulse_institutional_analytics.csv", [header, ...rows].join("\n"));
  };

  const exportInterventionStatsCsv = () => {
    const header = "CaseID,Department,AcademicYear,Status,FollowUpCount,DateCreated,FollowUpDate";
    const stMap = new Map(students.map((s) => [s.id, s]));
    const rows = filteredInterventions.map((i) => {
      const st = stMap.get(i.studentId);
      return `${i.id},"${st?.department ?? ""}","${st?.academicYear ?? ""}",${i.status},${i.followUps.length},${i.dateCreated},${i.followUpDate}`;
    });
    downloadTextFile("edupulse_intervention_statistics.csv", [header, ...rows].join("\n"));
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-xl font-bold text-slate-900">Analytics &amp; Reports</h1>
          <p className="text-sm text-slate-600 mt-0.5">
            Aggregate department-wise alerts, year-wise trends, attendance distributions, and anonymized CSV exports.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={exportAggregateCsv}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-md whitespace-nowrap"
          >
            <Download className="w-3.5 h-3.5" />
            Export Department Analytics CSV
          </button>
          <button
            type="button"
            onClick={exportInterventionStatsCsv}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-white bg-blue-700 hover:bg-blue-800 rounded-md whitespace-nowrap"
          >
            <Download className="w-3.5 h-3.5" />
            Export Intervention Stats CSV
          </button>
        </div>
      </div>

      {/* Interactive Filters */}
      <div className="bg-white border border-slate-200 rounded-lg p-4 flex flex-wrap items-center gap-3">
        <span className="text-xs font-semibold text-slate-700">Aggregate Scope Filters:</span>
        <select
          value={deptFilter}
          onChange={(e) => setDeptFilter(e.target.value)}
          className="px-3 py-1.5 text-xs border border-slate-200 rounded-md bg-white"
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
        >
          <option value="All">All Academic Years</option>
          {settings.academicYears.map((y) => (
            <option key={y} value={y}>{y}</option>
          ))}
        </select>
        <span className="text-xs text-slate-500 ml-auto">
          Showing anonymized aggregates for <strong className="font-mono text-slate-800">{filteredStudents.length}</strong> students
        </span>
      </div>

      {/* Top Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white border border-slate-200 rounded-lg p-5">
          <h2 className="font-display text-base font-semibold text-slate-900 mb-1">
            Department-Wise Alerts
          </h2>
          <p className="text-xs text-slate-500 mb-4">
            Active Needs Review and Monitor signals per academic department.
          </p>
          <HorizontalMetricBars
            rows={deptRows.map((d) => ({
              label: d.dept,
              value: d.needsReview + d.monitor,
              max: Math.max(1, d.total),
              subtext: `${d.needsReview} review · ${d.monitor} monitor (${d.total} total)`,
              tone: d.needsReview >= 2 ? "red" : "amber",
            }))}
          />
        </div>

        <div className="bg-white border border-slate-200 rounded-lg p-5">
          <h2 className="font-display text-base font-semibold text-slate-900 mb-1">
            Attendance Distribution
          </h2>
          <p className="text-xs text-slate-500 mb-4">
            Current attendance bands across the filtered cohort.
          </p>
          <HorizontalMetricBars
            rows={attDist.map((b) => ({
              label: b.label,
              value: b.count,
              max: Math.max(1, filteredStudents.length),
              subtext: `${b.count} students`,
              tone: b.tone,
            }))}
          />
        </div>
      </div>

      {/* Bottom Charts: Longitudinal Trend & Year-Wise + Intervention Summary */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-6 bg-white border border-slate-200 rounded-lg p-5">
          <h2 className="font-display text-base font-semibold text-slate-900 mb-1">
            Academic Performance &amp; Assignment Completion Trends
          </h2>
          <p className="text-xs text-slate-500 mb-4">
            Aggregate trend across observation checkpoints.
          </p>
          <TrendLineChart data={trendSeries} height={220} />
        </div>

        <div className="lg:col-span-6 bg-white border border-slate-200 rounded-lg p-5 space-y-5">
          <div>
            <h2 className="font-display text-base font-semibold text-slate-900 mb-3">
              Year-Wise Attendance &amp; Marks Averages
            </h2>
            <HorizontalMetricBars
              rows={yearRows.map((y) => ({
                label: `${y.yr} (${y.count} students)`,
                value: y.avgAtt,
                subtext: `${y.avgAtt}% avg att · ${y.avgMarks} avg marks`,
                tone: "indigo",
              }))}
            />
          </div>

          <div className="pt-4 border-t border-slate-200 grid grid-cols-3 gap-4 text-center">
            <div className="bg-slate-50 border border-slate-200 rounded-md p-3">
              <p className="text-[11px] text-slate-500">Interventions</p>
              <p className="font-display text-xl font-bold text-slate-900 tabular-nums mt-0.5">
                {filteredInterventions.length}
              </p>
            </div>
            <div className="bg-slate-50 border border-slate-200 rounded-md p-3">
              <p className="text-[11px] text-slate-500">Follow-ups Logged</p>
              <p className="font-display text-xl font-bold text-blue-700 tabular-nums mt-0.5">
                {totalFollowUps}
              </p>
            </div>
            <div className="bg-slate-50 border border-slate-200 rounded-md p-3">
              <p className="text-[11px] text-slate-500">Resolved / Improving</p>
              <p className="font-display text-xl font-bold text-emerald-700 tabular-nums mt-0.5">
                {resolvedCount} / {improvingCount}
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
