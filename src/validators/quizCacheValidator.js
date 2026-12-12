import Joi from "joi";
import { baseId, level } from "./common.js";

export const saveProgressSchema = Joi.object({
  tutorialId: baseId,
  userId: baseId,
  level,
  progress: Joi.object().required().messages({
    "any.required": "progress wajib diisi",
  }),
});

export const getProgressSchema = Joi.object({
  tutorialId: baseId,
  userId: baseId,
  level,
});

export const clearQuizCacheSchema = Joi.object({
  tutorialId: baseId,
  userId: baseId,
  level,
  cache: Joi.boolean().optional(),
  progress: Joi.boolean().optional(),
});

export const saveQuizCacheSchema = Joi.object({
  tutorialId: baseId,
  userId: baseId,
  level,
  quiz: Joi.object({
    tutorial: Joi.object().unknown(true).allow(null),
    meta: Joi.object().unknown(true).allow(null),
    quizData: Joi.array().items(Joi.object().unknown(true)).min(1).max(30).required(),
  }).required(),
});
