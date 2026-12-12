import Joi from "joi";
import { baseId, level } from "./common.js";

export const historyQuerySchema = Joi.object({
  userId: baseId,
  tutorialId: baseId.optional(),
});

export const saveHistorySchema = Joi.object({
  id: Joi.alternatives().try(Joi.number(), Joi.string()).optional(),
  tutorialId: baseId,
  userId: baseId,
  level,
  score: Joi.number().min(0).max(100).required(),
  totalQuestions: Joi.number().integer().min(1).max(50).required(),
  percentage: Joi.number().optional(),
  quizData: Joi.array().items(Joi.object().unknown(true)).max(30).optional(),
  userAnswers: Joi.array()
    .items(Joi.array().items(Joi.string()).allow(null))
    .sparse()
    .max(30)
    .optional(),
  timestamp: Joi.string().optional(),
  createdAt: Joi.string().optional(),
});
