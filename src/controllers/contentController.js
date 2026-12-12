import { createCustomMaterial } from "../services/content/customMaterialService.js";
import { getCourse, getMaterial, listCourses } from "../services/content/contentLibrary.js";
import { HttpError } from "../utils/httpError.js";

export const getCourses = (req, res) => res.json({ success: true, courses: listCourses() });

export const getCourseBySlug = (req, res) => {
  const course = getCourse(req.params.course);
  if (!course) throw new HttpError(404, "Kelas tidak ditemukan.");
  return res.json({ success: true, course });
};

export const getMaterialBySlug = (req, res) => {
  const material = getMaterial(req.params.slug);
  if (!material) throw new HttpError(404, "Materi tidak ditemukan.");
  return res.json({ success: true, material });
};

export const postCustomMaterial = async (req, res) => {
  const result = await createCustomMaterial({
    ownerId: req.body.userId,
    title: req.body.title,
    text: req.body.text,
  });
  return res.status(201).json({ success: true, ...result });
};
