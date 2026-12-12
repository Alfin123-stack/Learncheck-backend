import Joi from "joi";

export const baseId = Joi.alternatives()
  .try(
    Joi.number().integer().positive(),
    Joi.string()
      .trim()
      .pattern(/^[A-Za-z0-9_-]{1,64}$/)
  )
  .required()
  .messages({
    "any.required": "ID wajib diisi",
    "alternatives.match":
      "ID harus angka atau teks aman (huruf, angka, _ dan -, maksimal 64 karakter)",
  });

export const level = Joi.number().integer().valid(1, 2, 3, 4).required().messages({
  "any.required": "level is required",
  "any.only": "level must be 1, 2, 3, or 4 (latihan)",
});

export const slug = Joi.string()
  .trim()
  .pattern(/^[A-Za-z0-9_-]{1,64}$/)
  .required();
