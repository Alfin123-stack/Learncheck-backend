import Joi from "joi";
import { baseId, level } from "./common.js";

export const generateQuizSchema = Joi.object({
  tutorialId: baseId,
  level,
  userId: baseId.optional(),
});

export const getTutorialHeadingSchema = Joi.object({
  tutorialId: baseId,
});
