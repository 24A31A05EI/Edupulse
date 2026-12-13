import type {
  AppSettings,
  EarlyWarningAlert,
  FollowUpRecord,
  InterventionCase,
  MentorRecord,
  ObservationPoint,
  StudentRecord,
} from "../src/types/edupulse";
import { evaluateStudentWarnings } from "../src/utils/warningEngine";
import { db, initializeDatabaseSchema } from "./db";
import { DEFAULT_SETTINGS, SEED_INTERVENTIONS, SEED_MENTORS, buildSeedStudents } from "./seedData";

function insertStudentWithObservations(student: StudentRecord) {
  db.prepare(`
    INSERT OR REPLACE INTO students (
      id, name, email, department, academic_year, section, mentor_id, mentor_name,
      previous_attendance, current_attendance, previous_marks, current_marks,
      previous_assignments, current_assignments, previous_engagement, current_engagement,
      last_updated
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    student.id,
    student.name,
    student.email,
    student.department,
    student.academicYear,
    student.section,
    student.mentorId,
    student.mentorName,
    student.previousAttendance,
    student.currentAttendance,
    student.previousMarks,
    student.currentMarks,
    student.previousAssignments,
    student.currentAssignments,
    student.previousEngagement,
    student.currentEngagement,
    student.lastUpdated
  );

  db.prepare(`DELETE FROM student_observations WHERE student_id = ?`).run(student.id);
  const obsStmt = db.prepare(`
    INSERT INTO student_observations (
      student_id, label, date, attendance, marks, assignments, engagement, note, is_simulated
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);
  for (const obs of student.observations) {
    obsStmt.run(
      student.id,
      obs.label,
      obs.date,
      obs.attendance,
      obs.marks,
      obs.assignments,
      obs.engagement,
      obs.note ?? null,
      obs.isSimulated ? 1 : 0
    );
  }
}

function saveAlertsToDb(alerts: EarlyWarningAlert[]) {
  db.prepare(`DELETE FROM alerts`).run();
  const stmt = db.prepare(`
    INSERT INTO alerts (
      id, student_id, category, triggered_rules_json, missing_indicators_json,
      explanation, review_status, generated_at, reviewed_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);
  for (const a of alerts) {
    stmt.run(
      a.id,
      a.studentId,
      a.category,
      JSON.stringify(a.triggeredRules),
      JSON.stringify(a.missingIndicators),
      a.explanation,
      a.reviewStatus,
      a.generatedAt,
      a.reviewedAt
    );
  }
}

export function resetAndSeedDatabase() {
  initializeDatabaseSchema();
  db.exec(`
    DELETE FROM follow_up_records;
    DELETE FROM interventions;
    DELETE FROM alerts;
    DELETE FROM student_observations;
    DELETE FROM students;
    DELETE FROM mentors;
    DELETE FROM settings;
  `);

  const setStmt = db.prepare(`INSERT INTO settings (key, value_json) VALUES (?, ?)`);
  setStmt.run("thresholds", JSON.stringify(DEFAULT_SETTINGS.thresholds));
  setStmt.run("departments", JSON.stringify(DEFAULT_SETTINGS.departments));
  setStmt.run("academicYears", JSON.stringify(DEFAULT_SETTINGS.academicYears));

  const mentorStmt = db.prepare(`
    INSERT INTO mentors (id, name, department, email, specialization) VALUES (?, ?, ?, ?, ?)
  `);
  for (const m of SEED_MENTORS) {
    mentorStmt.run(m.id, m.name, m.department, m.email, m.specialization);
  }

  const students = buildSeedStudents();
  for (const s of students) {
    insertStudentWithObservations(s);
  }

  const evaluated = evaluateStudentWarnings(students, DEFAULT_SETTINGS.thresholds).map((a) => {
    if (a.studentId === "S-102" || a.studentId === "S-105" || a.studentId === "S-106") {
      return { ...a, reviewStatus: "Intervention Created" as const, reviewedAt: "2026-12-02" };
    }
    return a;
  });
  saveAlertsToDb(evaluated);

  const intStmt = db.prepare(`
    INSERT INTO interventions (
      id, alert_id, student_id, mentor_id, assigned_mentor, support_action, notes, status, date_created, follow_up_date
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);
  const fuStmt = db.prepare(`
    INSERT INTO follow_up_records (
      id, intervention_id, student_id, date, author, note, is_simulated
    ) VALUES (?, ?, ?, ?, ?, ?, ?)
  `);

  for (const c of SEED_INTERVENTIONS) {
    intStmt.run(
      c.id,
      c.alertId,
      c.studentId,
      c.mentorId,
      c.assignedMentor,
      c.supportAction,
      c.notes,
      c.status,
      c.dateCreated,
      c.followUpDate
    );
    for (const fu of c.followUps) {
      fuStmt.run(
        fu.id,
        fu.interventionId,
        fu.studentId,
        fu.date,
        fu.author,
        fu.note,
        fu.isSimulated ? 1 : 0
      );
    }
  }
}

export function ensureDatabaseInitialized() {
  initializeDatabaseSchema();
  const row = db.prepare(`SELECT COUNT(*) as cnt FROM students`).get() as { cnt: number };
  if (!row || row.cnt === 0) {
    resetAndSeedDatabase();
  }
}

export function readSettings(): AppSettings {
  const rows = db.prepare(`SELECT key, value_json FROM settings`).all() as Array<{
    key: string;
    value_json: string;
  }>;
  const map = new Map(rows.map((r) => [r.key, JSON.parse(r.value_json)]));
  return {
    thresholds: map.get("thresholds") ?? DEFAULT_SETTINGS.thresholds,
    departments: map.get("departments") ?? DEFAULT_SETTINGS.departments,
    academicYears: map.get("academicYears") ?? DEFAULT_SETTINGS.academicYears,
  };
}

export function readAllStudents(): StudentRecord[] {
  const studentRows = db.prepare(`SELECT * FROM students ORDER BY id ASC`).all() as Array<Record<string, unknown>>;
  const obsRows = db
    .prepare(`SELECT * FROM student_observations ORDER BY id ASC`)
    .all() as Array<Record<string, unknown>>;

  const obsByStudent = new Map<string, ObservationPoint[]>();
  for (const o of obsRows) {
    const sid = String(o.student_id);
    const list = obsByStudent.get(sid) ?? [];
    list.push({
      id: Number(o.id),
      label: String(o.label),
      date: String(o.date),
      attendance: o.attendance === null ? null : Number(o.attendance),
      marks: o.marks === null ? null : Number(o.marks),
      assignments: o.assignments === null ? null : Number(o.assignments),
      engagement: o.engagement === null ? null : Number(o.engagement),
      note: o.note ? String(o.note) : undefined,
      isSimulated: Boolean(o.is_simulated),
    });
    obsByStudent.set(sid, list);
  }

  return studentRows.map((r) => ({
    id: String(r.id),
    name: String(r.name),
    email: String(r.email),
    department: String(r.department),
    academicYear: String(r.academic_year),
    section: String(r.section),
    mentorId: String(r.mentor_id),
    mentorName: String(r.mentor_name),
    previousAttendance: r.previous_attendance === null ? null : Number(r.previous_attendance),
    currentAttendance: r.current_attendance === null ? null : Number(r.current_attendance),
    previousMarks: r.previous_marks === null ? null : Number(r.previous_marks),
    currentMarks: r.current_marks === null ? null : Number(r.current_marks),
    previousAssignments: r.previous_assignments === null ? null : Number(r.previous_assignments),
    currentAssignments: r.current_assignments === null ? null : Number(r.current_assignments),
    previousEngagement: r.previous_engagement === null ? null : Number(r.previous_engagement),
    currentEngagement: r.current_engagement === null ? null : Number(r.current_engagement),
    lastUpdated: String(r.last_updated),
    observations: obsByStudent.get(String(r.id)) ?? [],
  }));
}

export function readAllMentors(): MentorRecord[] {
  const rows = db.prepare(`SELECT * FROM mentors ORDER BY id ASC`).all() as Array<Record<string, unknown>>;
  return rows.map((r) => ({
    id: String(r.id),
    name: String(r.name),
    department: String(r.department),
    email: String(r.email),
    specialization: String(r.specialization),
  }));
}

export function readAllAlerts(): EarlyWarningAlert[] {
  const rows = db.prepare(`SELECT * FROM alerts`).all() as Array<Record<string, unknown>>;
  const rank: Record<string, number> = { "Needs Review": 0, Monitor: 1, "No Current Alert": 2 };
  return rows
    .map((r) => ({
      id: String(r.id),
      studentId: String(r.student_id),
      category: String(r.category) as EarlyWarningAlert["category"],
      triggeredRules: JSON.parse(String(r.triggered_rules_json)),
      missingIndicators: JSON.parse(String(r.missing_indicators_json)),
      explanation: String(r.explanation),
      reviewStatus: String(r.review_status) as EarlyWarningAlert["reviewStatus"],
      generatedAt: String(r.generated_at),
      reviewedAt: r.reviewed_at ? String(r.reviewed_at) : null,
    }))
    .sort((a, b) => (rank[a.category] ?? 9) - (rank[b.category] ?? 9));
}

export function readAllInterventions(): InterventionCase[] {
  const rows = db
    .prepare(`SELECT * FROM interventions ORDER BY date_created DESC, id DESC`)
    .all() as Array<Record<string, unknown>>;
  const fuRows = db
    .prepare(`SELECT * FROM follow_up_records ORDER BY date ASC, id ASC`)
    .all() as Array<Record<string, unknown>>;

  const fuByInt = new Map<string, FollowUpRecord[]>();
  for (const f of fuRows) {
    const iid = String(f.intervention_id);
    const list = fuByInt.get(iid) ?? [];
    list.push({
      id: String(f.id),
      interventionId: iid,
      studentId: String(f.student_id),
      date: String(f.date),
      author: String(f.author),
      note: String(f.note),
      isSimulated: Boolean(f.is_simulated),
    });
    fuByInt.set(iid, list);
  }

  return rows.map((r) => ({
    id: String(r.id),
    alertId: String(r.alert_id),
    studentId: String(r.student_id),
    mentorId: String(r.mentor_id),
    assignedMentor: String(r.assigned_mentor),
    supportAction: String(r.support_action),
    notes: String(r.notes),
    status: String(r.status) as InterventionCase["status"],
    dateCreated: String(r.date_created),
    followUpDate: String(r.follow_up_date),
    followUps: fuByInt.get(String(r.id)) ?? [],
  }));
}

export function getFullWorkspace() {
  ensureDatabaseInitialized();
  return {
    students: readAllStudents(),
    mentors: readAllMentors(),
    alerts: readAllAlerts(),
    interventions: readAllInterventions(),
    settings: readSettings(),
  };
}

export function rescanAlertsInDb() {
  const students = readAllStudents();
  const settings = readSettings();
  const existing = readAllAlerts();
  const evaluated = evaluateStudentWarnings(students, settings.thresholds, existing);
  saveAlertsToDb(evaluated);
  return evaluated;
}

export function upsertStudentInDb(student: StudentRecord) {
  insertStudentWithObservations(student);
  rescanAlertsInDb();
}

export function importStudentsInDb(records: StudentRecord[]) {
  for (const rec of records) {
    insertStudentWithObservations(rec);
  }
  rescanAlertsInDb();
}

export function deleteStudentInDb(studentId: string) {
  db.prepare(`DELETE FROM students WHERE id = ?`).run(studentId);
}

export function updateAlertStatusInDb(
  alertId: string,
  reviewStatus: EarlyWarningAlert["reviewStatus"]
) {
  const today = new Date().toISOString().slice(0, 10);
  db.prepare(`UPDATE alerts SET review_status = ?, reviewed_at = ? WHERE id = ?`).run(
    reviewStatus,
    today,
    alertId
  );
}

export function createInterventionInDb(params: {
  alertId: string;
  studentId: string;
  mentorId: string;
  assignedMentor: string;
  supportAction: string;
  notes: string;
  followUpDate: string;
}) {
  const today = new Date().toISOString().slice(0, 10);
  const countRow = db.prepare(`SELECT COUNT(*) as cnt FROM interventions`).get() as { cnt: number };
  const newId = `INT-${2001 + (countRow?.cnt ?? 0) + Math.floor(Math.random() * 50)}`;

  db.prepare(`
    INSERT INTO interventions (
      id, alert_id, student_id, mentor_id, assigned_mentor, support_action, notes, status, date_created, follow_up_date
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    newId,
    params.alertId,
    params.studentId,
    params.mentorId,
    params.assignedMentor,
    params.supportAction,
    params.notes,
    "Pending",
    today,
    params.followUpDate
  );

  db.prepare(`
    INSERT INTO follow_up_records (id, intervention_id, student_id, date, author, note, is_simulated)
    VALUES (?, ?, ?, ?, ?, ?, 0)
  `).run(
    `FU-${Date.now()}`,
    newId,
    params.studentId,
    today,
    params.assignedMentor,
    params.notes || "Intervention created and mentor assigned."
  );

  db.prepare(
    `UPDATE alerts SET review_status = 'Intervention Created', reviewed_at = ? WHERE id = ? OR student_id = ?`
  ).run(today, params.alertId, params.studentId);

  return newId;
}

export function updateInterventionInDb(
  caseId: string,
  updates: {
    status?: InterventionCase["status"];
    followUpDate?: string;
    assignedMentor?: string;
    mentorId?: string;
    notes?: string;
  }
) {
  const existing = db.prepare(`SELECT * FROM interventions WHERE id = ?`).get(caseId) as
    | Record<string, unknown>
    | undefined;
  if (!existing) return;

  db.prepare(`
    UPDATE interventions
    SET status = ?, follow_up_date = ?, assigned_mentor = ?, mentor_id = ?, notes = ?
    WHERE id = ?
  `).run(
    updates.status ?? String(existing.status),
    updates.followUpDate ?? String(existing.follow_up_date),
    updates.assignedMentor ?? String(existing.assigned_mentor),
    updates.mentorId ?? String(existing.mentor_id),
    updates.notes ?? String(existing.notes),
    caseId
  );
}

export function addFollowUpInDb(params: {
  interventionId: string;
  studentId: string;
  author: string;
  note: string;
  isSimulated?: boolean;
}) {
  const today = new Date().toISOString().slice(0, 10);
  db.prepare(`
    INSERT INTO follow_up_records (id, intervention_id, student_id, date, author, note, is_simulated)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `).run(
    `FU-${Date.now()}-${Math.floor(Math.random() * 100)}`,
    params.interventionId,
    params.studentId,
    today,
    params.author,
    params.note,
    params.isSimulated ? 1 : 0
  );
}

export function addObservationInDb(studentId: string, obs: ObservationPoint) {
  db.prepare(`
    INSERT INTO student_observations (
      student_id, label, date, attendance, marks, assignments, engagement, note, is_simulated
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    studentId,
    obs.label,
    obs.date,
    obs.attendance,
    obs.marks,
    obs.assignments,
    obs.engagement,
    obs.note ?? null,
    obs.isSimulated ? 1 : 0
  );

  const studentRow = db.prepare(`SELECT * FROM students WHERE id = ?`).get(studentId) as
    | {
        current_attendance: number | null;
        current_marks: number | null;
        current_assignments: number | null;
        current_engagement: number | null;
      }
    | undefined;
  if (studentRow) {
    db.prepare(`
      UPDATE students
      SET current_attendance = ?, current_marks = ?, current_assignments = ?, current_engagement = ?, last_updated = ?
      WHERE id = ?
    `).run(
      obs.attendance !== null ? obs.attendance : studentRow.current_attendance,
      obs.marks !== null ? obs.marks : studentRow.current_marks,
      obs.assignments !== null ? obs.assignments : studentRow.current_assignments,
      obs.engagement !== null ? obs.engagement : studentRow.current_engagement,
      obs.date,
      studentId
    );
  }
  rescanAlertsInDb();
}

export function saveSettingsInDb(next: AppSettings) {
  const stmt = db.prepare(`INSERT OR REPLACE INTO settings (key, value_json) VALUES (?, ?)`);
  stmt.run("thresholds", JSON.stringify(next.thresholds));
  stmt.run("departments", JSON.stringify(next.departments));
  stmt.run("academicYears", JSON.stringify(next.academicYears));
  rescanAlertsInDb();
}

export function saveMentorInDb(mentor: MentorRecord) {
  db.prepare(`
    INSERT OR REPLACE INTO mentors (id, name, department, email, specialization) VALUES (?, ?, ?, ?, ?)
  `).run(mentor.id, mentor.name, mentor.department, mentor.email, mentor.specialization);
}
