import express from "express";
import {
  getCourseBySlug,
  getCourses,
  getMaterialBySlug,
  postCustomMaterial,
} from "../controllers/contentController.js";
import { rateLimit } from "../middlewares/rateLimit.js";
import { validateBody, validateParams } from "../middlewares/validate.js";
import { env } from "../config/env.js";
import {
  courseParamsSchema,
  customMaterialSchema,
  materialParamsSchema,
} from "../validators/contentValidator.js";

const router = express.Router();

// Catatan jadi kuis: batas ketat (per jam) karena paling rentan disalahgunakan.
const limitCustom = rateLimit({ name: "custom", limit: env.rateLimit.custom, windowSec: 3600 });

router.get("/courses", getCourses);
router.get("/courses/:course", validateParams(courseParamsSchema), getCourseBySlug);
router.get("/materials/:slug", validateParams(materialParamsSchema), getMaterialBySlug);
router.post("/materials/custom", limitCustom, validateBody(customMaterialSchema), postCustomMaterial);

export default router;
