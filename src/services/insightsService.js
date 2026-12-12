import { redis, safeRedis } from "../utils/redis.js";
import { buildInsights, updateMastery } from "../utils/quiz/insights.js";
import { listEntries } from "./historyService.js";

const masteryKey = (userId, tutorialId) => `quiz_mastery:${userId}:${tutorialId}`;
const reflectionKey = (userId, tutorialId) =>
  `quiz_reflection:${userId}:${tutorialId}`;

export const getMastery = async (userId, tutorialId) =>
  (await safeRedis((r) => r.get(masteryKey(userId, tutorialId)), {})) || {};

// `weight` < 1 untuk latihan: penguasaan bergeser lebih pelan dibanding kuis biasa.
export const recordAttempt = async (userId, tutorialId, stats, weight = 1) => {
  await safeRedis(async (r) => {
    const current = (await r.get(masteryKey(userId, tutorialId))) || {};
    await r.set(masteryKey(userId, tutorialId), updateMastery(current, stats, { weight }));
  });
};

export const clearMastery = async (userId, tutorialId) => {
  await safeRedis((r) => r.del(masteryKey(userId, tutorialId)));
};

export const saveReflection = async ({ userId, tutorialId, ...entry }) => {
  const record = { ...entry, createdAt: new Date().toISOString() };
  await redis.lpush(reflectionKey(userId, tutorialId), record);
  await redis.ltrim(reflectionKey(userId, tutorialId), 0, 49);
  return record;
};

export const getInsights = async (userId, tutorialId) => {
  const [mastery, history, reflections] = await Promise.all([
    safeRedis((r) => r.get(masteryKey(userId, tutorialId)), {}),
    safeRedis(() => listEntries(userId, tutorialId), []),
    safeRedis((r) => r.lrange(reflectionKey(userId, tutorialId), 0, 0), []),
  ]);

  return {
    ...buildInsights(mastery || {}, history),
    latestReflection: Array.isArray(reflections) ? reflections[0] || null : null,
  };
};
