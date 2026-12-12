import dotenv from "dotenv";
import { fileURLToPath } from "node:url";

dotenv.config();

const csv = (value, fallback = []) =>
  value
    ? value
        .split(",")
        .map((v) => v.trim())
        .filter(Boolean)
    : fallback;

const num = (value, fallback) => {
  const n = Number(value);
  return Number.isFinite(n) && n > 0 ? n : fallback;
};

export const env = {
  nodeEnv: process.env.NODE_ENV || "development",
  port: num(process.env.PORT, 3000),
  // "local" = materi dari file Markdown di content/, "lms" = API mock LMS Dicoding.
  contentProvider: (process.env.CONTENT_PROVIDER || "local").toLowerCase(),
  contentDir:
    process.env.CONTENT_DIR || fileURLToPath(new URL("../../content/", import.meta.url)),
  quizJudge: ["on", "true", "1"].includes(String(process.env.QUIZ_JUDGE || "").toLowerCase()),
  askDailyQuota: num(process.env.ASK_DAILY_QUOTA, 30),
  externalApiBase: (process.env.EXTERNAL_API_BASE || "").replace(/\/$/, ""),
  adminApiKey: process.env.ADMIN_API_KEY || "",
  allowedOrigins: [
    "http://localhost:5173",
    "http://localhost:4173",
    "https://front-end-dc-02-j6lx.vercel.app",
    "https://front-end-dc-02.vercel.app",
    ...csv(process.env.ALLOWED_ORIGINS),
  ],
  rateLimit: {
    generate: num(process.env.RATE_LIMIT_GENERATE, 20),
    hint: num(process.env.RATE_LIMIT_HINT, 30),
    summary: num(process.env.RATE_LIMIT_SUMMARY, 10),
    ask: num(process.env.RATE_LIMIT_ASK, 20),
    custom: num(process.env.RATE_LIMIT_CUSTOM, 3),
    report: num(process.env.RATE_LIMIT_REPORT, 20),
  },
  llm: {
    // Urutan provider. Gemini dipakai dulu, Groq menjadi cadangan.
    providerOrder: csv(process.env.LLM_PROVIDER_ORDER, ["gemini", "groq"]),
    timeoutMs: num(process.env.LLM_TIMEOUT_MS, 30000),
    // Batas total seluruh percobaan (semua provider) dalam satu request.
    totalBudgetMs: num(process.env.LLM_TOTAL_BUDGET_MS, 55000),
    attemptsPerModel: num(process.env.LLM_ATTEMPTS_PER_MODEL, 2),
    gemini: {
      apiKey: process.env.GEMINI_API_KEY || "",
      models: csv(process.env.GEMINI_MODELS, [
        "gemini-3.8-flash",
        "gemini-3.5-flash-lite",
      ]),
    },
    groq: {
      apiKey: process.env.GROQ_API_KEY || "",
      baseUrl: (
        process.env.GROQ_BASE_URL || "https://api.groq.com/openai/v1"
      ).replace(/\/$/, ""),
      models: csv(process.env.GROQ_MODELS, [
        "openai/gpt-oss-120b",
        "openai/gpt-oss-20b",
      ]),
    },
  },
};
