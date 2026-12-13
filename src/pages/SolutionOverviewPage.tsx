import { useState } from "react";
import { ArrowRight, CheckCircle2, Compass, Layers, ShieldCheck, Users, Workflow } from "lucide-react";
import type {
  EarlyWarningAlert,
  InterventionCase,
  PageId,
  StudentRecord,
} from "../types/edupulse";

export function SolutionOverviewPage({
  students,
  alerts,
  interventions,
  onNavigate,
  onInspectRahul,
}: {
  students: StudentRecord[];
  alerts: EarlyWarningAlert[];
  interventions: InterventionCase[];
  onNavigate: (page: PageId) => void;
  onInspectRahul: () => void;
}) {
  const [activeAct, setActiveAct] = useState<number>(0);

  const rahul = students.find((s) => s.id === "S-104");
  const needsReviewCount = alerts.filter((a) => a.category === "Needs Review").length;
  const monitorCount = alerts.filter((a) => a.category === "Monitor").length;

  const journeySteps: Array<{
    step: string;
    stage: string;
    facultyAction: string;
    studentExperience: string;
    page: PageId;
    cta: string;
  }> = [
    {
      step: "01",
      stage: "Problem Silos → Unified Signals",
      facultyAction: "Uploads CSV or views unified attendance, marks, assignment, and engagement records in one place.",
      studentExperience: "Early shifts are no longer buried across separate spreadsheets.",
      page: "students",
      cta: "Open Student Records",
    },
    {
      step: "02",
      stage: "Detect Before Crisis",
      facultyAction: "Runs rule-based detection to spot multi-indicator drops (e.g., Rahul S-104 crossing thresholds in Week 7).",
      studentExperience: "Flagged early for gentle review rather than end-of-term probation.",
      page: "warnings",
      cta: "Open Detection Engine",
    },
    {
      step: "03",
      stage: "Explain & Test What-If",
      facultyAction: "Reviews exact indicator deltas, Early Signal Timeline, and What-If simulations before outreach.",
      studentExperience: "Evaluated fairly on transparent facts without automated labels or diagnoses.",
      page: "insights",
      cta: "Inspect Rahul (S-104)",
    },
    {
      step: "04",
      stage: "Support & Assign Mentor",
      facultyAction: "Accepts or customizes advisory actions, assigns a faculty mentor, and sets a follow-up date.",
      studentExperience: "Receives timely 1-on-1 mentoring, assignment help, or subject tutoring.",
      page: "recommendations",
      cta: "Plan Support",
    },
    {
      step: "05",
      stage: "Intervene & Monitor Recovery",
      facultyAction: "Tracks case status (Pending → In Progress → Resolved), logs follow-ups, and verifies subsequent observations.",
      studentExperience: "Supported continuously until academic trajectory stabilizes.",
      page: "monitoring",
      cta: "Open Monitoring",
    },
  ];

  const pitchActs = [
    {
      time: "0:00 – 2:00",
      title: "Act 1 · Problem Statement & User Context",
      summary:
        "Explain who the user is (Faculty Mentors & Student Support Staff), what is going wrong (siloed attendance, marks, and assignment records hide gradual decline), and why intervening before end-semester exams matters.",
      liveActionLabel: "Show Overview Dashboard",
      onAction: () => onNavigate("dashboard"),
    },
    {
      time: "2:00 – 4:00",
      title: "Act 2 · The EduPulse Solution & ServiceNow Case Workflow",
      summary:
        "Introduce the DETECT → EXPLAIN → SUPPORT → MONITOR loop: unifying indicators in SQLite, applying transparent rule-based detection (works 100% without external APIs), and managing mentor follow-ups like structured ServiceNow cases.",
      liveActionLabel: "Show Early Warning Detection",
      onAction: () => onNavigate("warnings"),
    },
    {
      time: "4:00 – 8:00",
      title: "Act 3 · Live Focused Prototype Walkthrough (Rahul · S-104)",
      summary:
        "Walk judges through Rahul's real data: Attendance 92% → 68% (−24 pts), Assignments 95% → 60% (−35 pts), Marks 82 → 61 (−21 pts). Show the Early Signal Timeline, test the What-If slider, save a Mentor Support Plan, update Intervention status, and log a follow-up observation.",
      liveActionLabel: "Launch Rahul (S-104) Insights",
      onAction: onInspectRahul,
    },
    {
      time: "8:00 – 10:00",
      title: "Act 4 · Institutional Impact, Analytics & Responsible AI",
      summary:
        "Show anonymized department analytics, CSV export, configurable thresholds, and our core ethical safeguard: EduPulse never diagnoses students or automates punitive outcomes—human faculty review is central.",
      liveActionLabel: "Show Institutional Analytics",
      onAction: () => onNavigate("analytics"),
    },
  ];

  return (
    <div className="space-y-6 max-w-6xl">
      {/* Hero Header */}
      <div className="bg-white border border-slate-200 rounded-lg p-6 sm:p-8 space-y-4">
        <div className="flex flex-wrap items-center gap-2 text-xs font-medium text-blue-700">
          <span>Challenge Track 02 · Early Warning System</span>
          <span className="text-slate-300" aria-hidden="true">·</span>
          <span>Spot Students Who May Need Help Before Crisis</span>
        </div>

        <h1 className="font-display text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight max-w-3xl">
          EduPulse: Problem, User Journey &amp; 10-Minute Pitch Blueprint
        </h1>

        <p className="text-sm sm:text-base text-slate-600 leading-relaxed max-w-3xl">
          A focused, working decision-support prototype built to help college faculty detect gradual multi-indicator
          academic decline early, understand why it happened, coordinate human mentoring, and verify recovery.
        </p>

        <div className="flex flex-wrap items-center gap-3 pt-1">
          <button
            type="button"
            onClick={onInspectRahul}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-blue-700 hover:bg-blue-800 rounded-md"
          >
            Start Live Demo with Rahul (S-104)
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => onNavigate("dashboard")}
            className="px-4 py-2 text-xs font-medium text-slate-700 border border-slate-200 hover:bg-slate-50 rounded-md"
          >
            Open Overview Dashboard
          </button>
        </div>
      </div>

      {/* Deliverable 1: Problem Statement (Who, What's Going Wrong, Why It Matters) */}
      <div className="bg-white border border-slate-200 rounded-lg p-6 space-y-4">
        <div className="flex items-center gap-2">
          <Users className="w-4 h-4 text-blue-700" />
          <h2 className="font-display text-lg font-bold text-slate-900">
            01. Problem Statement — Who, What&apos;s Going Wrong &amp; Why It Matters
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="border border-slate-200 rounded-md p-4 space-y-1.5">
            <p className="text-xs font-semibold text-blue-700">Who Is the User</p>
            <p className="text-sm font-semibold text-slate-900">
              Faculty Mentors &amp; Student Support Staff
            </p>
            <p className="text-xs text-slate-600 leading-relaxed">
              Academic advisors and department coordinators responsible for monitoring large student cohorts across semesters.
            </p>
          </div>

          <div className="border border-slate-200 rounded-md p-4 space-y-1.5">
            <p className="text-xs font-semibold text-red-700">What&apos;s Going Wrong</p>
            <p className="text-sm font-semibold text-slate-900">
              Siloed Records Hide Gradual Decline
            </p>
            <p className="text-xs text-slate-600 leading-relaxed">
              Attendance registers, internal marks, and assignment logs sit in separate systems. Combined declines go unnoticed until final exam shortages occur.
            </p>
          </div>

          <div className="border border-slate-200 rounded-md p-4 space-y-1.5">
            <p className="text-xs font-semibold text-emerald-700">Why It Matters</p>
            <p className="text-sm font-semibold text-slate-900">
              Early Outreach Prevents Academic Crisis
            </p>
            <p className="text-xs text-slate-600 leading-relaxed">
              Spotting shifts in Week 7—like Rahul&apos;s 24-point attendance drop alongside falling assignments and marks—enables supportive mentoring before failure.
            </p>
          </div>
        </div>
      </div>

      {/* Deliverable 2: User Journey (From Problem to Supported) */}
      <div className="bg-white border border-slate-200 rounded-lg p-6 space-y-4">
        <div className="flex items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <Compass className="w-4 h-4 text-blue-700" />
            <h2 className="font-display text-lg font-bold text-slate-900">
              02. User Journey — From Unseen Decline to Supported Student
            </h2>
          </div>
          <span className="text-xs text-slate-500 hidden sm:inline">
            Click any stage to open its live screen
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-5 gap-3">
          {journeySteps.map((item) => (
            <div
              key={item.step}
              className="border border-slate-200 rounded-md p-4 flex flex-col justify-between gap-3"
            >
              <div className="space-y-2">
                <div className="text-xs font-mono font-semibold text-blue-700">
                  Step {item.step}
                </div>
                <h3 className="font-display text-sm font-semibold text-slate-900 leading-snug">
                  {item.stage}
                </h3>
                <p className="text-xs text-slate-600 leading-relaxed">
                  <strong className="text-slate-800">Faculty:</strong> {item.facultyAction}
                </p>
                <p className="text-xs text-slate-600 leading-relaxed">
                  <strong className="text-slate-800">Student:</strong> {item.studentExperience}
                </p>
              </div>
              <button
                type="button"
                onClick={() =>
                  item.step === "03" ? onInspectRahul() : onNavigate(item.page)
                }
                className="text-left text-xs font-medium text-blue-700 hover:text-blue-900 pt-2 border-t border-slate-100"
              >
                {item.cta} →
              </button>
            </div>
          ))}
        </div>
      </div>

      {/* Deliverable 3: Focused Prototype & Live Reference Case */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 bg-white border border-slate-200 rounded-lg p-6 space-y-4">
          <div className="flex items-center gap-2">
            <Layers className="w-4 h-4 text-blue-700" />
            <h2 className="font-display text-lg font-bold text-slate-900">
              03. Focused Prototype — Live SQLite Data &amp; Case Study (Rahul · S-104)
            </h2>
          </div>

          <p className="text-xs text-slate-600 leading-relaxed">
            Rather than building a generic attendance portal, EduPulse focuses strictly on the{" "}
            <strong className="text-slate-900">cross-indicator early-warning &amp; intervention loop</strong> backed by a real SQLite database:
          </p>

          <div className="grid grid-cols-3 gap-3 text-xs">
            <div className="bg-slate-50 border border-slate-200 rounded-md p-3">
              <p className="text-slate-500">Attendance (S-104)</p>
              <p className="font-mono font-bold text-red-700 text-sm tabular-nums mt-0.5">
                {rahul?.previousAttendance ?? 92}% → {rahul?.currentAttendance ?? 68}%
              </p>
              <p className="text-slate-600 mt-0.5">−24 percentage pts</p>
            </div>
            <div className="bg-slate-50 border border-slate-200 rounded-md p-3">
              <p className="text-slate-500">Assignments (S-104)</p>
              <p className="font-mono font-bold text-red-700 text-sm tabular-nums mt-0.5">
                {rahul?.previousAssignments ?? 95}% → {rahul?.currentAssignments ?? 60}%
              </p>
              <p className="text-slate-600 mt-0.5">−35 percentage pts</p>
            </div>
            <div className="bg-slate-50 border border-slate-200 rounded-md p-3">
              <p className="text-slate-500">Internal Marks (S-104)</p>
              <p className="font-mono font-bold text-red-700 text-sm tabular-nums mt-0.5">
                {rahul?.previousMarks ?? 82} → {rahul?.currentMarks ?? 61}
              </p>
              <p className="text-slate-600 mt-0.5">−21 points</p>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-1 text-xs">
            <div className="border border-slate-200 rounded-md p-3">
              <p className="text-slate-500">Students in SQLite</p>
              <p className="font-display text-lg font-bold text-slate-900 tabular-nums">{students.length}</p>
            </div>
            <div className="border border-slate-200 rounded-md p-3">
              <p className="text-slate-500">Needs Review</p>
              <p className="font-display text-lg font-bold text-red-700 tabular-nums">{needsReviewCount}</p>
            </div>
            <div className="border border-slate-200 rounded-md p-3">
              <p className="text-slate-500">Monitor Watch</p>
              <p className="font-display text-lg font-bold text-amber-700 tabular-nums">{monitorCount}</p>
            </div>
            <div className="border border-slate-200 rounded-md p-3">
              <p className="text-slate-500">Tracked Cases</p>
              <p className="font-display text-lg font-bold text-blue-700 tabular-nums">{interventions.length}</p>
            </div>
          </div>
        </div>

        {/* ServiceNow Workflow & Innovation Highlights */}
        <div className="lg:col-span-5 bg-white border border-slate-200 rounded-lg p-6 space-y-3">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-700" />
            <h2 className="font-display text-lg font-bold text-slate-900">
              What Makes This Approach Distinctive
            </h2>
          </div>
          <ul className="space-y-2.5 text-xs text-slate-600 leading-relaxed">
            <li>
              <strong className="text-slate-900">Transparent Rule-First Detection:</strong> No black-box risk scores. Every alert cites exact indicator deltas and works offline without API keys.
            </li>
            <li>
              <strong className="text-slate-900">ServiceNow Case Discipline:</strong> Alerts convert into assignable mentor cases (`Pending → Contacted → In Progress → Resolved`) with dated follow-up SLAs.
            </li>
            <li>
              <strong className="text-slate-900">Early Signal Timeline &amp; What-If Simulation:</strong> Pinpoints the exact week conditions were first met and lets faculty test hypothetical improvements live.
            </li>
            <li>
              <strong className="text-slate-900">Missing-Data &amp; Ethics Safeguards:</strong> Blank scores remain missing (`N/A`) rather than zero, and human review is mandatory before outreach.
            </li>
          </ul>
        </div>
      </div>

      {/* Deliverable 4: Interactive 10-Minute Pitch Runbook */}
      <div className="bg-white border border-slate-200 rounded-lg p-6 space-y-4">
        <div className="flex items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <Workflow className="w-4 h-4 text-blue-700" />
            <h2 className="font-display text-lg font-bold text-slate-900">
              04. 10-Minute Pitch Runbook (Problem → Solution → Prototype → Impact)
            </h2>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-4 gap-2 p-1 bg-slate-100 rounded-md">
          {pitchActs.map((act, idx) => (
            <button
              key={act.time}
              type="button"
              onClick={() => setActiveAct(idx)}
              className={`px-3 py-2 text-left rounded transition-colors ${
                activeAct === idx
                  ? "bg-white text-slate-900 shadow-xs"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              <div className="text-[11px] font-mono text-blue-700">{act.time}</div>
              <div className="text-xs font-semibold truncate">{act.title.split("·")[1]?.trim() ?? act.title}</div>
            </button>
          ))}
        </div>

        <div className="bg-slate-50 border border-slate-200 rounded-md p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1.5 max-w-3xl">
            <div className="text-xs font-mono text-blue-700 font-semibold">
              {pitchActs[activeAct].time} · {pitchActs[activeAct].title}
            </div>
            <p className="text-sm text-slate-700 leading-relaxed">
              {pitchActs[activeAct].summary}
            </p>
          </div>
          <button
            type="button"
            onClick={pitchActs[activeAct].onAction}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-blue-700 hover:bg-blue-800 rounded-md whitespace-nowrap shrink-0"
          >
            {pitchActs[activeAct].liveActionLabel}
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="pt-2 border-t border-slate-200 flex items-start gap-2.5 text-xs text-slate-600">
          <ShieldCheck className="w-4 h-4 text-blue-700 shrink-0 mt-0.5" />
          <span>
            <strong className="text-slate-900">Expected Institutional Impact:</strong> Shifts faculty advising from reactive end-semester remediation to early mid-semester support, gives mentors a single auditable follow-up loop, and preserves student dignity through non-diagnostic human review.
          </span>
        </div>
      </div>
    </div>
  );
}
