import { useEffect, useState } from "react";
import { AlertCircle, Check, Sparkles, X } from "lucide-react";
import { AlertCategoryIndicator } from "../components/StatusText";
import type {
  EarlyWarningAlert,
  GeminiSupportPlanResponse,
  MentorRecord,
  StudentRecord,
  SupportRecommendationItem,
} from "../types/edupulse";
import { generateSupportRecommendations } from "../utils/warningEngine";

export function SupportRecommendationsPage({
  students,
  mentors,
  alerts,
  selectedStudentId,
  onSelectStudent,
  onSaveSupportPlan,
}: {
  students: StudentRecord[];
  mentors: MentorRecord[];
  alerts: EarlyWarningAlert[];
  selectedStudentId: string;
  onSelectStudent: (studentId: string) => void;
  onSaveSupportPlan: (params: {
    alertId: string;
    studentId: string;
    mentorId: string;
    assignedMentor: string;
    supportAction: string;
    followUpDate: string;
    notes: string;
  }) => void;
}) {
  const flaggedStudents = students.filter((s) =>
    alerts.some((a) => a.studentId === s.id && a.category !== "No Current Alert")
  );
  const activeStudent =
    flaggedStudents.find((s) => s.id === selectedStudentId) ?? flaggedStudents[0] ?? students[0];
  const activeAlert = alerts.find((a) => a.studentId === activeStudent?.id);

  const [recs, setRecs] = useState<SupportRecommendationItem[]>([]);
  const [editingRecId, setEditingRecId] = useState<string | null>(null);
  const [editText, setEditText] = useState("");
  const [mentorId, setMentorId] = useState(activeStudent?.mentorId ?? mentors[0]?.id ?? "M-01");
  const [followUpDate, setFollowUpDate] = useState("2026-12-22");
  const [notes, setNotes] = useState("");
  const [savedMsg, setSavedMsg] = useState<string | null>(null);

  const [aiLoading, setAiLoading] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);
  const [aiPlan, setAiPlan] = useState<GeminiSupportPlanResponse | null>(null);

  useEffect(() => {
    if (activeStudent) {
      setRecs(generateSupportRecommendations(activeStudent, activeAlert));
      setMentorId(activeStudent.mentorId || mentors[0]?.id || "M-01");
      setEditingRecId(null);
      setAiPlan(null);
      setAiError(null);
    }
  }, [activeStudent?.id]);

  if (!activeStudent) {
    return (
      <div className="bg-white border border-slate-200 rounded-lg p-8 text-center text-sm text-slate-500">
        No student records available.
      </div>
    );
  }

  const setDecision = (id: string, decision: "accepted" | "rejected") => {
    setRecs((prev) => prev.map((r) => (r.id === id ? { ...r, decision } : r)));
  };

  const saveEditRationale = (id: string) => {
    setRecs((prev) =>
      prev.map((r) => (r.id === id ? { ...r, rationale: editText.trim() || r.rationale } : r))
    );
    setEditingRecId(null);
  };

  const acceptedRecs = recs.filter((r) => r.decision === "accepted");

  const handleSavePlan = () => {
    const chosenActions =
      acceptedRecs.length > 0
        ? acceptedRecs.map((r) => r.actionType).join(", ")
        : "Faculty mentor check-in";
    const mentor = mentors.find((m) => m.id === mentorId) ?? mentors[0];

    onSaveSupportPlan({
      alertId: activeAlert?.id ?? `ALT-${activeStudent.id}`,
      studentId: activeStudent.id,
      mentorId: mentor?.id ?? "M-01",
      assignedMentor: mentor?.name ?? activeStudent.mentorName,
      supportAction: chosenActions,
      followUpDate,
      notes:
        notes.trim() ||
        `Advisory support plan saved (${chosenActions}). Scheduled follow-up for ${followUpDate}.`,
    });

    setNotes("");
    setSavedMsg(
      `Support plan saved as an active intervention for ${activeStudent.name} (${activeStudent.id}) with mentor ${mentor?.name ?? activeStudent.mentorName}.`
    );
  };

  const handleAiSuggest = async () => {
    setAiLoading(true);
    setAiError(null);
    try {
      const res = await fetch("/api/ai/recommend", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          student: activeStudent,
          triggeredIndicators: activeAlert?.triggeredRules.map((r) => r.indicator) ?? ["Attendance"],
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Unable to fetch Gemini suggestions.");
      setAiPlan(data as GeminiSupportPlanResponse);
    } catch (err) {
      setAiError(err instanceof Error ? err.message : "Failed to reach Gemini API.");
    } finally {
      setAiLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-xl font-bold text-slate-900">Support Recommendations</h1>
          <p className="text-sm text-slate-600 mt-0.5">
            Advisory support actions matched to observed indicator changes. Staff can accept, edit, or reject any recommendation before creating an intervention.
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <label htmlFor="rec-student-select" className="text-xs font-medium text-slate-600">
            Flagged Student:
          </label>
          <select
            id="rec-student-select"
            value={activeStudent.id}
            onChange={(e) => {
              onSelectStudent(e.target.value);
              setSavedMsg(null);
            }}
            className="px-3 py-1.5 text-sm bg-white border border-slate-200 rounded-md"
          >
            {(flaggedStudents.length > 0 ? flaggedStudents : students).map((s) => (
              <option key={s.id} value={s.id}>
                {s.id} — {s.name}
              </option>
            ))}
          </select>
        </div>
      </div>

      {savedMsg && (
        <div className="bg-emerald-50 border border-emerald-200 rounded-lg px-4 py-3 text-xs text-emerald-800 flex items-center justify-between gap-4">
          <span>{savedMsg}</span>
          <button type="button" onClick={() => setSavedMsg(null)} className="underline font-medium">
            Dismiss
          </button>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 bg-white border border-slate-200 rounded-lg p-5 space-y-4">
          <div className="flex items-center justify-between border-b border-slate-200 pb-3">
            <div>
              <h2 className="font-display text-base font-semibold text-slate-900">
                Advisory Suggestions for {activeStudent.name} ({activeStudent.id})
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                {activeStudent.department} · {activeStudent.academicYear} · Recommendations are advisory, not automatic decisions.
              </p>
            </div>
            {activeAlert && <AlertCategoryIndicator category={activeAlert.category} />}
          </div>

          <div className="space-y-3">
            {recs.map((rec) => (
              <div
                key={rec.id}
                className={`border rounded-md p-4 space-y-2 ${
                  rec.decision === "accepted"
                    ? "border-blue-600 bg-blue-50/30"
                    : rec.decision === "rejected"
                      ? "border-slate-200 bg-slate-50 opacity-65"
                      : "border-slate-200"
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <span className="text-sm font-semibold text-slate-900">{rec.actionType}</span>
                    <span className="text-xs text-slate-500 ml-2">· {rec.priority}</span>
                  </div>

                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => setDecision(rec.id, "accepted")}
                      className={`inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium rounded border ${
                        rec.decision === "accepted"
                          ? "bg-blue-700 text-white border-blue-700"
                          : "bg-white text-slate-700 border-slate-200 hover:bg-slate-50"
                      }`}
                    >
                      <Check className="w-3 h-3" />
                      Select
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setEditingRecId(rec.id);
                        setEditText(rec.rationale);
                      }}
                      className="px-2.5 py-1 text-xs font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded"
                    >
                      Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => setDecision(rec.id, "rejected")}
                      className={`inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium rounded border ${
                        rec.decision === "rejected"
                          ? "bg-slate-700 text-white border-slate-700"
                          : "bg-white text-slate-700 border-slate-200 hover:bg-slate-50"
                      }`}
                    >
                      <X className="w-3 h-3" />
                      Reject
                    </button>
                  </div>
                </div>

                {editingRecId === rec.id ? (
                  <div className="space-y-2 pt-1">
                    <textarea
                      rows={2}
                      value={editText}
                      onChange={(e) => setEditText(e.target.value)}
                      className="w-full px-3 py-1.5 text-xs border border-slate-300 rounded-md"
                    />
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={() => saveEditRationale(rec.id)}
                        className="px-3 py-1 text-xs font-medium text-white bg-blue-700 rounded"
                      >
                        Save Edit
                      </button>
                      <button
                        type="button"
                        onClick={() => setEditingRecId(null)}
                        className="px-3 py-1 text-xs font-medium text-slate-600 border border-slate-200 rounded"
                      >
                        Cancel
                      </button>
                    </div>
                  </div>
                ) : (
                  <p className="text-xs text-slate-600 leading-relaxed">{rec.rationale}</p>
                )}
              </div>
            ))}
          </div>

          <div className="pt-4 border-t border-slate-200 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-semibold text-slate-900">
                Optional Gemini Advisory Support Plan
              </span>
              <button
                type="button"
                onClick={handleAiSuggest}
                disabled={aiLoading}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-blue-700 bg-blue-50 border border-blue-200 hover:bg-blue-100 rounded-md"
              >
                <Sparkles className="w-3.5 h-3.5" />
                {aiLoading ? "Generating..." : "Suggest with Gemini"}
              </button>
            </div>
            {aiError && (
              <div className="flex items-start gap-2 p-3 bg-amber-50 border border-amber-200 rounded-md text-xs text-amber-800">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{aiError}</span>
              </div>
            )}
            {aiPlan && (
              <div className="bg-slate-50 border border-slate-200 rounded-md p-3.5 space-y-2 text-xs">
                <p className="font-semibold text-slate-900">Focus: {aiPlan.priorityFocus}</p>
                {aiPlan.actionSteps.map((st, idx) => (
                  <div key={idx} className="pt-1.5 border-t border-slate-200">
                    <span className="font-medium text-slate-800">{st.category}</span> ({st.timeframe}):{" "}
                    <span className="text-slate-600">{st.action}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Save Support Plan Form */}
        <div className="lg:col-span-5 bg-white border border-slate-200 rounded-lg p-5 space-y-4 h-fit">
          <h2 className="font-display text-base font-semibold text-slate-900">
            Save Support Plan &amp; Assign Mentor
          </h2>
          <p className="text-xs text-slate-500">
            Assigns a faculty mentor, records selected actions, sets a follow-up date, and saves the intervention in SQLite.
          </p>

          <div className="space-y-3.5">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Assign Faculty Mentor</label>
              <select
                value={mentorId}
                onChange={(e) => setMentorId(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-md bg-white"
              >
                {mentors.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.name} — {m.department}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Follow-up Date</label>
              <input
                type="date"
                value={followUpDate}
                onChange={(e) => setFollowUpDate(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-md font-mono"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Faculty Support Notes</label>
              <textarea
                rows={3}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Document planned check-in topics or coursework adjustments..."
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-md"
              />
            </div>

            <div className="text-xs text-slate-600 bg-slate-50 border border-slate-200 rounded-md p-3">
              <span className="font-semibold text-slate-900">Selected Actions ({acceptedRecs.length}):</span>{" "}
              {acceptedRecs.length > 0
                ? acceptedRecs.map((r) => r.actionType).join(", ")
                : "Faculty mentor check-in (default)"}
            </div>

            <button
              type="button"
              onClick={handleSavePlan}
              className="w-full inline-flex items-center justify-center gap-1.5 px-4 py-2.5 text-xs font-medium text-white bg-blue-700 hover:bg-blue-800 rounded-md"
            >
              <Check className="w-4 h-4" />
              Save Support Plan &amp; Create Intervention
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
