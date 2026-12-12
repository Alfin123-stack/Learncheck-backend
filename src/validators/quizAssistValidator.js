import Joi from "joi";
import { baseId, level } from "./common.js";

export const hintSchema = Joi.object({
  tutorialId: baseId,
  question: Joi.string().trim().min(5).max(1000).required(),
  options: Joi.array().items(Joi.string().trim().min(1).max(500)).min(2).max(6).required(),
  concept: Joi.string().trim().max(200).allow("").optional(),
  hintLevel: Joi.number().integer().valid(1, 2).default(1),
});

export const summarySchema = Joi.object({
  tutorialId: baseId,
  concepts: Joi.array().items(Joi.string().trim().min(1).max(200)).max(5).default([]),
});

export const reflectionSchema = Joi.object({
  tutorialId: baseId,
  userId: baseId,
  level,
  rating: Joi.number().integer().min(1).max(5).required(),
  historyId: Joi.alternatives().try(Joi.number(), Joi.string()).optional(),
});

export const insightsQuerySchema = Joi.object({
  userId: baseId,
  tutorialId: baseId,
});

export const askSchema = Joi.object({
  tutorialId: baseId,
  userId: baseId,
  questionId: Joi.string().trim().pattern(/^[A-Za-z0-9_-]{1,64}$/).required(),
  question: Joi.string().trim().max(1000).allow("").default(""),
  concept: Joi.string().trim().max(200).allow("").default(""),
  userQuestion: Joi.string().trim().min(3).max(300).required(),
  history: Joi.array()
    .items(
      Joi.object({
        role: Joi.string().valid("user", "assistant").required(),
        text: Joi.string().trim().max(900).required(),
      })
    )
    .max(4)
    .default([]),
});

export const reportSchema = Joi.object({
  tutorialId: baseId,
  userId: baseId,
  questionId: Joi.string().trim().pattern(/^[a-f0-9]{12}$/).required(),
  reason: Joi.string().valid("jawaban_salah", "ambigu", "di_luar_materi").required(),
});

export const dueQuerySchema = Joi.object({ userId: baseId });

export const adminQuestionsQuerySchema = Joi.object({
  tutorialId: baseId,
  // Menerima flagged=1 maupun flagged=true (dokumentasi memakai 1).
  flagged: Joi.boolean().truthy("1").falsy("0").default(false),
});

export const adminQuestionParamsSchema = Joi.object({
  id: Joi.string().trim().pattern(/^[a-f0-9]{12}$/).required(),
});

export const adminQuestionBodySchema = Joi.object({ tutorialId: baseId });
