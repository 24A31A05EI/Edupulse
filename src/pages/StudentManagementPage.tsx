import { useState } from "react";
import type { ChangeEvent, FormEvent } from "react";
import { Download, Edit2, Plus, Search, Trash2, Upload, X } from "lucide-react";
import type {
  AppSettings,
  DemoRole,
  MentorRecord,
  StudentRecord,
} from "../types/edupulse";
import {
  downloadTextFile,
  parseStudentCsv,
  SAMPLE_CSV_CONTENT,
  studentsToCsv,
} from "../utils/csvHelper";

interface StudentFormState {
  id: string;
  name: string;
  email: string;
  department: string;
  academicYear: string;
  section: string;
  mentorId: string;
  previousAttendance: string;
  currentAttendance: string;
  previousMarks: string;
  currentMarks: string;
  previousAssignments: string;
  currentAssignments: string;
  previousEngagement: string;
  currentEngagement: string;
}

export function StudentManagementPage({
  students,
  mentors,
  settings,
  demoRole,
  onSaveStudent,
  onImportStudents,
  onDeleteStudent,
  onInspectStudent,
}: {
  students: StudentRecord[];
  mentors: MentorRecord[];
  settings: AppSettings;
  demoRole: DemoRole;
  onSaveStudent: (student: StudentRecord) => void;
  onImportStudents: (records: StudentRecord[]) => void;
  onDeleteStudent: (studentId: string) => void;
  onInspectStudent: (studentId: string) => void;
}) {
  const [search, setSearch] = useState("");
  const [deptFilter, setDeptFilter] = useState("All");
  const [yearFilter, setYearFilter] = useState("All");
  const [sectionFilter, setSectionFilter] = useState("All");

  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [form, setForm] = useState<StudentFormState>({
    id: "",
    name: "",
    email: "",
    department: settings.departments[0] ?? "Computer Science",
    academicYear: settings.academicYears[1] ?? "Year 2",
    section: "A",
    mentorId: mentors[0]?.id ?? "M-01",
    previousAttendance: "90",
    currentAttendance: "85",
    previousMarks: "80",
    currentMarks: "78",
    previousAssignments: "90",
    currentAssignments: "86",
    previousEngagement: "8",
    currentEngagement: "7",
  });

  const [csvOpen, setCsvOpen] = useState(false);
  const [csvErrors, setCsvErrors] = useState<string[]>([]);
  const [csvPreview, setCsvPreview] = useState<StudentRecord[]>([]);

  const sections = ["All", ...Array.from(new Set(students.map((s) => s.section))).sort()];

  const filtered = students.filter((s) => {
    const q = search.trim().toLowerCase();
    const matchesSearch =
      !q || s.name.toLowerCase().includes(q) || s.id.toLowerCase().includes(q);
    const matchesDept = deptFilter === "All" || s.department === deptFilter;
    const matchesYear = yearFilter === "All" || s.academicYear === yearFilter;
    const matchesSec = sectionFilter === "All" || s.section === sectionFilter;
    return matchesSearch && matchesDept && matchesYear && matchesSec;
  });

  const openAddModal = () => {
    setEditingId(null);
    setFormError(null);
    setForm({
      id: `S-${Math.floor(200 + Math.random() * 799)}`,
      name: "",
      email: "",
      department: settings.departments[0] ?? "Computer Science",
      academicYear: settings.academicYears[1] ?? "Year 2",
      section: "A",
      mentorId: mentors[0]?.id ?? "M-01",
      previousAttendance: "90",
      currentAttendance: "85",
      previousMarks: "80",
      currentMarks: "78",
      previousAssignments: "90",
      currentAssignments: "86",
      previousEngagement: "8",
      currentEngagement: "7",
    });
    setModalOpen(true);
  };

  const openEditModal = (s: StudentRecord) => {
    setEditingId(s.id);
    setFormError(null);
    setForm({
      id: s.id,
      name: s.name,
      email: s.email,
      department: s.department,
      academicYear: s.academicYear,
      section: s.section,
      mentorId: s.mentorId,
      previousAttendance: s.previousAttendance === null ? "" : String(s.previousAttendance),
      currentAttendance: s.currentAttendance === null ? "" : String(s.currentAttendance),
      previousMarks: s.previousMarks === null ? "" : String(s.previousMarks),
      currentMarks: s.currentMarks === null ? "" : String(s.currentMarks),
      previousAssignments: s.previousAssignments === null ? "" : String(s.previousAssignments),
      currentAssignments: s.currentAssignments === null ? "" : String(s.currentAssignments),
      previousEngagement: s.previousEngagement === null ? "" : String(s.previousEngagement),
      currentEngagement: s.currentEngagement === null ? "" : String(s.currentEngagement),
    });
    setModalOpen(true);
  };

  const parseField = (raw: string, min: number, max: number, fieldName: string): number | null => {
    const t = raw.trim();
    if (t === "") return null;
    const num = Number(t);
    if (Number.isNaN(num) || num < min || num > max) {
      throw new Error(`${fieldName} must be between ${min} and ${max} (or left blank if missing).`);
    }
    return num;
  };

  const handleFormSubmit = (e: FormEvent) => {
    e.preventDefault();
    setFormError(null);
    if (!form.id.trim() || !form.name.trim()) {
      setFormError("Student ID and Student Name are required.");
      return;
    }

    try {
      const prevAtt = parseField(form.previousAttendance, 0, 100, "Previous Attendance");
      const currAtt = parseField(form.currentAttendance, 0, 100, "Current Attendance");
      const prevMarks = parseField(form.previousMarks, 0, 100, "Previous Marks");
      const currMarks = parseField(form.currentMarks, 0, 100, "Current Marks");
      const prevAssign = parseField(form.previousAssignments, 0, 100, "Previous Assignments");
      const currAssign = parseField(form.currentAssignments, 0, 100, "Current Assignments");
      const prevEng = parseField(form.previousEngagement, 1, 10, "Previous Engagement");
      const currEng = parseField(form.currentEngagement, 1, 10, "Current Engagement");

      const today = new Date().toISOString().slice(0, 10);
      const mentor = mentors.find((m) => m.id === form.mentorId) ?? mentors[0];
      const existing = students.find((s) => s.id === editingId);

      const observations = existing
        ? [
            ...existing.observations.slice(0, -1),
            {
              label: existing.observations[existing.observations.length - 1]?.label ?? "Obs Current",
              date: today,
              attendance: currAtt,
              marks: currMarks,
              assignments: currAssign,
              engagement: currEng,
              note: "Updated in Student Management",
            },
          ]
        : [
            {
              label: "Obs 1 (Baseline)",
              date: "2026-09-10",
              attendance: prevAtt,
              marks: prevMarks,
              assignments: prevAssign,
              engagement: prevEng,
              note: "Initial baseline",
            },
            {
              label: "Obs 2 (Current)",
              date: today,
              attendance: currAtt,
              marks: currMarks,
              assignments: currAssign,
              engagement: currEng,
              note: "Added manually",
            },
          ];

      onSaveStudent({
        id: form.id.trim(),
        name: form.name.trim(),
        email:
          form.email.trim() ||
          `${form.name.trim().toLowerCase().replace(/\s+/g, ".")}@college.edu`,
        department: form.department,
        academicYear: form.academicYear,
        section: form.section.trim() || "A",
        mentorId: mentor?.id ?? "M-01",
        mentorName: mentor?.name ?? "Dr. Ananya Rao",
        previousAttendance: prevAtt,
        currentAttendance: currAtt,
        previousMarks: prevMarks,
        currentMarks: currMarks,
        previousAssignments: prevAssign,
        currentAssignments: currAssign,
        previousEngagement: prevEng,
        currentEngagement: currEng,
        lastUpdated: today,
        observations,
      });
      setModalOpen(false);
    } catch (err) {
      setFormError(err instanceof Error ? err.message : "Validation error.");
    }
  };

  const handleCsvFile = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const parsed = parseStudentCsv(String(reader.result ?? ""), mentors);
      setCsvErrors(parsed.errors);
      setCsvPreview(parsed.records);
    };
    reader.readAsText(file);
  };

  const handleConfirmImport = () => {
    if (csvPreview.length > 0) {
      onImportStudents(csvPreview);
      setCsvPreview([]);
      setCsvErrors([]);
      setCsvOpen(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-xl font-bold text-slate-900">Student Management</h1>
          <p className="text-sm text-slate-600 mt-0.5">
            {students.length} fictional student records persisted in SQLite. Blank values remain missing and are never treated as zero.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => downloadTextFile("edupulse_students.csv", studentsToCsv(filtered))}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-md whitespace-nowrap"
          >
            <Download className="w-3.5 h-3.5" />
            Download CSV
          </button>
          <button
            type="button"
            onClick={() => setCsvOpen((p) => !p)}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-md whitespace-nowrap"
          >
            <Upload className="w-3.5 h-3.5" />
            Upload CSV
          </button>
          <button
            type="button"
            onClick={openAddModal}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-white bg-blue-700 hover:bg-blue-800 rounded-md whitespace-nowrap"
          >
            <Plus className="w-3.5 h-3.5" />
            Add Student
          </button>
        </div>
      </div>

      {/* CSV Importer */}
      {csvOpen && (
        <div className="bg-white border border-slate-200 rounded-lg p-5 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2 className="font-display text-sm font-semibold text-slate-900">
                Validated CSV Student Import
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Validates required headers, numeric ranges (0–100), and preserves missing fields safely.
              </p>
            </div>
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => downloadTextFile("edupulse_sample_students.csv", SAMPLE_CSV_CONTENT)}
                className="inline-flex items-center gap-1.5 text-xs font-medium text-blue-700 hover:text-blue-900"
              >
                <Download className="w-3.5 h-3.5" />
                Download Sample CSV
              </button>
              <button
                type="button"
                onClick={() => setCsvOpen(false)}
                className="text-slate-400 hover:text-slate-700"
                aria-label="Close CSV drawer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-4">
            <input
              type="file"
              accept=".csv,text/csv"
              onChange={handleCsvFile}
              className="text-xs text-slate-600 file:mr-3 file:py-1.5 file:px-3 file:rounded-md file:border file:border-slate-200 file:text-xs file:font-medium file:bg-slate-50 file:text-slate-700"
            />
            {csvPreview.length > 0 && (
              <button
                type="button"
                onClick={handleConfirmImport}
                className="px-3.5 py-1.5 text-xs font-medium text-white bg-emerald-700 hover:bg-emerald-800 rounded-md"
              >
                Save {csvPreview.length} Valid Records to SQLite
              </button>
            )}
          </div>

          {csvErrors.length > 0 && (
            <div className="text-xs text-red-700 bg-red-50 border border-red-200 rounded-md p-3 space-y-1">
              {csvErrors.map((err, i) => (
                <p key={i}>{err}</p>
              ))}
            </div>
          )}

          {csvPreview.length > 0 && (
            <div className="overflow-x-auto border border-slate-200 rounded-md">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-slate-500">
                    <th className="py-2 px-3">ID</th>
                    <th className="py-2 px-3">Name</th>
                    <th className="py-2 px-3">Dept · Year · Sec</th>
                    <th className="py-2 px-3 text-right">Attendance</th>
                    <th className="py-2 px-3 text-right">Marks</th>
                    <th className="py-2 px-3 text-right">Assignments</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {csvPreview.map((r) => (
                    <tr key={r.id}>
                      <td className="py-2 px-3 font-mono">{r.id}</td>
                      <td className="py-2 px-3 font-medium">{r.name}</td>
                      <td className="py-2 px-3 text-slate-600">
                        {r.department} · {r.academicYear} · {r.section}
                      </td>
                      <td className="py-2 px-3 text-right font-mono tabular-nums">
                        {r.previousAttendance ?? "N/A"}% → {r.currentAttendance ?? "N/A"}%
                      </td>
                      <td className="py-2 px-3 text-right font-mono tabular-nums">
                        {r.previousMarks ?? "N/A"} → {r.currentMarks ?? "N/A"}
                      </td>
                      <td className="py-2 px-3 text-right font-mono tabular-nums">
                        {r.previousAssignments ?? "N/A"}% → {r.currentAssignments ?? "N/A"}%
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* Filters & Roster Table */}
      <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
        <div className="p-4 border-b border-slate-200 flex flex-wrap items-center gap-3">
          <div className="relative flex-1 min-w-[200px]">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by Student ID or Name..."
              className="w-full pl-9 pr-3 py-1.5 text-sm border border-slate-200 rounded-md"
            />
          </div>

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
            <option value="All">All Years</option>
            {settings.academicYears.map((y) => (
              <option key={y} value={y}>{y}</option>
            ))}
          </select>

          <select
            value={sectionFilter}
            onChange={(e) => setSectionFilter(e.target.value)}
            className="px-3 py-1.5 text-xs border border-slate-200 rounded-md bg-white"
          >
            {sections.map((sec) => (
              <option key={sec} value={sec}>
                {sec === "All" ? "All Sections" : `Section ${sec}`}
              </option>
            ))}
          </select>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-xs font-medium text-slate-500">
                <th className="py-2.5 px-4">Student</th>
                <th className="py-2.5 px-3">Department · Year · Sec</th>
                <th className="py-2.5 px-3 text-right">Attendance</th>
                <th className="py-2.5 px-3 text-right">Internal Marks</th>
                <th className="py-2.5 px-3 text-right">Assignments</th>
                <th className="py-2.5 px-3 text-right">Engagement</th>
                <th className="py-2.5 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 text-sm">
              {filtered.map((s) => (
                <tr key={s.id} className="hover:bg-slate-50 transition-colors">
                  <td className="py-2.5 px-4">
                    <button
                      type="button"
                      onClick={() => onInspectStudent(s.id)}
                      className="font-medium text-blue-700 hover:text-blue-900 text-left"
                    >
                      {s.name}
                    </button>
                    <div className="text-xs font-mono text-slate-500">{s.id}</div>
                  </td>
                  <td className="py-2.5 px-3 text-xs text-slate-600">
                    <div className="font-medium text-slate-800">
                      {s.department} · {s.academicYear} · Sec {s.section}
                    </div>
                    <div>Mentor: {s.mentorName}</div>
                  </td>
                  <td className="py-2.5 px-3 text-right font-mono tabular-nums text-xs">
                    {s.previousAttendance ?? "N/A"}% →{" "}
                    <span className={s.currentAttendance !== null && s.currentAttendance < 75 ? "text-red-700 font-semibold" : "text-slate-900 font-medium"}>
                      {s.currentAttendance ?? "N/A"}%
                    </span>
                  </td>
                  <td className="py-2.5 px-3 text-right font-mono tabular-nums text-xs">
                    {s.previousMarks ?? "N/A"} →{" "}
                    <span className={s.currentMarks !== null && s.currentMarks < 65 ? "text-red-700 font-semibold" : "text-slate-900 font-medium"}>
                      {s.currentMarks ?? "N/A"}
                    </span>
                  </td>
                  <td className="py-2.5 px-3 text-right font-mono tabular-nums text-xs">
                    {s.previousAssignments ?? "N/A"}% →{" "}
                    <span className={s.currentAssignments !== null && s.currentAssignments < 70 ? "text-red-700 font-semibold" : "text-slate-900 font-medium"}>
                      {s.currentAssignments ?? "N/A"}%
                    </span>
                  </td>
                  <td className="py-2.5 px-3 text-right font-mono tabular-nums text-xs text-slate-700">
                    {s.currentEngagement !== null ? `${s.currentEngagement}/10` : "N/A"}
                  </td>
                  <td className="py-2.5 px-4 text-right">
                    <div className="inline-flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => openEditModal(s)}
                        aria-label={`Edit ${s.name}`}
                        className="p-1.5 text-slate-500 hover:text-blue-700 rounded"
                      >
                        <Edit2 className="w-3.5 h-3.5" />
                      </button>
                      {demoRole === "Administrator" && (
                        <button
                          type="button"
                          onClick={() => onDeleteStudent(s.id)}
                          aria-label={`Delete ${s.name}`}
                          className="p-1.5 text-slate-500 hover:text-red-700 rounded"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
              {filtered.length === 0 && (
                <tr>
                  <td colSpan={7} className="py-10 text-center text-sm text-slate-500">
                    No student records match the current search or filters.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add/Edit Student Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4">
          <div className="bg-white border border-slate-200 rounded-lg w-full max-w-2xl max-h-[90vh] overflow-y-auto p-6">
            <div className="flex items-center justify-between pb-4 border-b border-slate-200">
              <h2 className="font-display text-lg font-semibold text-slate-900">
                {editingId ? `Edit Student (${editingId})` : "Add Student Record"}
              </h2>
              <button type="button" onClick={() => setModalOpen(false)} className="text-slate-400 hover:text-slate-700">
                <X className="w-5 h-5" />
              </button>
            </div>

            {formError && (
              <div className="mt-4 p-3 bg-red-50 border border-red-200 rounded-md text-xs text-red-700">
                {formError}
              </div>
            )}

            <form onSubmit={handleFormSubmit} className="mt-4 space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Student ID *</label>
                  <input
                    type="text"
                    required
                    disabled={Boolean(editingId)}
                    value={form.id}
                    onChange={(e) => setForm({ ...form, id: e.target.value })}
                    className="w-full px-3 py-2 text-sm border border-slate-200 rounded-md font-mono disabled:bg-slate-50"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Student Name *</label>
                  <input
                    type="text"
                    required
                    value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                    className="w-full px-3 py-2 text-sm border border-slate-200 rounded-md"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Department</label>
                  <select
                    value={form.department}
                    onChange={(e) => setForm({ ...form, department: e.target.value })}
                    className="w-full px-3 py-2 text-sm border border-slate-200 rounded-md bg-white"
                  >
                    {settings.departments.map((d) => (
                      <option key={d} value={d}>{d}</option>
                    ))}
                  </select>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">Academic Year</label>
                    <select
                      value={form.academicYear}
                      onChange={(e) => setForm({ ...form, academicYear: e.target.value })}
                      className="w-full px-3 py-2 text-sm border border-slate-200 rounded-md bg-white"
                    >
                      {settings.academicYears.map((y) => (
                        <option key={y} value={y}>{y}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">Section</label>
                    <input
                      type="text"
                      maxLength={3}
                      value={form.section}
                      onChange={(e) => setForm({ ...form, section: e.target.value.toUpperCase() })}
                      className="w-full px-3 py-2 text-sm border border-slate-200 rounded-md"
                    />
                  </div>
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-xs font-medium text-slate-700 mb-1">Assigned Faculty Mentor</label>
                  <select
                    value={form.mentorId}
                    onChange={(e) => setForm({ ...form, mentorId: e.target.value })}
                    className="w-full px-3 py-2 text-sm border border-slate-200 rounded-md bg-white"
                  >
                    {mentors.map((m) => (
                      <option key={m.id} value={m.id}>
                        {m.name} ({m.department})
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="pt-2 border-t border-slate-200">
                <p className="text-xs text-slate-500 mb-3">
                  Leave any metric blank if unavailable (missing values are not treated as zero).
                </p>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">Prev Attendance %</label>
                    <input
                      type="text"
                      value={form.previousAttendance}
                      onChange={(e) => setForm({ ...form, previousAttendance: e.target.value })}
                      className="w-full px-3 py-1.5 text-sm border border-slate-200 rounded-md font-mono"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">Curr Attendance %</label>
                    <input
                      type="text"
                      value={form.currentAttendance}
                      onChange={(e) => setForm({ ...form, currentAttendance: e.target.value })}
                      className="w-full px-3 py-1.5 text-sm border border-slate-200 rounded-md font-mono"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">Prev Marks</label>
                    <input
                      type="text"
                      value={form.previousMarks}
                      onChange={(e) => setForm({ ...form, previousMarks: e.target.value })}
                      className="w-full px-3 py-1.5 text-sm border border-slate-200 rounded-md font-mono"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">Curr Marks</label>
                    <input
                      type="text"
                      value={form.currentMarks}
                      onChange={(e) => setForm({ ...form, currentMarks: e.target.value })}
                      className="w-full px-3 py-1.5 text-sm border border-slate-200 rounded-md font-mono"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">Prev Assign %</label>
                    <input
                      type="text"
                      value={form.previousAssignments}
                      onChange={(e) => setForm({ ...form, previousAssignments: e.target.value })}
                      className="w-full px-3 py-1.5 text-sm border border-slate-200 rounded-md font-mono"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">Curr Assign %</label>
                    <input
                      type="text"
                      value={form.currentAssignments}
                      onChange={(e) => setForm({ ...form, currentAssignments: e.target.value })}
                      className="w-full px-3 py-1.5 text-sm border border-slate-200 rounded-md font-mono"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">Prev Engagement</label>
                    <input
                      type="text"
                      value={form.previousEngagement}
                      onChange={(e) => setForm({ ...form, previousEngagement: e.target.value })}
                      className="w-full px-3 py-1.5 text-sm border border-slate-200 rounded-md font-mono"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">Curr Engagement</label>
                    <input
                      type="text"
                      value={form.currentEngagement}
                      onChange={(e) => setForm({ ...form, currentEngagement: e.target.value })}
                      className="w-full px-3 py-1.5 text-sm border border-slate-200 rounded-md font-mono"
                    />
                  </div>
                </div>
              </div>

              <div className="flex justify-end gap-3 pt-4 border-t border-slate-200">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-4 py-2 text-xs font-medium text-slate-700 border border-slate-200 rounded-md hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 text-xs font-medium text-white bg-blue-700 hover:bg-blue-800 rounded-md"
                >
                  Save to SQLite
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
