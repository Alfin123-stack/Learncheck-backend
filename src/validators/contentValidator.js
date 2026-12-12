import Joi from "joi";
import { baseId, slug } from "./common.js";

export const courseParamsSchema = Joi.object({ course: slug });
export const materialParamsSchema = Joi.object({ slug });

export const customMaterialSchema = Joi.object({
  userId: baseId,
  title: Joi.string().trim().max(80).allow("").optional(),
  text: Joi.string().min(600).max(12000).required().messages({
    "string.min": "Catatan minimal 600 karakter agar bisa dibuat soal.",
    "string.max": "Catatan maksimal 12.000 karakter.",
  }),
});
