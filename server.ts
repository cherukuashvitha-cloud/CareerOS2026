import "dotenv/config";
import express from "express";
import path from "path";
import { fileURLToPath } from "url";
import { GoogleGenAI, ThinkingLevel, Type } from "@google/genai";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = Number(process.env.PORT) || 3000;

app.use(express.json({ limit: "1mb" }));

function getAiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey || apiKey === "MY_GEMINI_API_KEY") {
    throw new Error("GEMINI_API_KEY_MISSING");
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

function sanitizeText(value: unknown, maxLength: number): string {
  if (typeof value !== "string") return "";
  return value.trim().slice(0, maxLength);
}

function handleGeminiError(res: express.Response, err: unknown, fallbackMsg: string) {
  const message = err instanceof Error ? err.message : String(err);
  if (message === "GEMINI_API_KEY_MISSING") {
    return res.status(503).json({
      error: "AI guidance is waiting for an API key. Please check Settings > Secrets for GEMINI_API_KEY.",
    });
  }
  if (message.includes("403") || message.includes("PERMISSION_DENIED") || message.includes("API_KEY_INVALID")) {
    return res.status(401).json({
      error: "The Gemini API key appears invalid or lacks permission. Please verify it in Settings > Secrets.",
    });
  }
  if (message.includes("429") || message.includes("RESOURCE_EXHAUSTED")) {
    return res.status(429).json({
      error: "The AI service is temporarily busy. Please wait a moment and try again.",
    });
  }
  console.error("[CareerOS API Error]:", err);
  return res.status(500).json({ error: fallbackMsg });
}

app.post("/api/quiz/suggest", async (req, res) => {
  try {
    const q1 = sanitizeText(req.body?.answers?.q1, 400);
    const q2 = sanitizeText(req.body?.answers?.q2, 400);
    const q3 = sanitizeText(req.body?.answers?.q3, 400);
    const q4 = sanitizeText(req.body?.answers?.q4, 400);
    const q5 = sanitizeText(req.body?.answers?.q5, 400);
    const q6 = sanitizeText(req.body?.answers?.q6, 400);
    const course = sanitizeText(req.body?.course, 200);
    const rawScores = Array.isArray(req.body?.subjectScores) ? req.body.subjectScores : [];
    const scoreSummary = rawScores
      .slice(0, 5)
      .map((s: { domain?: unknown; score?: unknown }) => `${sanitizeText(s?.domain, 60)}: ${Number(s?.score) || 0}%`)
      .filter(Boolean)
      .join(", ");

    if (!q1 && !q2 && !q3 && !q4 && !q5 && !q6) {
      return res.status(400).json({ error: "Please answer at least one quiz question so we can suggest topics." });
    }

    const ai = getAiClient();

    const prompt = `A student just completed a 6-question all-subjects career discovery & aptitude quiz.
Student background: ${course || "Not specified"}
Computed subject affinity scores: ${scoreSummary || "Balanced exploration"}
1. Favorite subjects (across all fields): ${q1 || "Still exploring"}
2. Strengths & how others ask them for help: ${q2 || "Still exploring"}
3. Kind of work that sounds interesting: ${q3 || "Still exploring"}
4. Social & community support scenario response: ${q4 || "Still exploring"}
5. Problem-solving & investigation scenario response: ${q5 || "Still exploring"}
6. Teamwork & impact leadership response: ${q6 || "Still exploring"}

Suggest 4 welcoming, distinct learning topics across relevant subjects (such as "Social Work & Community Development", "Python Web Development", "Science & Public Health", "UI/UX & Product Design", "Business & Social Entrepreneurship", "Media, Journalism & Storytelling", or other exact matches).
IMPORTANT:
- Look closely at their subject scores and social-related answers. If they scored well in Social Work & Community (e.g., 60%+ or top 2), explicitly recommend "Social Work & Community Development" (or a closely aligned social impact topic) as a top suggestion and warmly tell them why their nice score in social-related thinking points toward going through Social Work!
- Similarly honor top scores in Science, Arts/Design, Business/Policy, or Technology.
- Keep the tone calm, encouraging, and pressure-free. Explain why each topic fits their answers and score.`;

    const response = await ai.models.generateContent({
      model: "gemini-4-hydrogen",
      contents: prompt,
      config: {
        thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
        systemInstruction:
          "You are a warm, encouraging student career advisor covering all academic and career subjects (social work, humanities, sciences, business, arts, and technology). Return concise, approachable suggestions in plain language.",
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            suggestions: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  topic: {
                    type: Type.STRING,
                    description: "A clear 2-5 word learning topic name (e.g. 'Social Work & Community Development').",
                  },
                  domain: {
                    type: Type.STRING,
                    description: "Subject area name, e.g. 'Social Work & Community', 'Technology & Software', etc.",
                  },
                  scoreNote: {
                    type: Type.STRING,
                    description: "Short note referencing their quiz score/strength in this area, e.g. 'Strong match from your Social Work score'.",
                  },
                  whyItFits: {
                    type: Type.STRING,
                    description: "2 warm sentences explaining how this connects to the student's quiz answers and scores.",
                  },
                  starterFocus: {
                    type: Type.STRING,
                    description: "1 short, reassuring sentence describing what their Route Map will start with.",
                  },
                },
                required: ["topic", "domain", "scoreNote", "whyItFits", "starterFocus"],
              },
            },
          },
          required: ["suggestions"],
        },
      },
    });

    const parsed = JSON.parse((response.text ?? "{}").trim());
    const suggestions = Array.isArray(parsed?.suggestions) ? parsed.suggestions.slice(0, 4) : [];

    if (suggestions.length === 0) {
      return res.status(502).json({ error: "Could not generate suggestions right now. Please try again." });
    }

    return res.json({ suggestions });
  } catch (err) {
    return handleGeminiError(res, err, "Unable to generate career suggestions right now. Please try again.");
  }
});

app.post("/api/route/generate", async (req, res) => {
  try {
    const topic = sanitizeText(req.body?.topic, 150);
    const course = sanitizeText(req.body?.course, 200);
    const q1 = sanitizeText(req.body?.quizAnswers?.q1, 300);
    const q2 = sanitizeText(req.body?.quizAnswers?.q2, 300);
    const q3 = sanitizeText(req.body?.quizAnswers?.q3, 300);

    if (!topic) {
      return res.status(400).json({ error: "Please provide a learning topic to build a route map." });
    }

    const ai = getAiClient();

    const prompt = `Create a clear, beginner-friendly 7-step learning route for a student exploring: "${topic}".
Student context:
- Currently pursuing: ${course || "Student exploring options"}
- Interests: ${q1 || "General exploration"}
- Strengths: ${q2 || "Developing"}
- Preferred work style: ${q3 || "Open"}

Design exactly 7 logical, progressive steps from fundamentals to building and sharing a real starter project.
If the topic is "Python Web Development", align naturally with:
1. Python fundamentals, 2. HTML and CSS, 3. JavaScript basics, 4. Web frameworks and APIs, 5. Databases, 6. Deployment, 7. Build and showcase a project.
For any other topic, create an equally clear 7-step progression tailored specifically to "${topic}".
For each step, provide plain-language descriptions, 3 practical next actions, and 2 unfamiliar/key terms explained simply.`;

    const response = await ai.models.generateContent({
      model: "gemini-4-hydrogen",
      contents: prompt,
      config: {
        thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
        systemInstruction:
          "You are an encouraging curriculum designer for students. Keep language clear, practical, calm, and beginner-accessible.",
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            overview: {
              type: Type.STRING,
              description: "2 encouraging sentences summarizing what this 7-step journey helps the student build and discover.",
            },
            steps: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  stepNumber: { type: Type.INTEGER },
                  title: { type: Type.STRING },
                  estimatedTime: { type: Type.STRING, description: "e.g. '1-2 weeks'" },
                  description: { type: Type.STRING, description: "2-3 clear sentences explaining why this step matters." },
                  nextActions: {
                    type: Type.ARRAY,
                    items: { type: Type.STRING },
                    description: "3 small, concrete actions the student can take next.",
                  },
                  keyTerms: {
                    type: Type.ARRAY,
                    items: {
                      type: Type.OBJECT,
                      properties: {
                        term: { type: Type.STRING },
                        explanation: { type: Type.STRING },
                      },
                      required: ["term", "explanation"],
                    },
                  },
                },
                required: ["stepNumber", "title", "estimatedTime", "description", "nextActions", "keyTerms"],
              },
            },
          },
          required: ["overview", "steps"],
        },
      },
    });

    const parsed = JSON.parse((response.text ?? "{}").trim());
    const rawSteps = Array.isArray(parsed?.steps) ? parsed.steps.slice(0, 7) : [];

    if (rawSteps.length === 0) {
      return res.status(502).json({ error: "Could not build the learning route right now. Please try again." });
    }

    const slug = topic.toLowerCase().replace(/[^a-z0-9]+/g, "-").slice(0, 32);
    const steps = rawSteps.map((s: Record<string, unknown>, idx: number) => ({
      id: `${slug}-step-${idx + 1}`,
      stepNumber: typeof s.stepNumber === "number" ? s.stepNumber : idx + 1,
      title: String(s.title ?? `Step ${idx + 1}`),
      estimatedTime: String(s.estimatedTime ?? "1-2 weeks"),
      description: String(s.description ?? ""),
      nextActions: Array.isArray(s.nextActions) ? s.nextActions.map(String).slice(0, 4) : [],
      keyTerms: Array.isArray(s.keyTerms)
        ? s.keyTerms
            .filter((t): t is { term: unknown; explanation: unknown } => typeof t === "object" && t !== null)
            .map((t) => ({ term: String(t.term ?? ""), explanation: String(t.explanation ?? "") }))
            .slice(0, 3)
        : [],
    }));

    return res.json({
      topic,
      overview: String(parsed.overview ?? `A structured 7-step path to help you explore ${topic} at your own pace.`),
      steps,
      generatedAt: new Date().toISOString(),
    });
  } catch (err) {
    return handleGeminiError(res, err, "Unable to build a custom route right now. Please try again.");
  }
});

app.post("/api/mentor/chat", async (req, res) => {
  try {
    const message = sanitizeText(req.body?.message, 2000);
    if (!message) {
      return res.status(400).json({ error: "Please enter a question for your mentor." });
    }

    const rawHistory = Array.isArray(req.body?.history) ? req.body.history.slice(-16) : [];
    const history = rawHistory
      .filter(
        (item: unknown): item is { role: "user" | "model"; text: string } =>
          typeof item === "object" &&
          item !== null &&
          ((item as { role?: unknown }).role === "user" || (item as { role?: unknown }).role === "model") &&
          typeof (item as { text?: unknown }).text === "string" &&
          (item as { text: string }).text.trim().length > 0
      )
      .map((item: { role: "user" | "model"; text: string }) => ({
        role: item.role,
        parts: [{ text: item.text.slice(0, 2000) }],
      }));

    const ctx = req.body?.context ?? {};
    const studentName = sanitizeText(ctx.name, 80) || "Babu";
    const course = sanitizeText(ctx.course, 160) || "Not specified yet";
    const topic = sanitizeText(ctx.topic, 150) || "Exploring options";
    const completedSteps = Array.isArray(ctx.completedSteps)
      ? ctx.completedSteps.map((s: unknown) => sanitizeText(s, 100)).filter(Boolean)
      : [];
    const routeSteps = Array.isArray(ctx.routeSteps)
      ? ctx.routeSteps.map((s: unknown) => sanitizeText(s, 100)).filter(Boolean)
      : [];
    const quizAnswers = ctx.quizAnswers ?? {};

    const systemInstruction = `You are the CareerOS AI Mentor — a warm, calm, supportive guide helping a student named ${studentName}.

Student Context:
- Name: ${studentName}
- Currently pursuing: ${course}
- Selected learning topic: ${topic}
- Quiz interests: ${sanitizeText(quizAnswers.q1, 250) || "Not shared"}
- Quiz strengths: ${sanitizeText(quizAnswers.q2, 250) || "Not shared"}
- Preferred work style: ${sanitizeText(quizAnswers.q3, 250) || "Not shared"}
- Route Map steps: ${routeSteps.length > 0 ? routeSteps.join(" -> ") : "Standard starter steps"}
- Completed steps so far: ${completedSteps.length > 0 ? completedSteps.join(", ") : "None marked yet"}

How to respond:
1. Speak in supportive, encouraging, easy-to-understand everyday language. Never pressure the student to lock in a lifelong career decision.
2. Explain any unfamiliar technical or industry terms right away in simple words.
3. Offer 1-3 practical, small next steps connected to their current topic (${topic}) and Route Map progress when helpful.
4. HONESTY RULE: If you do not know an answer or cannot verify real-time/current details (such as live application deadlines, exact external event schedules, salary guarantees, or current company openings not provided to you), say so clearly and honestly rather than guessing or inventing details.
5. Keep replies concise and scannable (short paragraphs and simple bullet points, no markdown headings overload, no code-comment symbols).`;

    const ai = getAiClient();
    const chat = ai.chats.create({
      model: "gemini-4-hydrogen",
      history,
      config: {
        systemInstruction,
        thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
      },
    });

    const response = await chat.sendMessage({ message });
    const reply = response.text?.trim();

    if (!reply) {
      return res.status(502).json({ error: "Your mentor returned an empty response. Please try asking again." });
    }

    return res.json({ reply });
  } catch (err) {
    return handleGeminiError(res, err, "Your mentor is temporarily unavailable. Please try again in a moment.");
  }
});

async function startServer() {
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

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`CareerOS server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
