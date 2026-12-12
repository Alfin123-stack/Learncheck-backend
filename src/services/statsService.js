import { redis, safeRedis } from "../utils/redis.js";
import { evaluateStats, REPORT_THRESHOLD, shouldAutoRetire, buildStatDeltas } from "../utils/quiz/stats.js";
import { getRawBank, getRetired, restoreQuestion, retireQuestion } from "./quizBankService.js";

const statKey = (tutorialId, id) => `quiz_stats:${tutorialId}:${id}`;
const reportKey = (tutorialId, id) => `quiz_reports:${tutorialId}:${id}`;

/** Mencatat statistik soal dari satu riwayat; soal dengan kunci mencurigakan dikeluarkan dari bank. */
export const recordQuestionStats = async (entry) => {
  const deltas = buildStatDeltas(entry.quizData, entry.userAnswers);
  const byId = new Map((entry.quizData || []).map((q) => [q.id, q]));

  for (const { id, fields } of deltas) {
    await safeRedis(async (r) => {
      for (const [field, n] of Object.entries(fields)) {
        await r.hincrby(statKey(entry.tutorialId, id), field, n);
      }
      const stats = await r.hgetall(statKey(entry.tutorialId, id));
      const verdict = evaluateStats(stats, byId.get(id)?.correctAnswers || []);
      if (shouldAutoRetire(verdict.flags)) await retireQuestion(entry.tutorialId, id);
    });
  }
};

/** Laporan dari pengguna. Tiga pelapor berbeda membuat soal masuk karantina. */
export const reportQuestion = async ({ tutorialId, questionId, userId, reason }) => {
  const key = reportKey(tutorialId, questionId);
  await redis.sadd(key, `${userId}:${reason}`);
  await redis.expire(key, 60 * 60 * 24 * 90);

  const members = (await redis.smembers(key)) || [];
  const reporters = new Set(members.map((m) => String(m).split(":")[0]));
  const quarantined = reporters.size >= REPORT_THRESHOLD;
  if (quarantined) await retireQuestion(tutorialId, questionId);

  return { reports: reporters.size, quarantined };
};

export const listQuestionsForAdmin = async ({ tutorialId, version, onlyFlagged = false }) => {
  const retired = await getRetired(tutorialId);
  const rows = [];

  for (const level of [1, 2, 3]) {
    const bank = await getRawBank(tutorialId, level, version);
    for (const q of bank) {
      const [stats, reporters] = await Promise.all([
        safeRedis((r) => r.hgetall(statKey(tutorialId, q.id)), null),
        safeRedis((r) => r.smembers(reportKey(tutorialId, q.id)), []),
      ]);
      const correct = Object.entries(q.options || {}).filter(([, o]) => o.isCorrect).map(([k]) => k);
      const verdict = evaluateStats(stats, correct);
      const reports = new Set((reporters || []).map((m) => String(m).split(":")[0])).size;
      const flagged = verdict.flags.length > 0 || reports > 0 || retired.has(q.id);

      if (onlyFlagged && !flagged) continue;
      rows.push({
        id: q.id,
        level,
        concept: q.concept,
        question: q.question,
        retired: retired.has(q.id),
        reports,
        ...verdict,
      });
    }
  }
  return rows;
};

export { retireQuestion, restoreQuestion };
