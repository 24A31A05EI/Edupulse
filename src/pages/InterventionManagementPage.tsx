import { useState } from "react";
import type { FormEvent } from "react";
import { Plus, Search, X } from "lucide-react";
import { InterventionStatusText } from "../components/StatusText";
import type {
  EarlyWarningAlert,
  InterventionCase,
  InterventionStatus,
  MentorRecord,
  StudentRecord,
  SupportActionType,
} from "../types/edupulse";
import { ALL_SUPPORT_ACTIONS } from "../utils/warningEngine";

const STATUSES: InterventionStatus[] = [
  "Pending",
  "Contacted",
  "In Progress",
  "Resolved",
  "Closed",
];

export function InterventionManagementPage({
  students,
  mentors,
  alerts,
  interventions,
  onCreateIntervention,
  onUpdateIntervention,
  onAddFollowUp,
}: {
  students: StudentRecord[];
  mentors: MentorRecord[];
  alerts: EarlyWarningAlert[];
  interventions: InterventionCase[];
  onCreateIntervention: (params: {
    alertId: string;
    studentId: string;
    mentorId: string;
    assignedMentor: string;
    supportAction: string;
    followUpDate: string;
    notes: string;
  }) => void;
  onUpdateIntervention: (
    caseId: string,
    updates: Partial<InterventionCase>
  ) => void;
  onAddFollowUp: (caseId: string, studentId: string, author: string, note: string) => void;
}) {
  const [statusFilter, setStatusFilter] = useState<"All" | InterventionStatus>("All");
  const [search, setSearch] = useState("");
  const [noteDrafts, setNoteDrafts] = useState<Record<string, string>>({});
  const [modalOpen, setModalOpen] = useState(false);

  const [newStudentId, setNewStudentId] = useState(students[0]?.id ?? "S-104");
  const [newMentorId, setNewMentorId] = useState(mentors[0]?.id ?? "M-01");
  const [newActions, setNewActions] = useState<SupportActionType[]>(["Faculty mentor check-in"]);
  const [newDate, setNewDate] = useState("2026-12-22");
  const [newNotes, setNewNotes] = useState("");

  const studentMap = new Map(students.map((s) => [s.id, s]));

  const filtered = interventions.filter((item) => {
    const st = studentMap.get(item.studentId);
    const q = search.trim().toLowerCase();
    const matchQ =
      !q ||
      item.id.toLowerCase().includes(q) ||
      item.studentId.toLowerCase().includes(q) ||
      (st?.name.toLowerCase().includes(q) ?? false) ||
      item.assignedMentor.toLowerCase().includes(q);
    const matchStatus = statusFilter === "All" || item.status === statusFilter;
    return matchQ && matchStatus;
  });

  const handleFollowUpSubmit = (
    e: FormEvent,
    caseId: string,
    studentId: string,
    author: string
  ) => {
    e.preventDefault();
    const note = (noteDrafts[caseId] ?? "").trim();
    if (!note) return;
    onAddFollowUp(caseId, studentId, author, note);
    setNoteDrafts((prev) => ({ ...prev, [caseId]: "" }));
  };

  const handleCreateSubmit = (e: FormEvent) => {
    e.preventDefault();
    const student = studentMap.get(newStudentId);
    const mentor = mentors.find((m) => m.id === newMentorId) ?? mentors[0];
    if (!student || !mentor) return;
    const alert = alerts.find((a) => a.studentId === student.id);

    onCreateIntervention({
      alertId: alert?.id ?? `ALT-${student.id}`,
      studentId: student.id,
      mentorId: mentor.id,
      assignedMentor: mentor.name,
      supportAction:
        newActions.length > 0 ? newActions.join(", ") : "Faculty mentor check-in",
      followUpDate: newDate,
      notes: newNotes.trim() || "Intervention initiated from Intervention Management.",
    });
    setNewNotes("");
    setModalOpen(false);
  };

  const toggleNewAction = (action: SupportActionType) => {
    setNewActions((prev) =>
      prev.includes(action) ? prev.filter((a) => a !== action) : [...prev, action]
    );
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-xl font-bold text-slate-900">Intervention Management</h1>
          <p className="text-sm text-slate-600 mt-0.5">
            Create interventions, assign mentors, track support statuses, and save follow-up records to SQLite.
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            setNewStudentId(students.find((s) => s.id === "S-104")?.id ?? students[0]?.id ?? "");
            setNewMentorId(mentors[0]?.id ?? "M-01");
            setModalOpen(true);
          }}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-white bg-blue-700 hover:bg-blue-800 rounded-md whitespace-nowrap shrink-0"
        >
          <Plus className="w-3.5 h-3.5" />
          Create Intervention
        </button>
      </div>

      {/* Search & Status Filter */}
      <div className="bg-white border border-slate-200 rounded-lg p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="relative flex-1 max-w-sm">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by Student ID, name, case ID, or mentor..."
            className="w-full pl-9 pr-3 py-1.5 text-sm border border-slate-200 rounded-md"
          />
        </div>

        <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-100 rounded-md">
          {(["All", ...STATUSES] as const).map((status) => (
            <button
              key={status}
              type="button"
              onClick={() => setStatusFilter(status)}
              className={`px-2.5 py-1 text-xs font-medium rounded transition-colors whitespace-nowrap ${
                statusFilter === status
                  ? "bg-white text-slate-900 shadow-xs"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              {status}
            </button>
          ))}
        </div>
      </div>

      {/* Intervention Cases */}
      <div className="space-y-4">
        {filtered.map((item) => {
          const student = studentMap.get(item.studentId);
          return (
            <div key={item.id} className="bg-white border border-slate-200 rounded-lg p-5 space-y-4">
              <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-4 border-b border-slate-200">
                <div>
                  <div className="flex flex-wrap items-center gap-3">
                    <span className="text-xs font-mono font-semibold text-blue-700">{item.id}</span>
                    <span className="text-slate-300" aria-hidden="true">·</span>
                    <h2 className="font-display text-base font-semibold text-slate-900">
                      {student?.name ?? item.studentId} ({item.studentId})
                    </h2>
                    <span className="text-slate-300" aria-hidden="true">·</span>
                    <InterventionStatusText status={item.status} />
                  </div>
                  <p className="text-xs text-slate-600 mt-1">
                    Support Action: <strong className="text-slate-900">{item.supportAction}</strong> · Created{" "}
                    <span className="font-mono">{item.dateCreated}</span>
                  </p>
                  {item.notes && <p className="text-xs text-slate-500 mt-1">{item.notes}</p>}
                </div>

                <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                  <select
                    value={item.mentorId}
                    onChange={(e) => {
                      const m = mentors.find((x) => x.id === e.target.value);
                      if (m) {
                        onUpdateIntervention(item.id, {
                          mentorId: m.id,
                          assignedMentor: m.name,
                        });
                      }
                    }}
                    className="px-2.5 py-1.5 text-xs border border-slate-200 rounded-md bg-white"
                    aria-label={`Assign mentor for ${item.id}`}
                  >
                    {mentors.map((m) => (
                      <option key={m.id} value={m.id}>
                        Mentor: {m.name}
                      </option>
                    ))}
                  </select>

                  <input
                    type="date"
                    value={item.followUpDate}
                    onChange={(e) =>
                      onUpdateIntervention(item.id, { followUpDate: e.target.value })
                    }
                    className="px-2.5 py-1.5 text-xs border border-slate-200 rounded-md font-mono bg-white"
                    aria-label={`Follow-up date for ${item.id}`}
                  />

                  <select
                    value={item.status}
                    onChange={(e) =>
                      onUpdateIntervention(item.id, {
                        status: e.target.value as InterventionStatus,
                      })
                    }
                    className="px-2.5 py-1.5 text-xs font-medium border border-slate-200 rounded-md bg-white"
                    aria-label={`Update status for ${item.id}`}
                  >
                    {STATUSES.map((st) => (
                      <option key={st} value={st}>
                        {st}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Follow-up History & Add Follow-up Note */}
              <div className="space-y-2.5">
                <p className="text-xs font-semibold text-slate-800">
                  Follow-up History ({item.followUps.length})
                </p>
                <div className="space-y-2">
                  {item.followUps.map((fu) => (
                    <div key={fu.id} className="text-xs bg-slate-50 border border-slate-200 rounded-md p-3">
                      <div className="flex items-center justify-between text-slate-500 mb-1">
                        <span className="font-medium text-slate-800">{fu.author}</span>
                        <span className="font-mono tabular-nums">{fu.date}</span>
                      </div>
                      <p className="text-slate-700">{fu.note}</p>
                    </div>
                  ))}
                </div>

                <form
                  onSubmit={(e) =>
                    handleFollowUpSubmit(e, item.id, item.studentId, item.assignedMentor)
                  }
                  className="flex flex-col sm:flex-row gap-2 pt-1"
                >
                  <input
                    type="text"
                    value={noteDrafts[item.id] ?? ""}
                    onChange={(e) =>
                      setNoteDrafts((prev) => ({ ...prev, [item.id]: e.target.value }))
                    }
                    placeholder="Record follow-up outreach, counselling meeting, or next action..."
                    className="flex-1 px-3 py-1.5 text-xs border border-slate-200 rounded-md"
                  />
                  <button
                    type="submit"
                    className="px-3.5 py-1.5 text-xs font-medium text-slate-700 border border-slate-200 bg-white hover:bg-slate-50 rounded-md whitespace-nowrap"
                  >
                    Save Follow-up Note
                  </button>
                </form>
              </div>
            </div>
          );
        })}

        {filtered.length === 0 && (
          <div className="bg-white border border-slate-200 rounded-lg p-10 text-center text-sm text-slate-500">
            No interventions match the current search or status filter.
          </div>
        )}
      </div>

      {/* Create Intervention Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4">
          <div className="bg-white border border-slate-200 rounded-lg w-full max-w-lg p-6 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-200">
              <h2 className="font-display text-lg font-semibold text-slate-900">Create Intervention</h2>
              <button type="button" onClick={() => setModalOpen(false)} className="text-slate-400 hover:text-slate-700">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreateSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Student</label>
                <select
                  value={newStudentId}
                  onChange={(e) => setNewStudentId(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-200 rounded-md bg-white"
                >
                  {students.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.id} — {s.name} ({s.department})
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Assign Mentor</label>
                  <select
                    value={newMentorId}
                    onChange={(e) => setNewMentorId(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-slate-200 rounded-md bg-white"
                  >
                    {mentors.map((m) => (
                      <option key={m.id} value={m.id}>
                        {m.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Follow-up Date</label>
                  <input
                    type="date"
                    value={newDate}
                    onChange={(e) => setNewDate(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-slate-200 rounded-md font-mono"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1.5">Support Actions</label>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                  {ALL_SUPPORT_ACTIONS.map((action) => (
                    <label key={action} className="flex items-center gap-2 text-xs text-slate-700">
                      <input
                        type="checkbox"
                        checked={newActions.includes(action)}
                        onChange={() => toggleNewAction(action)}
                        className="rounded border-slate-300"
                      />
                      {action}
                    </label>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Notes</label>
                <textarea
                  rows={2}
                  value={newNotes}
                  onChange={(e) => setNewNotes(e.target.value)}
                  placeholder="Initial intervention summary..."
                  className="w-full px-3 py-2 text-sm border border-slate-200 rounded-md"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-4 py-2 text-xs font-medium text-slate-700 border border-slate-200 rounded-md"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 text-xs font-medium text-white bg-blue-700 hover:bg-blue-800 rounded-md"
                >
                  Save Intervention
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
