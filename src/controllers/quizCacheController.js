import { redis } from "../utils/redis.js";
import { parseIds, progressKey, quizKey, toBool } from "../utils/helper.js";

const CACHE_TTL = 60 * 60 * 24 * 7;
// Sama dengan cache soal agar progress tidak bertahan lebih lama dari soalnya.
const PROGRESS_TTL = CACHE_TTL;

const invalidIds = (res) =>
  res.status(400).json({
    success: false,
    status: "error",
    message: "tutorialId, userId, dan level wajib dan harus valid",
  });

export const saveQuizCache = async (req, res) => {
  const parsed = parseIds(req.body.tutorialId, req.body.userId, req.body.level);
  if (!parsed) return invalidIds(res);

  const { tID, uID, lvl } = parsed;
  await redis.set(quizKey(uID, tID, lvl), req.body.quiz, { ex: CACHE_TTL });

  return res.json({ success: true, message: "Quiz cache saved" });
};

export const saveProgress = async (req, res) => {
  const parsed = parseIds(req.body.tutorialId, req.body.userId, req.body.level);
  if (!parsed) return invalidIds(res);

  const { tID, uID, lvl } = parsed;
  await redis.set(progressKey(uID, tID, lvl), req.body.progress, {
    ex: PROGRESS_TTL,
  });
  // Aktivitas memperpanjang umur cache soal yang sedang dikerjakan.
  await redis.expire(quizKey(uID, tID, lvl), CACHE_TTL);

  return res.json({ success: true, message: "Progress saved" });
};

export const getProgress = async (req, res) => {
  const parsed = parseIds(req.query.tutorialId, req.query.userId, req.query.level);
  if (!parsed) return invalidIds(res);

  const { tID, uID, lvl } = parsed;
  const progress = await redis.get(progressKey(uID, tID, lvl));

  return res.json({ success: true, progress: progress ?? null });
};

export const getQuizCache = async (req, res) => {
  const parsed = parseIds(req.query.tutorialId, req.query.userId, req.query.level);
  if (!parsed) return invalidIds(res);

  const { tID, uID, lvl } = parsed;
  const data = await redis.get(quizKey(uID, tID, lvl));

  return res.json({ success: true, quizCache: data ?? null });
};

export const clearQuizCache = async (req, res) => {
  const parsed = parseIds(req.query.tutorialId, req.query.userId, req.query.level);
  if (!parsed) return invalidIds(res);

  const { tID, uID, lvl } = parsed;
  const deleted = [];

  if (toBool(req.query.cache ?? "true")) {
    const key = quizKey(uID, tID, lvl);
    await redis.del(key);
    deleted.push(key);
  }

  if (toBool(req.query.progress ?? "true")) {
    const key = progressKey(uID, tID, lvl);
    await redis.del(key);
    deleted.push(key);
  }

  return res.json({
    success: true,
    message: "Cache & progress berhasil dihapus",
    deleted,
  });
};

// Hanya dapat diakses dengan header x-admin-key (lihat requireAdmin).
export const clearAllCache = async (req, res) => {
  await redis.flushdb();

  return res.status(200).json({
    success: true,
    message: "Semua data Redis berhasil dihapus",
  });
};
