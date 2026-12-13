import "dotenv/config";
import express from "express";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { GoogleGenAI, Type } from "@google/genai";
import {
  addFollowUpInDb,
  addObservationInDb,
  createInterventionInDb,
  deleteStudentInDb,
  getFullWorkspace,
  importStudentsInDb,
  rescanAlertsInDb,
  resetAndSeedDatabase,
  saveMentorInDb,
  saveSettingsInDb,
  updateAlertStatusInDb,
  updateInterventionInDb,
  upsertStudentInDb,
} from "./server/repository";
import type {
  AppSettings,
  EarlyWarningAlert,
  InterventionCase,
  MentorRecord,
  ObservationPoint,
  StudentRecord,
} from "./src/types/edupulse";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
app.use(express.json({ limit: "2mb" }));

function getGeminiClient() {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === "MY_GEMINI_API_KEY") {
    return null;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        "User-Agent": "aistudio-build",
      },
    },
  });
}

app.get("/api/health", (_req, res) => {
  res.json({
    ok: true,
    sqlite: true,
    aiConfigured: Boolean(process.env.GEMINI_API_KEY && process.env.GEMINI_API_KEY !== "MY_GEMINI_API_KEY"),
  });
});

// SQLite Workspace API
app.get("/api/workspace", (_req, res) => {
  try {
    res.json(getFullWorkspace());
  } catch (err) {
    res.status(500).json({ error: err instanceof Error ? err.message : "Database read failed." });
  }
});

app.post("/api/students", (req, res) => {
  try {
    const student = req.body as StudentRecord;
    if (!student?.id || !student?.name) {
      res.status(400).json({ error: "Student ID and Name are required." });
      return;
    }
    upsertStudentInDb(student);
    res.json(getFullWorkspace());
  } catch (err) {
    res.status(500).json({ error: err instanceof Error ? err.message : "Failed to save student." });
  }
});

app.post("/api/students/import", (req, res) => {
  try {
    const { records } = req.body as { records: StudentRecord[] };
    if (!Array.isArray(records) || records.length === 0) {
      res.status(400).json({ error: "No valid student records provided for import." });
      return;
    }
    importStudentsInDb(records);
    res.json(getFullWorkspace());
  } catch (err) {
    res.status(500).json({ error: err instanceof Error ? err.message : "CSV import failed." });
  }
});

app.delete("/api/students/:id", (req, res) => {
  try {
    deleteStudentInDb(req.params.id);
    res.json(getFullWorkspace());
  } catch (err) {
    res.status(500).json({ error: err instanceof Error ? err.message : "Failed to delete student." });
  }
});

app.post("/api/alerts/scan", (_req, res) => {
  try {
    rescanAlertsInDb();
    res.json(getFullWorkspace());
  } catch (err) {
    res.status(500).json({ error: err instanceof Error ? err.message : "Alert scan failed." });
  }
});

app.patch("/api/alerts/:id", (req, res) => {
  try {
    const { reviewStatus } = req.body as { reviewStatus: EarlyWarningAlert["reviewStatus"] };
    updateAlertStatusInDb(req.params.id, reviewStatus);
    res.json(getFullWorkspace());
  } catch (err) {
    res.status(500).json({ error: err instanceof Error ? err.message : "Alert update failed." });
  }
});

app.post("/api/interventions", (req, res) => {
  try {
    const body = req.body as {
      alertId: string;
      studentId: string;
      mentorId: string;
      assignedMentor: string;
      supportAction: string;
      notes: string;
      followUpDate: string;
    };
    if (!body.studentId || !body.assignedMentor) {
      res.status(400).json({ error: "Student and assigned mentor are required." });
      return;
    }
    const id = createInterventionInDb(body);
    res.json({ createdId: id, ...getFullWorkspace() });
  } catch (err) {
    res.status(500).json({ error: err instanceof Error ? err.message : "Failed to create intervention." });
  }
});

app.patch("/api/interventions/:id", (req, res) => {
  try {
    const updates = req.body as Partial<InterventionCase>;
    updateInterventionInDb(req.params.id, updates);
    res.json(getFullWorkspace());
  } catch (err) {
    res.status(500).json({ error: err instanceof Error ? err.message : "Failed to update intervention." });
  }
});

app.post("/api/interventions/:id/followups", (req, res) => {
  try {
    const { studentId, author, note, isSimulated } = req.body as {
      studentId: string;
      author: string;
      note: string;
      isSimulated?: boolean;
    };
    if (!note?.trim()) {
      res.status(400).json({ error: "Follow-up note cannot be empty." });
      return;
    }
    addFollowUpInDb({
      interventionId: req.params.id,
      studentId,
      author,
      note: note.trim(),
      isSimulated,
    });
    res.json(getFullWorkspace());
  } catch (err) {
    res.status(500).json({ error: err instanceof Error ? err.message : "Failed to log follow-up." });
  }
});

app.post("/api/observations", (req, res) => {
  try {
    const { studentId, observation } = req.body as {
      studentId: string;
      observation: ObservationPoint;
    };
    if (!studentId || !observation?.label) {
      res.status(400).json({ error: "Student ID and observation label are required." });
      return;
    }
    addObservationInDb(studentId, observation);
    res.json(getFullWorkspace());
  } catch (err) {
    res.status(500).json({ error: err instanceof Error ? err.message : "Failed to save observation." });
  }
});

app.put("/api/settings", (req, res) => {
  try {
    const settings = req.body as AppSettings;
    saveSettingsInDb(settings);
    res.json(getFullWorkspace());
  } catch (err) {
    res.status(500).json({ error: err instanceof Error ? err.message : "Failed to save settings." });
  }
});

app.post("/api/mentors", (req, res) => {
  try {
    const mentor = req.body as MentorRecord;
    if (!mentor?.id || !mentor?.name) {
      res.status(400).json({ error: "Mentor ID and Name are required." });
      return;
    }
    saveMentorInDb(mentor);
    res.json(getFullWorkspace());
  } catch (err) {
    res.status(500).json({ error: err instanceof Error ? err.message : "Failed to save mentor." });
  }
});

app.post("/api/demo/reset", (_req, res) => {
  try {
    resetAndSeedDatabase();
    res.json(getFullWorkspace());
  } catch (err) {
    res.status(500).json({ error: err instanceof Error ? err.message : "Demo reset failed." });
  }
});

// Optional Server-Side Gemini AI Routes
app.post("/api/ai/explain", async (req, res) => {
  const ai = getGeminiClient();
  if (!ai) {
    res.status(503).json({
      error: "Gemini API key is not configured in Settings > Secrets. Transparent rule-based explanations remain active.",
    });
    return;
  }

  try {
    const { student, reasons } = req.body as {
      student: StudentRecord;
      reasons: string[];
    };

    const prompt = `
Analyze the following student's academic indicators for a faculty advisor review.
Student: ${student.name} (${student.id}), ${student.department}, ${student.academicYear}, Section ${student.section}
Metrics:
- Attendance: ${student.previousAttendance ?? "N/A"}% -> ${student.currentAttendance ?? "N/A"}%
- Internal Marks: ${student.previousMarks ?? "N/A"} -> ${student.currentMarks ?? "N/A"}
- Assignment Completion: ${student.previousAssignments ?? "N/A"}% -> ${student.currentAssignments ?? "N/A"}%
- Engagement Indicator: ${student.previousEngagement ?? "N/A"}/10 -> ${student.currentEngagement ?? "N/A"}/10
Triggered Rules:
${reasons.map((r) => `- ${r}`).join("\n")}

Important constraint: EduPulse does NOT diagnose students, invent personal causes, or determine outcomes. Provide objective, empathetic early-warning decision support so a faculty mentor can hold a constructive check-in.
`;

    const response = await ai.models.generateContent({
      model: "gemini-4-hydrogen",
      contents: prompt,
      config: {
        systemInstruction:
          "You are an academic advising assistant supporting college faculty. Keep insights concise, factual, empathetic, and strictly non-diagnostic.",
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            executiveSummary: { type: Type.STRING },
            keyPatterns: { type: Type.ARRAY, items: { type: Type.STRING } },
            conversationPrompts: { type: Type.ARRAY, items: { type: Type.STRING } },
            ethicalNotice: { type: Type.STRING },
          },
          required: ["executiveSummary", "keyPatterns", "conversationPrompts", "ethicalNotice"],
        },
      },
    });

    res.json(JSON.parse((response.text ?? "{}").trim()));
  } catch (err) {
    res.status(500).json({ error: err instanceof Error ? err.message : "Failed to generate Gemini insights." });
  }
});

app.post("/api/ai/recommend", async (req, res) => {
  const ai = getGeminiClient();
  if (!ai) {
    res.status(503).json({
      error: "Gemini API key is not configured in Settings > Secrets. Advisory rule-based suggestions remain active.",
    });
    return;
  }

  try {
    const { student, triggeredIndicators } = req.body as {
      student: StudentRecord;
      triggeredIndicators: string[];
    };

    const prompt = `
Suggest a 3-step advisory faculty support plan for ${student.name} (${student.department}, ${student.academicYear}).
Attendance: ${student.previousAttendance ?? "N/A"}% -> ${student.currentAttendance ?? "N/A"}%.
Internal marks: ${student.previousMarks ?? "N/A"} -> ${student.currentMarks ?? "N/A"}.
Assignment completion: ${student.previousAssignments ?? "N/A"}% -> ${student.currentAssignments ?? "N/A"}%.
Engagement: ${student.currentEngagement ?? "N/A"}/10.
Triggered areas: ${triggeredIndicators.join(", ")}.
`;

    const response = await ai.models.generateContent({
      model: "gemini-4-hydrogen",
      contents: prompt,
      config: {
        systemInstruction:
          "Return advisory college faculty support steps (mentor check-in, academic counselling, assignment assistance, follow-up timeline). Never diagnose.",
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            priorityFocus: { type: Type.STRING },
            actionSteps: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  category: { type: Type.STRING },
                  action: { type: Type.STRING },
                  timeframe: { type: Type.STRING },
                },
                required: ["category", "action", "timeframe"],
              },
            },
          },
          required: ["priorityFocus", "actionSteps"],
        },
      },
    });

    res.json(JSON.parse((response.text ?? "{}").trim()));
  } catch (err) {
    res.status(500).json({ error: err instanceof Error ? err.message : "Failed to generate support plan." });
  }
});

async function startServer() {
  const port = Number(process.env.PORT) || 3000;

  if (process.env.NODE_ENV !== "production") {
    const { createServer: createViteServer } = await import("vite");
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, "dist");
    app.use(express.static(distPath));
    app.get("*", (_req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(port, "0.0.0.0", () => {
    console.log(`EduPulse server listening on port ${port}`);
  });
}

startServer();
