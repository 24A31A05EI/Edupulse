import { useState } from "react";
import type { FormEvent } from "react";
import { Plus, RotateCcw, Save } from "lucide-react";
import type { AppSettings, DemoRole, MentorRecord } from "../types/edupulse";

export function SettingsPage({
  settings,
  mentors,
  demoRole,
  onSaveSettings,
  onAddMentor,
  onResetDemo,
}: {
  settings: AppSettings;
  mentors: MentorRecord[];
  demoRole: DemoRole;
  onSaveSettings: (next: AppSettings) => void;
  onAddMentor: (mentor: MentorRecord) => void;
  onResetDemo: () => void;
}) {
  const [draft, setDraft] = useState<AppSettings>(settings);
  const [newDept, setNewDept] = useState("");
  const [mentorName, setMentorName] = useState("");
  const [mentorDept, setMentorDept] = useState(settings.departments[0] ?? "Computer Science");
  const [mentorSpec, setMentorSpec] = useState("");
  const [banner, setBanner] = useState<string | null>(null);

  const isAdmin = demoRole === "Administrator";

  const handleSaveThresholds = (e: FormEvent) => {
    e.preventDefault();
    onSaveSettings(draft);
    setBanner("Detection thresholds and institutional settings saved to SQLite and alerts re-evaluated.");
  };

  const handleAddDepartment = () => {
    const trimmed = newDept.trim();
    if (!trimmed || draft.departments.includes(trimmed)) return;
    const updated = { ...draft, departments: [...draft.departments, trimmed] };
    setDraft(updated);
    onSaveSettings(updated);
    setNewDept("");
    setBanner(`Added department "${trimmed}" to SQLite settings.`);
  };

  const handleCreateMentor = (e: FormEvent) => {
    e.preventDefault();
    if (!mentorName.trim()) return;
    const id = `M-${String(mentors.length + 1).padStart(2, "0")}`;
    onAddMentor({
      id,
      name: mentorName.trim(),
      department: mentorDept,
      email: `${mentorName.trim().toLowerCase().replace(/\s+/g, ".")}@college.edu`,
      specialization: mentorSpec.trim() || "Academic Mentoring",
    });
    setMentorName("");
    setMentorSpec("");
    setBanner(`Added faculty mentor ${mentorName.trim()} (${id}) to SQLite.`);
  };

  const handleReset = () => {
    onResetDemo();
    setBanner("Complete demonstration mode reset in SQLite: all 36 sample students, Rahul (S-104), mentors, alerts, and interventions restored.");
  };

  return (
    <div className="space-y-6 max-w-4xl">
      <div>
        <h1 className="font-display text-xl font-bold text-slate-900">Settings &amp; Administration</h1>
        <p className="text-sm text-slate-600 mt-0.5">
          Configure early-warning thresholds, departments, academic years, mentor directory, and demonstration reset.
        </p>
      </div>

      {!isAdmin && (
        <div className="bg-amber-50 border border-amber-200 rounded-lg px-4 py-3 text-xs text-amber-900">
          Active Demo Role is <strong>{demoRole}</strong>. Switch to <strong>Administrator</strong> in the sidebar to edit institutional thresholds or mentor records.
        </div>
      )}

      {banner && (
        <div className="bg-emerald-50 border border-emerald-200 rounded-lg px-4 py-3 text-xs text-emerald-800">
          {banner}
        </div>
      )}

      {/* Detection Thresholds */}
      <form onSubmit={handleSaveThresholds} className="bg-white border border-slate-200 rounded-lg p-6 space-y-5">
        <div>
          <h2 className="font-display text-base font-semibold text-slate-900">
            Configurable Detection Thresholds (Demonstration Defaults)
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            These thresholds are demonstration defaults, not universal academic standards.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Min Attendance %</label>
            <input
              type="number"
              disabled={!isAdmin}
              value={draft.thresholds.minAttendancePct}
              onChange={(e) =>
                setDraft({
                  ...draft,
                  thresholds: { ...draft.thresholds, minAttendancePct: Number(e.target.value) },
                })
              }
              className="w-full px-3 py-1.5 text-sm border border-slate-200 rounded-md font-mono disabled:bg-slate-50"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Attendance Drop ≥ (pts)</label>
            <input
              type="number"
              disabled={!isAdmin}
              value={draft.thresholds.maxAttendanceDropPct}
              onChange={(e) =>
                setDraft({
                  ...draft,
                  thresholds: { ...draft.thresholds, maxAttendanceDropPct: Number(e.target.value) },
                })
              }
              className="w-full px-3 py-1.5 text-sm border border-slate-200 rounded-md font-mono disabled:bg-slate-50"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Min Assignment %</label>
            <input
              type="number"
              disabled={!isAdmin}
              value={draft.thresholds.minAssignmentPct}
              onChange={(e) =>
                setDraft({
                  ...draft,
                  thresholds: { ...draft.thresholds, minAssignmentPct: Number(e.target.value) },
                })
              }
              className="w-full px-3 py-1.5 text-sm border border-slate-200 rounded-md font-mono disabled:bg-slate-50"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Assignment Drop ≥ (pts)</label>
            <input
              type="number"
              disabled={!isAdmin}
              value={draft.thresholds.maxAssignmentDropPct}
              onChange={(e) =>
                setDraft({
                  ...draft,
                  thresholds: { ...draft.thresholds, maxAssignmentDropPct: Number(e.target.value) },
                })
              }
              className="w-full px-3 py-1.5 text-sm border border-slate-200 rounded-md font-mono disabled:bg-slate-50"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Min Internal Marks</label>
            <input
              type="number"
              disabled={!isAdmin}
              value={draft.thresholds.minInternalMarks}
              onChange={(e) =>
                setDraft({
                  ...draft,
                  thresholds: { ...draft.thresholds, minInternalMarks: Number(e.target.value) },
                })
              }
              className="w-full px-3 py-1.5 text-sm border border-slate-200 rounded-md font-mono disabled:bg-slate-50"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Marks Drop ≥ (pts)</label>
            <input
              type="number"
              disabled={!isAdmin}
              value={draft.thresholds.maxMarksDropPts}
              onChange={(e) =>
                setDraft({
                  ...draft,
                  thresholds: { ...draft.thresholds, maxMarksDropPts: Number(e.target.value) },
                })
              }
              className="w-full px-3 py-1.5 text-sm border border-slate-200 rounded-md font-mono disabled:bg-slate-50"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Min Engagement (1–10)</label>
            <input
              type="number"
              disabled={!isAdmin}
              value={draft.thresholds.minEngagementScore}
              onChange={(e) =>
                setDraft({
                  ...draft,
                  thresholds: { ...draft.thresholds, minEngagementScore: Number(e.target.value) },
                })
              }
              className="w-full px-3 py-1.5 text-sm border border-slate-200 rounded-md font-mono disabled:bg-slate-50"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Engagement Drop ≥</label>
            <input
              type="number"
              disabled={!isAdmin}
              value={draft.thresholds.maxEngagementDropPts}
              onChange={(e) =>
                setDraft({
                  ...draft,
                  thresholds: { ...draft.thresholds, maxEngagementDropPts: Number(e.target.value) },
                })
              }
              className="w-full px-3 py-1.5 text-sm border border-slate-200 rounded-md font-mono disabled:bg-slate-50"
            />
          </div>
        </div>

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={!isAdmin}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-blue-700 hover:bg-blue-800 disabled:opacity-50 rounded-md"
          >
            <Save className="w-3.5 h-3.5" />
            Save Thresholds to SQLite
          </button>
        </div>
      </form>

      {/* Departments & Academic Years */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="bg-white border border-slate-200 rounded-lg p-5 space-y-3">
          <h2 className="font-display text-sm font-semibold text-slate-900">Department Settings</h2>
          <div className="text-xs text-slate-600 space-y-1">
            {draft.departments.map((d) => (
              <div key={d} className="py-1 border-b border-slate-100 last:border-0">{d}</div>
            ))}
          </div>
          {isAdmin && (
            <div className="flex gap-2 pt-2">
              <input
                type="text"
                value={newDept}
                onChange={(e) => setNewDept(e.target.value)}
                placeholder="Add department..."
                className="flex-1 px-3 py-1.5 text-xs border border-slate-200 rounded-md"
              />
              <button
                type="button"
                onClick={handleAddDepartment}
                className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium text-slate-700 border border-slate-200 rounded-md hover:bg-slate-50"
              >
                <Plus className="w-3.5 h-3.5" />
                Add
              </button>
            </div>
          )}
        </div>

        <div className="bg-white border border-slate-200 rounded-lg p-5 space-y-3">
          <h2 className="font-display text-sm font-semibold text-slate-900">Academic Year Settings</h2>
          <div className="text-xs text-slate-600 space-y-1">
            {draft.academicYears.map((y) => (
              <div key={y} className="py-1 border-b border-slate-100 last:border-0">{y}</div>
            ))}
          </div>
        </div>
      </div>

      {/* Mentor Information */}
      <div className="bg-white border border-slate-200 rounded-lg p-6 space-y-4">
        <h2 className="font-display text-base font-semibold text-slate-900">
          Faculty Mentor Directory ({mentors.length})
        </h2>
        <div className="overflow-x-auto border border-slate-200 rounded-md">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-slate-500">
                <th className="py-2 px-3">ID</th>
                <th className="py-2 px-3">Name</th>
                <th className="py-2 px-3">Department</th>
                <th className="py-2 px-3">Specialization</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {mentors.map((m) => (
                <tr key={m.id}>
                  <td className="py-2 px-3 font-mono">{m.id}</td>
                  <td className="py-2 px-3 font-medium text-slate-900">{m.name}</td>
                  <td className="py-2 px-3 text-slate-600">{m.department}</td>
                  <td className="py-2 px-3 text-slate-600">{m.specialization}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {isAdmin && (
          <form onSubmit={handleCreateMentor} className="grid grid-cols-1 sm:grid-cols-4 gap-2 pt-2">
            <input
              type="text"
              placeholder="Mentor Name"
              value={mentorName}
              onChange={(e) => setMentorName(e.target.value)}
              className="px-3 py-1.5 text-xs border border-slate-200 rounded-md"
            />
            <select
              value={mentorDept}
              onChange={(e) => setMentorDept(e.target.value)}
              className="px-3 py-1.5 text-xs border border-slate-200 rounded-md bg-white"
            >
              {draft.departments.map((d) => (
                <option key={d} value={d}>{d}</option>
              ))}
            </select>
            <input
              type="text"
              placeholder="Specialization"
              value={mentorSpec}
              onChange={(e) => setMentorSpec(e.target.value)}
              className="px-3 py-1.5 text-xs border border-slate-200 rounded-md"
            />
            <button
              type="submit"
              className="px-3 py-1.5 text-xs font-medium text-white bg-blue-700 hover:bg-blue-800 rounded-md"
            >
              Add Mentor
            </button>
          </form>
        )}
      </div>

      {/* Demo Reset & Responsible Use */}
      <div className="bg-white border border-slate-200 rounded-lg p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-base font-semibold text-slate-900">
            Demo Mode &amp; SQLite Data Reset
          </h2>
          <p className="text-xs text-slate-600 mt-1">
            Restores the 36 synthetic students, Rahul&apos;s reference case (S-104), sample alerts, mentors, interventions, and follow-ups in SQLite.
          </p>
        </div>
        <button
          type="button"
          onClick={handleReset}
          className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-slate-700 border border-slate-200 hover:bg-slate-50 rounded-md whitespace-nowrap shrink-0"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          Reset Demo Data
        </button>
      </div>

      <div className="bg-white border border-slate-200 rounded-lg p-6 space-y-2 text-xs text-slate-600 leading-relaxed">
        <h2 className="font-display text-sm font-semibold text-slate-900">
          Privacy, Responsible Use &amp; Application Information
        </h2>
        <p>
          <strong>EduPulse</strong> · Track 02: Early Warning System (From Early Signals to Timely Student Support). All student records in this prototype are fictional synthetic datasets.
        </p>
        <p>
          EduPulse never diagnoses mental health or personal conditions, never labels students as failures, and never automates disciplinary or academic decisions. Human faculty review is mandatory before any outreach.
        </p>
      </div>
    </div>
  );
}
