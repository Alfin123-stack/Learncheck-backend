import { safeRedis } from "../utils/redis.js";
import { applyAttempt, dueConcepts } from "../utils/quiz/spaced.js";

const srsKey = (userId) => `quiz_srs:${userId}`;
const logKey = (userId) => `quiz_reviewlog:${userId}`;
const SRS_TTL = 60 * 60 * 24 * 180;

/**
 * Menyimpan hasil per konsep ke jadwal ulasan. Log ulasan disimpan sejak awal
 * (konsep, waktu, hasil) agar nanti bisa pindah ke algoritma yang lebih canggih (mis. FSRS).
 */
export const recordReview = async (userId, tutorialId, conceptStats = [], now = new Date()) => {
  if (!conceptStats.length) return;

  await safeRedis(async (r) => {
    const current = (await r.get(srsKey(userId))) || {};
    await r.set(srsKey(userId), applyAttempt(current, tutorialId, conceptStats, now), {
      ex: SRS_TTL,
    });

    for (const s of conceptStats.filter((c) => c.total)) {
      await r.lpush(logKey(userId), {
        tutorialId: String(tutorialId),
        concept: s.concept,
        ratio: Math.round((s.earned / s.total) * 100) / 100,
        at: now.toISOString(),
      });
    }
    await r.ltrim(logKey(userId), 0, 499);
  });
};

export const getDueConcepts = async (userId, opts = {}) => {
  const map = await safeRedis((r) => r.get(srsKey(userId)), {});
  return dueConcepts(map || {}, new Date(), opts);
};
