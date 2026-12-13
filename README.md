# EduPulse — Intelligent Student Early Warning and Support System

**Tagline:** From Early Signals to Timely Student Support  
**Challenge Track:** Track 02 – Early Warning System (*"Spot students who may need help before crisis."*)

---

## 1. Project Introduction & Problem Statement

Educational institutions track student attendance, internal examination marks, assignment completion, and classroom engagement in separate tools and spreadsheets. When these indicators are siloed, gradual performance declines frequently go unnoticed until end-semester failure.

**EduPulse** solves this by unifying academic indicators into a single decision-support platform that:
1. Compares current student observations against historical baselines.
2. Evaluates transparent, configurable thresholds using a rule-based detection engine.
3. Explains clearly *why* an alert was generated without diagnosing students.
4. Guides faculty mentors to assign support actions, record interventions, and monitor subsequent academic progress.

---

## 2. Core Workflow

```
DETECT → EXPLAIN → SUPPORT → MONITOR
```

- **Detect:** Evaluates attendance, internal marks, assignment completion, and engagement drops against configurable thresholds.
- **Explain:** Surfaces exact indicator deltas (e.g., Rahul `S-104`: Attendance `92% → 68%`, Assignments `95% → 60%`, Marks `82 → 61`) and optional Gemini natural-language briefings.
- **Support:** Maps alerts to advisory actions (Faculty mentor check-in, Academic counselling, Subject-specific academic support, Assignment assistance, Study-planning guidance, Follow-up conversation).
- **Monitor:** Records post-support observations, updates progress status (`Improving`, `Stable`, `Declining`, `Insufficient data`), and visualizes the full Support Feedback Loop.

---

## 3. Application Pages & Special Features

1. **Overview Dashboard:** Institution KPIs, Department/Year/Section filters, dynamic cohort trend charts, alert distribution, recent alerts, and intervention feed.
2. **Student Management:** 36 synthetic student records, search & filters, validated Add/Edit modal, missing-value-safe handling (`null` never treated as `0`), CSV import validation, and CSV export.
3. **Early Warning Detection:** Rule-based detection console (`Needs Review`, `Monitor`, `No Current Alert`), `Generate Alerts` scan, alert summary, and explainable detail view.
4. **Student Insights:** Individual profile, **Early Signal Timeline** (marking when threshold conditions were first met), **Support Feedback Loop** tracker, interactive **What-If Simulation** sliders, and optional Gemini briefing.
5. **Support Recommendations:** Advisory suggestions with Select / Edit / Reject workflow, mentor assignment, follow-up scheduler, and intervention creation.
6. **Intervention Management:** Case lifecycle (`Pending`, `Contacted`, `In Progress`, `Resolved`, `Closed`), mentor reassignment, and persistent follow-up notes.
7. **Progress Monitoring:** Subsequent observation logging, clearly labeled **Simulated Follow-up (Presentation Demo)** option, indicator delta cards, and intervention timeline.
8. **Analytics & Reports:** Anonymized department-wise alerts, year-wise trends, attendance distribution, intervention stats, and CSV exports.
9. **Settings:** Role-gated detection threshold configuration, department/year lists, mentor directory, Demo Reset, and responsible-use documentation.
10. **Solution & Demo Guide:** 10-minute presentation sequence and Rahul (`S-104`) walkthrough.

---

## 4. Database Design (SQLite)

Persisted in `edupulse.db` (`server/schema.sql` & `server/db.ts`):
- `students` — Student roster, department, academic year, section, mentor, baseline and current metrics (nullable).
- `student_observations` — Longitudinal checkpoints per student (`is_simulated` flag supported).
- `alerts` — Generated warning category (`Needs Review`, `Monitor`, `No Current Alert`), JSON rule explanations, and review status.
- `mentors` — Faculty mentor and support staff directory.
- `interventions` — Active support plans, status workflow, and follow-up dates.
- `follow_up_records` — Timestamped mentoring and support activity logs.
- `settings` — Configured detection thresholds, departments, and academic years.

---

## 5. Architecture & Stack

- **Frontend:** React 19, TypeScript, Tailwind CSS, custom responsive SVG charts (`Charts.tsx`), Lucide Icons.
- **Backend:** Express (`server.ts`) + Node built-in SQLite (`node:sqlite`, `server/repository.ts`).
- **Detection Engine:** Deterministic rule-based engine (`src/utils/warningEngine.ts`). Works 100% offline with zero external API dependencies.
- **Optional AI Enhancement:** Server-side `@google/genai` (`gemini-4-hydrogen`) endpoints (`/api/ai/explain`, `/api/ai/recommend`). Gracefully falls back when `GEMINI_API_KEY` is not set.

---

## 6. Setup & Running Locally

### Prerequisites
- Node.js 22+

### Installation & Start
```bash
npm install
npm run dev
```

Open `http://localhost:3000`.

### Production Build
```bash
npm run build
npm start
```

### Optional Gemini API Configuration
Set `GEMINI_API_KEY` in environment secrets to enable optional AI-generated faculty briefings and support plan suggestions. Core detection, interventions, charts, and SQLite persistence operate independently without any API key.

---

## 7. Demonstration Walkthrough (Rahul — `S-104`)

1. Open **Overview Dashboard** and confirm 36 monitored students and Rahul (`S-104`) flagged under **Needs Review**.
2. Open **Early Warning Detection** and select **Rahul (`S-104`)** to inspect the exact declines: Attendance `92% → 68%` (−24 pts), Assignment Completion `95% → 60%` (−35 pts), Internal Marks `82 → 61` (−21 pts).
3. Open **Student Insights** to view the **Early Signal Timeline** and test the **What-If Simulation** sliders.
4. Click **Open Support Recommendations**, select actions, assign a mentor, and save the support plan.
5. Open **Intervention Management** to update status and log a follow-up note.
6. Open **Progress Monitoring**, record a subsequent or simulated follow-up observation, and verify the updated trajectory.
7. Use **Settings → Reset Demo Data** at any time to restore the clean initial dataset.

---

## 8. Responsible & Ethical Use

> *"EduPulse identifies changes in available academic and engagement indicators to help authorized staff consider whether support may be needed. Alerts are not diagnoses or proof of a student's circumstances. Human review is essential."*
