import "dotenv/config";
import express from "express";
import path from "path";
import { fileURLToPath } from "url";
import { GoogleGenAI, ThinkingLevel, Type } from "@google/genai";
import {
  createOtpForIdentifier,
  hashSecret,
  normalizeIdentifier,
  readUsers,
  signToken,
  validatePasswordStrength,
  verifyOtpForIdentifier,
  verifySecret,
  verifyToken,
  writeUsers,
} from "./server/auth.ts";
import {
  isTransientError,
  normalizeAlternatingHistory,
  parseModelJson,
  sanitizeText,
} from "./server/utils.ts";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = Number(process.env.PORT) || 3000;

app.use(express.json({ limit: "10mb" }));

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

// speechMetadata and speechConfig require v1beta on @google/genai >= 3.0.0
function getTtsClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey || apiKey === "MY_GEMINI_API_KEY") {
    throw new Error("GEMINI_API_KEY_MISSING");
  }
  return new GoogleGenAI({
    apiKey,
    apiVersion: "v1beta",
    httpOptions: {
      headers: {
        "User-Agent": "aistudio-build",
      },
    },
  });
}

function extractBearerToken(req: express.Request): string | null {
  const auth = req.headers.authorization;
  if (!auth || !auth.startsWith("Bearer ")) return null;
  return auth.slice("Bearer ".length).trim();
}

interface AuthenticatedRequest extends express.Request {
  authUser?: {
    identifier: string;
    identifierType: "email" | "mobile";
  };
}

function requireAuth(req: AuthenticatedRequest, res: express.Response, next: express.NextFunction) {
  const token = extractBearerToken(req);
  if (!token) {
    return res.status(401).json({ error: "Please log in with your MindPath account to continue." });
  }
  const payload = verifyToken<{ sub?: string; identifierType?: "email" | "mobile"; purpose?: string }>(token);
  if (!payload || payload.purpose !== "session" || !payload.sub) {
    return res.status(401).json({ error: "Your session has expired. Please log in again with your password." });
  }
  req.authUser = {
    identifier: payload.sub,
    identifierType: payload.identifierType === "mobile" ? "mobile" : "email",
  };
  next();
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function generateWithFallback(
  ai: GoogleGenAI,
  contents: string,
  config: Record<string, unknown>
) {
  const attempts: Array<{ model: string; useThinking: boolean; delayMs: number }> = [
    { model: "gemini-4-hydrogen", useThinking: true, delayMs: 0 },
    { model: "gemini-4-hydrogen", useThinking: true, delayMs: 700 },
    { model: "gemini-3.1-flash-lite", useThinking: false, delayMs: 400 },
  ];

  let lastErr: unknown;
  for (const attempt of attempts) {
    if (attempt.delayMs > 0) await sleep(attempt.delayMs);
    try {
      const nextConfig = { ...config };
      if (attempt.useThinking) {
        nextConfig.thinkingConfig = { thinkingLevel: ThinkingLevel.LOW };
      } else {
        delete nextConfig.thinkingConfig;
      }
      return await ai.models.generateContent({
        model: attempt.model,
        contents,
        config: nextConfig,
      });
    } catch (err) {
      lastErr = err;
      if (!isTransientError(err)) {
        throw err;
      }
    }
  }
  throw lastErr;
}

async function chatWithFallback(
  ai: GoogleGenAI,
  history: Array<{ role: "user" | "model"; parts: Array<{ text: string }> }>,
  systemInstruction: string,
  message: string
) {
  const attempts: Array<{ model: string; useThinking: boolean; delayMs: number }> = [
    { model: "gemini-4-hydrogen", useThinking: true, delayMs: 0 },
    { model: "gemini-4-hydrogen", useThinking: true, delayMs: 700 },
    { model: "gemini-3.1-flash-lite", useThinking: false, delayMs: 400 },
  ];

  let lastErr: unknown;
  for (const attempt of attempts) {
    if (attempt.delayMs > 0) await sleep(attempt.delayMs);
    try {
      const chat = ai.chats.create({
        model: attempt.model,
        history,
        config: attempt.useThinking
          ? {
              systemInstruction,
              thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
            }
          : { systemInstruction },
      });
      return await chat.sendMessage({ message });
    } catch (err) {
      lastErr = err;
      if (!isTransientError(err)) {
        throw err;
      }
    }
  }
  throw lastErr;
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
  if (isTransientError(err)) {
    return res.status(503).json({
      error: "The AI service is experiencing temporary high demand. Please try again in a few seconds.",
    });
  }
  console.error("[MindPath API Error]:", err);
  return res.status(500).json({ error: fallbackMsg });
}

/* ---------------- AUTHENTICATION ROUTES ---------------- */

app.get("/api/auth/status", (req, res) => {
  const users = readUsers();
  const hasRegisteredAccounts = Object.keys(users).length > 0;
  const token = extractBearerToken(req);
  if (token) {
    const payload = verifyToken<{ sub?: string; identifierType?: "email" | "mobile"; purpose?: string }>(token);
    if (payload && payload.purpose === "session" && payload.sub && users[payload.sub]) {
      const user = users[payload.sub];
      return res.json({
        authenticated: true,
        hasRegisteredAccounts,
        user: {
          identifier: user.identifier,
          identifierType: user.identifierType,
          createdAt: user.createdAt,
        },
      });
    }
  }
  return res.json({ authenticated: false, hasRegisteredAccounts });
});

app.post("/api/auth/request-otp", (req, res) => {
  const rawIdentifier = sanitizeText(req.body?.identifier, 160);
  const parsed = normalizeIdentifier(rawIdentifier);
  if (!parsed) {
    return res.status(400).json({
      error: "Please enter a valid email address or mobile number (8–15 digits).",
    });
  }

  const users = readUsers();
  if (users[parsed.normalized]) {
    return res.status(409).json({
      error: "An account already exists for this email or mobile number. Please log in with your password.",
      accountExists: true,
    });
  }

  const { otp, expiresInSeconds } = createOtpForIdentifier(parsed.normalized, parsed.type);

  // Preview verification code is returned so students in sandbox preview can verify without external SMS/SMTP keys.
  return res.json({
    ok: true,
    identifier: parsed.normalized,
    identifierType: parsed.type,
    expiresInSeconds,
    previewOtp: otp,
  });
});

app.post("/api/auth/verify-otp", (req, res) => {
  const rawIdentifier = sanitizeText(req.body?.identifier, 160);
  const otp = sanitizeText(req.body?.otp, 12);
  const parsed = normalizeIdentifier(rawIdentifier);
  if (!parsed) {
    return res.status(400).json({ error: "Invalid email address or mobile number." });
  }

  const result = verifyOtpForIdentifier(parsed.normalized, otp);
  if (!result.ok) {
    return res.status(400).json({ error: result.error });
  }

  return res.json({
    ok: true,
    identifier: parsed.normalized,
    verificationToken: result.verificationToken,
  });
});

app.post("/api/auth/register", (req, res) => {
  const rawIdentifier = sanitizeText(req.body?.identifier, 160);
  const password = typeof req.body?.password === "string" ? req.body.password : "";
  const verificationToken = sanitizeText(req.body?.verificationToken, 500);

  const parsed = normalizeIdentifier(rawIdentifier);
  if (!parsed) {
    return res.status(400).json({ error: "Invalid email address or mobile number." });
  }

  const verifiedPayload = verifyToken<{
    purpose?: string;
    sub?: string;
    identifierType?: "email" | "mobile";
  }>(verificationToken);

  if (
    !verifiedPayload ||
    verifiedPayload.purpose !== "otp-verified" ||
    verifiedPayload.sub !== parsed.normalized
  ) {
    return res.status(403).json({
      error: "Please verify your OTP code first before creating a password.",
    });
  }

  const strengthError = validatePasswordStrength(password);
  if (strengthError) {
    return res.status(400).json({ error: strengthError });
  }

  const users = readUsers();
  if (users[parsed.normalized]) {
    return res.status(409).json({
      error: "This account is already registered. Please log in with your password.",
    });
  }

  const createdAt = new Date().toISOString();
  users[parsed.normalized] = {
    identifier: parsed.normalized,
    identifierType: parsed.type,
    passwordHash: hashSecret(password),
    createdAt,
  };
  writeUsers(users);

  const sessionToken = signToken(
    {
      purpose: "session",
      sub: parsed.normalized,
      identifierType: parsed.type,
    },
    7 * 24 * 60 * 60 * 1000
  );

  return res.status(201).json({
    token: sessionToken,
    user: {
      identifier: parsed.normalized,
      identifierType: parsed.type,
      createdAt,
    },
  });
});

app.post("/api/auth/login", (req, res) => {
  const rawIdentifier = sanitizeText(req.body?.identifier, 160);
  const password = typeof req.body?.password === "string" ? req.body.password : "";

  const parsed = normalizeIdentifier(rawIdentifier);
  if (!parsed || !password) {
    return res.status(400).json({
      error: "Please enter your registered mobile number or email ID and your password.",
    });
  }

  const users = readUsers();
  const user = users[parsed.normalized];
  if (!user || !verifySecret(password, user.passwordHash)) {
    return res.status(401).json({
      error: "Incorrect mobile/email or password. Please try again.",
    });
  }

  const sessionToken = signToken(
    {
      purpose: "session",
      sub: user.identifier,
      identifierType: user.identifierType,
    },
    7 * 24 * 60 * 60 * 1000
  );

  return res.json({
    token: sessionToken,
    user: {
      identifier: user.identifier,
      identifierType: user.identifierType,
      createdAt: user.createdAt,
    },
  });
});

/* ---------------- PROTECTED AI ROUTES ---------------- */

app.post("/api/quiz/suggest", requireAuth, async (req, res) => {
  try {
    const q1 = sanitizeText(req.body?.answers?.q1, 400);
    const q2 = sanitizeText(req.body?.answers?.q2, 400);
    const q3 = sanitizeText(req.body?.answers?.q3, 400);
    const q4 = sanitizeText(req.body?.answers?.q4, 400);
    const q5 = sanitizeText(req.body?.answers?.q5, 400);
    const q6 = sanitizeText(req.body?.answers?.q6, 400);
    const course = sanitizeText(req.body?.course, 200);
    const college = sanitizeText(req.body?.college, 180);
    const educationLevel = sanitizeText(req.body?.educationLevel, 100);
    const gradeOrYear = sanitizeText(req.body?.gradeOrYear, 100);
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
    const backgroundParts = [educationLevel, gradeOrYear, course, college ? `at ${college}` : ""]
      .filter(Boolean)
      .join(" · ");

    const prompt = `A student just completed a 6-question all-subjects career discovery & aptitude quiz on MindPath.
Student background: ${backgroundParts || "Not specified"}
Computed subject affinity scores: ${scoreSummary || "Balanced exploration"}
1. Favorite subjects (across all fields): ${q1 || "Still exploring"}
2. Strengths & how others ask them for help: ${q2 || "Still exploring"}
3. Kind of work that sounds interesting: ${q3 || "Still exploring"}
4. Social & community support scenario response: ${q4 || "Still exploring"}
5. Problem-solving & investigation scenario response: ${q5 || "Still exploring"}
6. Teamwork & impact leadership response: ${q6 || "Still exploring"}

Suggest 4 welcoming, distinct learning topics across relevant subjects (such as "Social Work & Community Development", "Python Web Development", "Public Health & Life Sciences", "UI/UX & Product Design", "Business & Social Entrepreneurship", "Environmental Science", "Psychology & Counseling", or other exact matches).
IMPORTANT:
- Look closely at their subject scores and social-related answers. If they scored well in Social Work & Community (e.g., 60%+ or top 2), explicitly recommend "Social Work & Community Development" (or a closely aligned social impact topic) as a top suggestion and warmly tell them why their nice score in social-related thinking points toward going through Social Work!
- Similarly honor top scores in Science, Arts/Design, Business/Policy, or Technology.
- Keep the tone calm, encouraging, and pressure-free. Explain why each topic fits their answers and score.`;

    const response = await generateWithFallback(ai, prompt, {
      systemInstruction:
        "You are MindPath, a warm, encouraging student advisor covering all academic and career subjects (social work, humanities, sciences, business, arts, and technology). Return concise, approachable suggestions in plain language.",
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
                  description: "Short note referencing their quiz score/strength in this area.",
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
    });

    const parsed = parseModelJson<{ suggestions?: unknown[] }>(response.text);
    const suggestions = Array.isArray(parsed?.suggestions) ? parsed.suggestions.slice(0, 4) : [];

    if (suggestions.length === 0) {
      return res.status(502).json({ error: "Could not generate suggestions right now. Please try again." });
    }

    return res.json({ suggestions });
  } catch (err) {
    return handleGeminiError(res, err, "Unable to generate topic suggestions right now. Please try again.");
  }
});

app.post("/api/route/generate", requireAuth, async (req, res) => {
  try {
    const topic = sanitizeText(req.body?.topic, 150);
    const course = sanitizeText(req.body?.course, 200);
    const college = sanitizeText(req.body?.college, 180);
    const educationLevel = sanitizeText(req.body?.educationLevel, 100);
    const gradeOrYear = sanitizeText(req.body?.gradeOrYear, 100);
    const q1 = sanitizeText(req.body?.quizAnswers?.q1, 300);
    const q2 = sanitizeText(req.body?.quizAnswers?.q2, 300);
    const q3 = sanitizeText(req.body?.quizAnswers?.q3, 300);

    if (!topic) {
      return res.status(400).json({ error: "Please provide a learning topic to build a route map." });
    }

    const ai = getAiClient();
    const backgroundParts = [educationLevel, gradeOrYear, course, college ? `at ${college}` : ""]
      .filter(Boolean)
      .join(" · ");

    const prompt = `Create a clear, beginner-friendly 7-step learning route exclusively for this topic: "${topic}".
Student background: ${backgroundParts || "Student exploring options"}
Optional quiz context: ${[q1, q2, q3].filter(Boolean).join(" | ") || "Direct topic choice"}

Design exactly 7 logical, progressive steps tailored specifically to "${topic}" from fundamentals to building and sharing a real starter project.
If the topic is "Python Web Development", align naturally with:
1. Python fundamentals, 2. HTML and CSS, 3. JavaScript basics, 4. Web frameworks and APIs, 5. Databases, 6. Deployment, 7. Build and showcase a project.
For each step:
- Keep description concise (1-2 clear sentences).
- Provide 3 short practical nextActions.
- Provide 2 keyTerms as strings in the exact format "Term: plain-language explanation".`;

    const response = await generateWithFallback(ai, prompt, {
      systemInstruction:
        "You are MindPath, an encouraging curriculum designer for students. Return valid JSON matching the schema with clear, concise, beginner-accessible language.",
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
                stepNumber: { type: Type.NUMBER },
                title: { type: Type.STRING },
                estimatedTime: { type: Type.STRING },
                description: { type: Type.STRING },
                nextActions: {
                  type: Type.ARRAY,
                  items: { type: Type.STRING },
                },
                keyTerms: {
                  type: Type.ARRAY,
                  items: { type: Type.STRING },
                },
              },
              required: ["stepNumber", "title", "estimatedTime", "description", "nextActions", "keyTerms"],
            },
          },
        },
        required: ["overview", "steps"],
      },
    });

    const parsed = parseModelJson<{ overview?: unknown; steps?: unknown[] }>(response.text);
    const rawSteps = Array.isArray(parsed?.steps) ? parsed.steps.slice(0, 7) : [];

    if (rawSteps.length === 0) {
      return res.status(502).json({ error: "Could not build the learning route right now. Please try again." });
    }

    const slug = topic.toLowerCase().replace(/[^a-z0-9]+/g, "-").slice(0, 32) || "custom";
    const steps = rawSteps.map((item, idx: number) => {
      const s = (typeof item === "object" && item !== null ? item : {}) as Record<string, unknown>;
      const rawTerms = Array.isArray(s.keyTerms) ? s.keyTerms : [];
      const keyTerms = rawTerms
        .map((entry) => {
          if (typeof entry === "object" && entry !== null) {
            const obj = entry as { term?: unknown; explanation?: unknown };
            return { term: String(obj.term ?? ""), explanation: String(obj.explanation ?? "") };
          }
          const str = String(entry ?? "");
          const colonIdx = str.indexOf(":");
          if (colonIdx > 0) {
            return {
              term: str.slice(0, colonIdx).trim(),
              explanation: str.slice(colonIdx + 1).trim(),
            };
          }
          return { term: str, explanation: "Key concept for this step." };
        })
        .filter((t) => t.term.length > 0)
        .slice(0, 3);

      return {
        id: `${slug}-step-${idx + 1}`,
        stepNumber: typeof s.stepNumber === "number" ? Math.round(s.stepNumber) : idx + 1,
        title: String(s.title ?? `Step ${idx + 1}`),
        estimatedTime: String(s.estimatedTime ?? "1-2 weeks"),
        description: String(s.description ?? ""),
        nextActions: Array.isArray(s.nextActions) ? s.nextActions.map(String).slice(0, 4) : [],
        keyTerms,
      };
    });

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

async function handleBotChat(req: express.Request, res: express.Response) {
  try {
    const message = sanitizeText(req.body?.message, 2000);
    if (!message) {
      return res.status(400).json({ error: "Please enter or speak a question for MindPath Bot." });
    }

    const history = normalizeAlternatingHistory(req.body?.history);

    const ctx = req.body?.context ?? {};
    const studentName = sanitizeText(ctx.name, 80) || "Babu";
    const college = sanitizeText(ctx.college, 180) || "Not specified yet";
    const educationLevel = sanitizeText(ctx.educationLevel, 100) || "Not specified yet";
    const gradeOrYear = sanitizeText(ctx.gradeOrYear, 100) || "Not specified yet";
    const course = sanitizeText(ctx.course, 160) || "Not specified yet";
    const topic = sanitizeText(ctx.topic, 150) || "Exploring options";
    const completedSteps = Array.isArray(ctx.completedSteps)
      ? ctx.completedSteps.map((s: unknown) => sanitizeText(s, 100)).filter(Boolean)
      : [];
    const routeSteps = Array.isArray(ctx.routeSteps)
      ? ctx.routeSteps.map((s: unknown) => sanitizeText(s, 100)).filter(Boolean)
      : [];
    const quizAnswers = ctx.quizAnswers ?? {};

    const systemInstruction = `You are MindPath Bot — a warm, calm, supportive guide helping a student named ${studentName}.

Student Context:
- Name: ${studentName}
- School / College: ${college}
- Education stage: ${educationLevel}
- Grade / Year: ${gradeOrYear}
- Course / Stream / Major: ${course}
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
    const response = await chatWithFallback(ai, history, systemInstruction, message);
    const reply = response.text?.trim();

    if (!reply) {
      return res.status(502).json({ error: "MindPath Bot returned an empty response. Please try asking again." });
    }

    return res.json({ reply });
  } catch (err) {
    return handleGeminiError(res, err, "MindPath Bot is temporarily unavailable. Please try again in a moment.");
  }
}

app.post("/api/bot/chat", requireAuth, handleBotChat);
app.post("/api/mentor/chat", requireAuth, handleBotChat);

app.post("/api/bot/transcribe", requireAuth, async (req, res) => {
  try {
    const audioBase64 = typeof req.body?.audioBase64 === "string" ? req.body.audioBase64.trim() : "";
    const mimeType = sanitizeText(req.body?.mimeType, 60) || "audio/webm";
    const allowedMimes = ["audio/webm", "audio/mp4", "audio/mpeg", "audio/mp3", "audio/wav", "audio/ogg"];
    const baseMime = mimeType.split(";")[0].trim().toLowerCase();
    const safeMime = allowedMimes.includes(baseMime) ? baseMime : "audio/webm";

    if (!audioBase64 || audioBase64.length > 8_000_000) {
      return res.status(400).json({ error: "Please record a clear voice message before sending." });
    }

    const ai = getAiClient();
    const response = await ai.models.generateContent({
      model: "gemini-3.5-transcribe",
      contents: {
        parts: [
          {
            inlineData: {
              mimeType: safeMime,
              data: audioBase64,
            },
          },
          { text: "Transcribe this student voice message accurately into clean plain text." },
        ],
      },
    });

    const transcript = response.text?.trim() ?? "";
    if (!transcript) {
      return res.status(422).json({ error: "Could not catch any words in that recording. Please try speaking clearly or typing." });
    }

    return res.json({ transcript });
  } catch (err) {
    return handleGeminiError(res, err, "Unable to transcribe voice message right now.");
  }
});

app.post("/api/bot/tts", requireAuth, async (req, res) => {
  try {
    const text = sanitizeText(req.body?.text, 1200);
    if (!text) {
      return res.status(400).json({ error: "No text provided for voice playback." });
    }

    const ttsAi = getTtsClient();
    const response = await ttsAi.models.generateContent({
      model: "gemini-3.8-flash-lite-tts",
      contents: [
        {
          role: "user",
          parts: [
            {
              text,
              speechMetadata: {
                style: "Warm, calm, encouraging student mentor",
              },
            },
          ],
        },
      ],
      config: {
        responseModalities: ["AUDIO"],
        speechConfig: {
          voiceConfig: {
            prebuiltVoiceConfig: { voiceName: "Kore" },
          },
        },
      },
    });

    const audioBase64 = response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
    if (!audioBase64) {
      return res.status(502).json({ error: "Voice audio unavailable right now." });
    }

    return res.json({ audioBase64, mimeType: "audio/wav" });
  } catch (err) {
    return handleGeminiError(res, err, "Unable to generate voice audio right now.");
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
    console.log(`MindPath server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
