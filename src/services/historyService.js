import { redis } from "../utils/redis.js";

const MAX_ENTRIES = 100;
const key = (userId) => `quiz_history:${userId}`;

const onlyObjects = (list) =>
  (Array.isArray(list) ? list : []).filter((e) => e && typeof e === "object");

export const saveEntry = async (entry) => {
  await redis.lpush(key(entry.userId), entry);
  await redis.ltrim(key(entry.userId), 0, MAX_ENTRIES - 1);
};

export const listEntries = async (userId, tutorialId) => {
  const list = onlyObjects(await redis.lrange(key(userId), 0, -1));
  if (tutorialId == null) return list;
  return list.filter((e) => String(e.tutorialId) === String(tutorialId));
};

export const clearEntries = async (userId, tutorialId) => {
  if (tutorialId == null) {
    await redis.del(key(userId));
    return;
  }

  const all = onlyObjects(await redis.lrange(key(userId), 0, -1));
  const kept = all.filter((e) => String(e.tutorialId) !== String(tutorialId));

  await redis.del(key(userId));
  if (kept.length) await redis.rpush(key(userId), ...kept);
};
