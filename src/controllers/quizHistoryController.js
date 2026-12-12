import {
  clearEntries,
  listEntries,
  saveEntry,
} from "../services/historyService.js";
import { clearMastery, recordAttempt } from "../services/insightsService.js";
import { recordReview } from "../services/reviewService.js";
import { recordQuestionStats } from "../services/statsService.js";
import { buildHistoryEntry } from "../utils/quiz/historyEntry.js";
import { PRACTICE_LEVEL } from "../utils/quiz/practice.js";

export const getHistory = async (req, res) => {
  const { userId, tutorialId } = req.query;
  const history = await listEntries(userId, tutorialId);

  return res.json({ success: true, history });
};

export const saveHistory = async (req, res) => {
  const entry = buildHistoryEntry(req.body);

  await saveEntry(entry);
  if (entry.conceptStats.length) {
    const weight = Number(entry.level) === PRACTICE_LEVEL ? 0.5 : 1;
    await recordAttempt(entry.userId, entry.tutorialId, entry.conceptStats, weight);
    await recordReview(entry.userId, entry.tutorialId, entry.conceptStats);
  }
  // Statistik soal tidak boleh menggagalkan penyimpanan riwayat.
  await recordQuestionStats(entry).catch((err) =>
    console.warn("Statistik soal dilewati:", err.message)
  );

  return res.json({ success: true, message: "History saved", entry });
};

export const clearHistory = async (req, res) => {
  const { userId, tutorialId } = req.query;

  await clearEntries(userId, tutorialId);
  if (tutorialId != null) await clearMastery(userId, tutorialId);

  return res.json({
    success: true,
    message: tutorialId != null ? "History tutorial dihapus" : "Semua history user dihapus",
  });
};
