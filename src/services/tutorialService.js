import axios from "axios";
import { env } from "../config/env.js";
import { HttpError } from "../utils/httpError.js";
import { safeRedis } from "../utils/redis.js";
import { getMaterial } from "./content/contentLibrary.js";
import { getCustomMaterial, isCustomId } from "./content/customMaterialService.js";

const TTL_SECONDS = 60 * 60;
const cacheKey = (id) => `tutorial:${id}`;

let api = null;
const getApi = () => {
  if (!env.externalApiBase) {
    throw new HttpError(503, "EXTERNAL_API_BASE belum dikonfigurasi di server.");
  }
  api ??= axios.create({ baseURL: env.externalApiBase, timeout: 10000 });
  return api;
};

const fetchFromLms = async (tutorialId) => {
  const cached = await safeRedis((r) => r.get(cacheKey(tutorialId)));
  if (cached?.content) return cached;

  try {
    const { data } = await getApi().get(`/api/tutorials/${tutorialId}`);
    const tutorial = data?.data;

    if (!tutorial) throw new HttpError(502, "Format respons API tutorial tidak valid.");

    const result = { ...tutorial, format: "html" };
    await safeRedis((r) => r.set(cacheKey(tutorialId), result, { ex: TTL_SECONDS }));
    return result;
  } catch (err) {
    if (err instanceof HttpError) throw err;
    if (err.response?.status === 404) throw new HttpError(404, "Tutorial not found");
    throw new HttpError(503, "Gagal mengambil materi dari server tutorial.");
  }
};

/**
 * Satu pintu untuk mengambil materi. Hasil selalu berbentuk
 * { title, content, format: "markdown" | "html", version? }.
 * Layanan kuis dan bantuan AI tidak perlu tahu dari mana materi berasal.
 */
export const fetchTutorialById = async (tutorialId) => {
  if (!tutorialId) throw new HttpError(400, "tutorialId is required");

  if (isCustomId(tutorialId)) return getCustomMaterial(tutorialId);

  if (env.contentProvider === "local") {
    const m = getMaterial(String(tutorialId));
    if (!m) throw new HttpError(404, "Tutorial not found");
    return { title: m.title, content: m.content, format: "markdown", version: m.version };
  }

  return fetchFromLms(tutorialId);
};
