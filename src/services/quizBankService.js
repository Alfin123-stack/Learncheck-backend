import { safeRedis } from "../utils/redis.js";
import { mergeIntoBank } from "../utils/quiz/quizBankLogic.js";

const BANK_TTL = 60 * 60 * 24 * 7;
const SEEN_TTL = 60 * 60 * 24 * 30;
const SEEN_MAX = 100;

// `version` (hash isi materi) membuat soal lama tidak dipakai lagi setelah materi diedit.
const bankKey = (tutorialId, level, version) =>
  `quiz_bank:${tutorialId}:${level}${version ? `:${version}` : ""}`;
const seenKey = (userId, tutorialId, level) =>
  `quiz_seen:${userId}:${tutorialId}:${level}`;
const retiredKey = (tutorialId) => `quiz_retired:${tutorialId}`;

export const getRetired = async (tutorialId) => {
  const ids = await safeRedis((r) => r.smembers(retiredKey(tutorialId)), []);
  return new Set(Array.isArray(ids) ? ids : []);
};

export const retireQuestion = (tutorialId, id) =>
  safeRedis((r) => r.sadd(retiredKey(tutorialId), id));

export const restoreQuestion = (tutorialId, id) =>
  safeRedis((r) => r.srem(retiredKey(tutorialId), id));

export const getRawBank = async (tutorialId, level, version) => {
  const bank = await safeRedis((r) => r.get(bankKey(tutorialId, level, version)));
  return Array.isArray(bank) ? bank : [];
};

/** Bank tanpa soal yang sudah dikeluarkan (karantina atau kunci mencurigakan). */
export const getBank = async (tutorialId, level, version) => {
  const [bank, retired] = await Promise.all([
    getRawBank(tutorialId, level, version),
    getRetired(tutorialId),
  ]);
  return bank.filter((q) => !retired.has(q.id));
};

export const addToBank = async (tutorialId, level, questions, version) => {
  const bank = await getBank(tutorialId, level, version);
  const merged = mergeIntoBank(bank, questions);
  await safeRedis((r) =>
    r.set(bankKey(tutorialId, level, version), merged, { ex: BANK_TTL })
  );
  return merged;
};

export const getSeen = async (userId, tutorialId, level) => {
  const ids = await safeRedis((r) => r.get(seenKey(userId, tutorialId, level)));
  return new Set(Array.isArray(ids) ? ids : []);
};

export const markSeen = async (userId, tutorialId, level, questions) => {
  const seen = await getSeen(userId, tutorialId, level);
  const next = [...questions.map((q) => q.id), ...seen].slice(0, SEEN_MAX);
  await safeRedis((r) =>
    r.set(seenKey(userId, tutorialId, level), [...new Set(next)], {
      ex: SEEN_TTL,
    })
  );
};
