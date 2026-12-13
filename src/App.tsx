/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useEffect, useState } from "react";
import { WorkspaceShell } from "./components/WorkspaceShell";
import { AnalyticsReportsPage } from "./pages/AnalyticsReportsPage";
import { DashboardPage } from "./pages/DashboardPage";
import { EarlyWarningPage } from "./pages/EarlyWarningPage";
import { InterventionManagementPage } from "./pages/InterventionManagementPage";
import { ProgressMonitoringPage } from "./pages/ProgressMonitoringPage";
import { SettingsPage } from "./pages/SettingsPage";
import { SolutionOverviewPage } from "./pages/SolutionOverviewPage";
import { StudentInsightsPage } from "./pages/StudentInsightsPage";
import { StudentManagementPage } from "./pages/StudentManagementPage";
import { SupportRecommendationsPage } from "./pages/SupportRecommendationsPage";
import type {
  AlertReviewStatus,
  AppSettings,
  DemoRole,
  InterventionCase,
  MentorRecord,
  ObservationPoint,
  PageId,
  StudentRecord,
  WorkspaceState,
} from "./types/edupulse";

export default function App() {
  const [workspace, setWorkspace] = useState<WorkspaceState | null>(null);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [activePage, setActivePage] = useState<PageId>("dashboard");
  const [demoRole, setDemoRole] = useState<DemoRole>("Administrator");
  const [selectedStudentId, setSelectedStudentId] = useState<string>("S-104");
  const [toast, setToast] = useState<string | null>(null);

  const loadWorkspace = async () => {
    try {
      setLoading(true);
      const res = await fetch("/api/workspace");
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to load SQLite workspace.");
      setWorkspace(data as WorkspaceState);
      setErrorMsg(null);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Connection error.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadWorkspace();
  }, []);

  const mutateWorkspace = async (url: string, options: RequestInit, successToast?: string) => {
    try {
      const res = await fetch(url, {
        headers: { "Content-Type": "application/json" },
        ...options,
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Operation failed.");
      setWorkspace(data as WorkspaceState);
      if (successToast) setToast(successToast);
    } catch (err) {
      setToast(err instanceof Error ? err.message : "Database operation failed.");
    }
  };

  if (loading && !workspace) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center p-6">
        <div className="bg-white border border-slate-200 rounded-lg p-6 text-sm text-slate-600">
          Loading EduPulse SQLite workspace...
        </div>
      </div>
    );
  }

  if (errorMsg || !workspace) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center p-6">
        <div className="bg-white border border-red-200 rounded-lg p-6 max-w-md space-y-3">
          <p className="font-semibold text-red-700 text-sm">Unable to initialize EduPulse workspace</p>
          <p className="text-xs text-slate-600">{errorMsg}</p>
          <button
            type="button"
            onClick={loadWorkspace}
            className="px-4 py-2 text-xs font-medium text-white bg-blue-700 rounded-md"
          >
            Retry
          </button>
        </div>
      </div>
    );
  }

  const openInsightsFor = (studentId: string) => {
    setSelectedStudentId(studentId);
    setActivePage("insights");
    setToast(null);
  };

  const openRecommendationsFor = (studentId: string) => {
    setSelectedStudentId(studentId);
    setActivePage("recommendations");
    setToast(null);
  };

  const openInterventionCount = workspace.interventions.filter(
    (i) => i.status !== "Resolved" && i.status !== "Closed"
  ).length;

  return (
    <WorkspaceShell
      activePage={activePage}
      onNavigate={(page) => {
        setActivePage(page);
        setToast(null);
      }}
      demoRole={demoRole}
      onChangeRole={setDemoRole}
      alerts={workspace.alerts}
      students={workspace.students}
      openInterventionCount={openInterventionCount}
      onRunScan={() =>
        mutateWorkspace(
          "/api/alerts/scan",
          { method: "POST" },
          "Early-warning detection scan completed and alerts updated in SQLite."
        )
      }
      onInspectStudent={openInsightsFor}
    >
      {toast && (
        <div className="bg-blue-50 border border-blue-200 rounded-lg px-4 py-2.5 text-xs text-blue-900 flex items-center justify-between gap-4">
          <span>{toast}</span>
          <button
            type="button"
            onClick={() => setToast(null)}
            className="text-blue-700 hover:text-blue-900 font-medium whitespace-nowrap"
          >
            Dismiss
          </button>
        </div>
      )}

      {activePage === "dashboard" && (
        <DashboardPage
          students={workspace.students}
          alerts={workspace.alerts}
          interventions={workspace.interventions}
          settings={workspace.settings}
          demoRole={demoRole}
          onNavigate={setActivePage}
          onInspectStudent={openInsightsFor}
        />
      )}

      {activePage === "students" && (
        <StudentManagementPage
          students={workspace.students}
          mentors={workspace.mentors}
          settings={workspace.settings}
          demoRole={demoRole}
          onSaveStudent={(student: StudentRecord) =>
            mutateWorkspace(
              "/api/students",
              { method: "POST", body: JSON.stringify(student) },
              `Saved student ${student.name} (${student.id}) to SQLite.`
            )
          }
          onImportStudents={(records: StudentRecord[]) =>
            mutateWorkspace(
              "/api/students/import",
              { method: "POST", body: JSON.stringify({ records }) },
              `Imported ${records.length} validated CSV records to SQLite.`
            )
          }
          onDeleteStudent={(id: string) =>
            mutateWorkspace(
              `/api/students/${encodeURIComponent(id)}`,
              { method: "DELETE" },
              `Deleted student ${id} from SQLite.`
            )
          }
          onInspectStudent={openInsightsFor}
        />
      )}

      {activePage === "warnings" && (
        <EarlyWarningPage
          students={workspace.students}
          alerts={workspace.alerts}
          thresholds={workspace.settings.thresholds}
          onRunScan={() =>
            mutateWorkspace(
              "/api/alerts/scan",
              { method: "POST" },
              "Early-warning rules re-evaluated and persisted in SQLite."
            )
          }
          onUpdateAlertStatus={(alertId: string, reviewStatus: AlertReviewStatus) =>
            mutateWorkspace(
              `/api/alerts/${encodeURIComponent(alertId)}`,
              { method: "PATCH", body: JSON.stringify({ reviewStatus }) },
              `Alert ${alertId} marked as ${reviewStatus}.`
            )
          }
          onInspectStudent={openInsightsFor}
          onOpenRecommendations={openRecommendationsFor}
        />
      )}

      {activePage === "insights" && (
        <StudentInsightsPage
          students={workspace.students}
          alerts={workspace.alerts}
          interventions={workspace.interventions}
          thresholds={workspace.settings.thresholds}
          selectedStudentId={selectedStudentId}
          onSelectStudent={setSelectedStudentId}
          onOpenRecommendations={openRecommendationsFor}
        />
      )}

      {activePage === "recommendations" && (
        <SupportRecommendationsPage
          students={workspace.students}
          mentors={workspace.mentors}
          alerts={workspace.alerts}
          selectedStudentId={selectedStudentId}
          onSelectStudent={setSelectedStudentId}
          onSaveSupportPlan={(params) =>
            mutateWorkspace(
              "/api/interventions",
              { method: "POST", body: JSON.stringify(params) },
              `Support plan saved and intervention created for ${params.studentId}.`
            )
          }
        />
      )}

      {activePage === "interventions" && (
        <InterventionManagementPage
          students={workspace.students}
          mentors={workspace.mentors}
          alerts={workspace.alerts}
          interventions={workspace.interventions}
          onCreateIntervention={(params) =>
            mutateWorkspace(
              "/api/interventions",
              { method: "POST", body: JSON.stringify(params) },
              `Created intervention for ${params.studentId} in SQLite.`
            )
          }
          onUpdateIntervention={(caseId: string, updates: Partial<InterventionCase>) =>
            mutateWorkspace(
              `/api/interventions/${encodeURIComponent(caseId)}`,
              { method: "PATCH", body: JSON.stringify(updates) },
              `Updated intervention ${caseId}.`
            )
          }
          onAddFollowUp={(caseId: string, studentId: string, author: string, note: string) =>
            mutateWorkspace(
              `/api/interventions/${encodeURIComponent(caseId)}/followups`,
              { method: "POST", body: JSON.stringify({ studentId, author, note }) },
              `Follow-up note saved for ${caseId}.`
            )
          }
        />
      )}

      {activePage === "monitoring" && (
        <ProgressMonitoringPage
          students={workspace.students}
          interventions={workspace.interventions}
          thresholds={workspace.settings.thresholds}
          selectedStudentId={selectedStudentId}
          onSelectStudent={setSelectedStudentId}
          onLogObservation={(studentId: string, observation: ObservationPoint) =>
            mutateWorkspace(
              "/api/observations",
              { method: "POST", body: JSON.stringify({ studentId, observation }) },
              `Observation recorded for ${studentId} in SQLite.`
            )
          }
        />
      )}

      {activePage === "analytics" && (
        <AnalyticsReportsPage
          students={workspace.students}
          alerts={workspace.alerts}
          interventions={workspace.interventions}
          settings={workspace.settings}
        />
      )}

      {activePage === "settings" && (
        <SettingsPage
          settings={workspace.settings}
          mentors={workspace.mentors}
          demoRole={demoRole}
          onSaveSettings={(next: AppSettings) =>
            mutateWorkspace(
              "/api/settings",
              { method: "PUT", body: JSON.stringify(next) },
              "Settings updated and alerts re-evaluated in SQLite."
            )
          }
          onAddMentor={(mentor: MentorRecord) =>
            mutateWorkspace(
              "/api/mentors",
              { method: "POST", body: JSON.stringify(mentor) },
              `Added mentor ${mentor.name} to SQLite.`
            )
          }
          onResetDemo={() =>
            mutateWorkspace(
              "/api/demo/reset",
              { method: "POST" },
              "Demo reset complete: initial 36-student dataset restored."
            )
          }
        />
      )}

      {activePage === "solution" && (
        <SolutionOverviewPage
          students={workspace.students}
          alerts={workspace.alerts}
          interventions={workspace.interventions}
          onNavigate={setActivePage}
          onInspectRahul={() => openInsightsFor("S-104")}
        />
      )}
    </WorkspaceShell>
  );
}
