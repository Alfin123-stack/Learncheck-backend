import express from "express";

import { generateQuiz, getTutorialHeading } from "../controllers/quizController.js";
import {
  clearAllCache,
  clearQuizCache,
  getProgress,
  getQuizCache,
  saveProgress,
  saveQuizCache,
} from "../controllers/quizCacheController.js";
import {
  clearHistory,
  getHistory,
  saveHistory,
} from "../controllers/quizHistoryController.js";
import {
  adminListQuestions,
  adminRestore,
  adminRetire,
  askQuestion,
  getDue,
  getHint,
  getQuizInsights,
  getSummary,
  postReflection,
  postReport,
} from "../controllers/quizAssistController.js";

import { validateBody, validateParams, validateQuery } from "../middlewares/validate.js";
import { env } from "../config/env.js";
import { rateLimit } from "../middlewares/rateLimit.js";
import requireAdmin from "../middlewares/requireAdmin.js";

import { generateQuizSchema, getTutorialHeadingSchema } from "../validators/quizValidator.js";
import {
  clearQuizCacheSchema,
  getProgressSchema,
  saveProgressSchema,
  saveQuizCacheSchema,
} from "../validators/quizCacheValidator.js";
import { historyQuerySchema, saveHistorySchema } from "../validators/quizHistoryValidator.js";
import {
  adminQuestionBodySchema,
  adminQuestionParamsSchema,
  adminQuestionsQuerySchema,
  askSchema,
  dueQuerySchema,
  hintSchema,
  insightsQuerySchema,
  reflectionSchema,
  reportSchema,
  summarySchema,
} from "../validators/quizAssistValidator.js";

const router = express.Router();

const limitGenerate = rateLimit({ name: "generate", limit: env.rateLimit.generate, windowSec: 60 });
const limitHint = rateLimit({ name: "hint", limit: env.rateLimit.hint, windowSec: 60 });
const limitAsk = rateLimit({ name: "ask", limit: env.rateLimit.ask, windowSec: 60 });
const limitReport = rateLimit({ name: "report", limit: env.rateLimit.report, windowSec: 60 });
const limitSummary = rateLimit({ name: "summary", limit: env.rateLimit.summary, windowSec: 60 });

// Generate & bantuan AI
router.post("/quiz/generate", limitGenerate, validateBody(generateQuizSchema), generateQuiz);
router.post("/quiz/hint", limitHint, validateBody(hintSchema), getHint);
router.post("/quiz/summary", limitSummary, validateBody(summarySchema), getSummary);

// Tutorial
router.get("/tutorial/heading", validateQuery(getTutorialHeadingSchema), getTutorialHeading);

// Progress
router.post("/quiz/progress", validateBody(saveProgressSchema), saveProgress);
router.get("/quiz/progress", validateQuery(getProgressSchema), getProgress);

// Cache
router.get("/quiz/cache", validateQuery(getProgressSchema), getQuizCache);
router.post("/quiz/cache", validateBody(saveQuizCacheSchema), saveQuizCache);
router.delete("/quiz/clear", validateQuery(clearQuizCacheSchema), clearQuizCache);

// History, insight, dan refleksi (per user)
router.get("/quiz/history", validateQuery(historyQuerySchema), getHistory);
router.post("/quiz/history", validateBody(saveHistorySchema), saveHistory);
router.delete("/quiz/history/clear", validateQuery(historyQuerySchema), clearHistory);
router.get("/quiz/insights", validateQuery(insightsQuerySchema), getQuizInsights);
router.post("/quiz/reflection", validateBody(reflectionSchema), postReflection);

// Tanya AI, laporan soal, pengulangan berjarak
router.post("/quiz/ask", limitAsk, validateBody(askSchema), askQuestion);
router.post("/quiz/report", limitReport, validateBody(reportSchema), postReport);
router.get("/review/due", validateQuery(dueQuerySchema), getDue);

// Admin
router.delete("/quiz/cache/clear-all", requireAdmin, clearAllCache);
router.get("/admin/questions", requireAdmin, validateQuery(adminQuestionsQuerySchema), adminListQuestions);
router.post(
  "/admin/questions/:id/retire",
  requireAdmin,
  validateParams(adminQuestionParamsSchema),
  validateBody(adminQuestionBodySchema),
  adminRetire
);
router.post(
  "/admin/questions/:id/restore",
  requireAdmin,
  validateParams(adminQuestionParamsSchema),
  validateBody(adminQuestionBodySchema),
  adminRestore
);

export default router;
