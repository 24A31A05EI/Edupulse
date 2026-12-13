import type { MentorRecord, StudentRecord } from "../types/edupulse";

export const SAMPLE_CSV_CONTENT = `id,name,email,department,academicYear,section,mentorId,previousAttendance,currentAttendance,previousMarks,currentMarks,previousAssignments,currentAssignments,previousEngagement,currentEngagement
S-201,Kabir Nair,kabir.nair@college.edu,Computer Science,Year 2,A,M-01,90,70,84,64,92,65,8,4
S-202,Sneha Kulkarni,sneha.k@college.edu,Electronics & Comm,Year 2,B,M-02,88,89,79,82,91,93,8,8
S-203,Rohan Deshmukh,rohan.d@college.edu,Mechanical Eng,Year 3,A,M-03,86,69,77,61,85,62,7,4`;

function parseOptionalMetric(raw: string, min: number, max: number, label: string, rowNum: number, errors: string[]): number | null {
  const trimmed = raw.trim();
  if (trimmed === "" || trimmed.toUpperCase() === "N/A" || trimmed.toLowerCase() === "null") {
    return null;
  }
  const num = Number(trimmed);
  if (Number.isNaN(num) || num < min || num > max) {
    errors.push(`Row ${rowNum}: ${label} must be between ${min} and ${max} (or blank for missing). Found "${raw}".`);
    return null;
  }
  return num;
}

export function parseStudentCsv(
  csvText: string,
  mentors: MentorRecord[]
): {
  records: StudentRecord[];
  errors: string[];
} {
  const lines = csvText
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter((line) => line.length > 0);

  if (lines.length < 2) {
    return { records: [], errors: ["Invalid CSV: file must include a header row and at least one student row."] };
  }

  const headers = lines[0].split(",").map((h) => h.trim());
  const required = [
    "id",
    "name",
    "department",
    "academicYear",
    "section",
    "previousAttendance",
    "currentAttendance",
    "previousMarks",
    "currentMarks",
    "previousAssignments",
    "currentAssignments",
  ];

  const missing = required.filter((col) => !headers.includes(col));
  if (missing.length > 0) {
    return {
      records: [],
      errors: [`Invalid CSV header: missing required columns (${missing.join(", ")}).`],
    };
  }

  const mentorMap = new Map(mentors.map((m) => [m.id, m.name]));
  const records: StudentRecord[] = [];
  const errors: string[] = [];
  const today = new Date().toISOString().slice(0, 10);

  for (let i = 1; i < lines.length; i++) {
    const cells = lines[i].split(",").map((c) => c.trim());
    if (cells.length !== headers.length) {
      errors.push(`Row ${i + 1}: expected ${headers.length} columns, found ${cells.length}.`);
      continue;
    }

    const row: Record<string, string> = {};
    headers.forEach((h, idx) => {
      row[h] = cells[idx] ?? "";
    });

    if (!row.id || !row.name) {
      errors.push(`Row ${i + 1}: Student ID and Name are required.`);
      continue;
    }

    const rowErrors: string[] = [];
    const prevAtt = parseOptionalMetric(row.previousAttendance, 0, 100, "previousAttendance", i + 1, rowErrors);
    const currAtt = parseOptionalMetric(row.currentAttendance, 0, 100, "currentAttendance", i + 1, rowErrors);
    const prevMarks = parseOptionalMetric(row.previousMarks, 0, 100, "previousMarks", i + 1, rowErrors);
    const currMarks = parseOptionalMetric(row.currentMarks, 0, 100, "currentMarks", i + 1, rowErrors);
    const prevAssign = parseOptionalMetric(row.previousAssignments, 0, 100, "previousAssignments", i + 1, rowErrors);
    const currAssign = parseOptionalMetric(row.currentAssignments, 0, 100, "currentAssignments", i + 1, rowErrors);
    const prevEng = row.previousEngagement !== undefined
      ? parseOptionalMetric(row.previousEngagement, 1, 10, "previousEngagement", i + 1, rowErrors)
      : 7;
    const currEng = row.currentEngagement !== undefined
      ? parseOptionalMetric(row.currentEngagement, 1, 10, "currentEngagement", i + 1, rowErrors)
      : 7;

    if (rowErrors.length > 0) {
      errors.push(...rowErrors);
      continue;
    }

    const mentorId = row.mentorId || mentors[0]?.id || "M-01";
    const mentorName = mentorMap.get(mentorId) ?? mentors[0]?.name ?? "Dr. Ananya Rao";

    records.push({
      id: row.id,
      name: row.name,
      email: row.email || `${row.name.toLowerCase().replace(/\s+/g, ".")}@college.edu`,
      department: row.department || "Computer Science",
      academicYear: row.academicYear || "Year 2",
      section: row.section || "A",
      mentorId,
      mentorName,
      previousAttendance: prevAtt,
      currentAttendance: currAtt,
      previousMarks: prevMarks,
      currentMarks: currMarks,
      previousAssignments: prevAssign,
      currentAssignments: currAssign,
      previousEngagement: prevEng,
      currentEngagement: currEng,
      lastUpdated: today,
      observations: [
        {
          label: "Obs 1 (Baseline)",
          date: "2026-09-10",
          attendance: prevAtt,
          marks: prevMarks,
          assignments: prevAssign,
          engagement: prevEng,
          note: "Imported baseline observation",
        },
        {
          label: "Obs 2 (Current)",
          date: today,
          attendance: currAtt,
          marks: currMarks,
          assignments: currAssign,
          engagement: currEng,
          note: "Imported via validated CSV upload",
        },
      ],
    });
  }

  return { records, errors };
}

export function studentsToCsv(students: StudentRecord[]): string {
  const header =
    "id,name,email,department,academicYear,section,mentorId,previousAttendance,currentAttendance,previousMarks,currentMarks,previousAssignments,currentAssignments,previousEngagement,currentEngagement";
  const rows = students.map((s) =>
    [
      s.id,
      s.name,
      s.email,
      s.department,
      s.academicYear,
      s.section,
      s.mentorId,
      s.previousAttendance ?? "",
      s.currentAttendance ?? "",
      s.previousMarks ?? "",
      s.currentMarks ?? "",
      s.previousAssignments ?? "",
      s.currentAssignments ?? "",
      s.previousEngagement ?? "",
      s.currentEngagement ?? "",
    ].join(",")
  );
  return [header, ...rows].join("\n");
}

export function downloadTextFile(filename: string, content: string, mimeType = "text/csv;charset=utf-8;") {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.setAttribute("download", filename);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
