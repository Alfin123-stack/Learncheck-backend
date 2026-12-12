import { scoreQuestion } from "./scoring.js";

const ID = /^[a-f0-9]{12}$/;
const KEY = /^[A-E]$/;

/** Kenaikan penghitung per soal dari satu percobaan. */
export const buildStatDeltas = (quizData = [], userAnswers = []) =>
  quizData
    .map((q, i) => {
      if (!q || !ID.test(String(q.id))) return null;
      const picked = Array.isArray(userAnswers[i]) ? userAnswers[i] : [];
      const s = scoreQuestion(q, picked);

      const fields = { shown: 1, [s >= 1 ? "full" : s > 0 ? "partial" : "wrong"]: 1 };
      for (const k of new Set(picked)) if (KEY.test(k)) fields[`pick_${k}`] = 1;
      return { id: q.id, fields };
    })
    .filter(Boolean);

export const MIN_ATTEMPTS = 30;

/**
 * Menilai statistik satu soal. Dengan sedikit responden hasilnya hanya indikasi,
 * jadi penanda baru muncul setelah `minAttempts` percobaan.
 */
export const evaluateStats = (stats, correctKeys = [], { minAttempts = MIN_ATTEMPTS } = {}) => {
  const shown = Number(stats?.shown) || 0;
  if (!shown) return { attempts: 0, p: null, flags: [] };

  const p = (Number(stats.full) || 0) / shown;
  const flags = [];

  if (shown >= minAttempts) {
    if (p >= 0.95) flags.push("terlalu_mudah");
    if (p <= 0.15) flags.push("terlalu_sulit");

    const picks = Object.entries(stats)
      .filter(([k]) => k.startsWith("pick_"))
      .map(([k, v]) => [k.slice(5), Number(v) || 0])
      .sort((a, b) => b[1] - a[1]);
    const [topKey, topCount] = picks[0] || [];

    // Jawaban yang paling sering dipilih bukan kunci: tanda kunci AI mungkin salah.
    if (topKey && !correctKeys.includes(topKey) && topCount / shown >= 0.5) {
      flags.push("kunci_mencurigakan");
    }
  }

  return { attempts: shown, p, flags };
};

export const shouldAutoRetire = (flags) => flags.includes("kunci_mencurigakan");

export const REPORT_THRESHOLD = 3;
export const REPORT_REASONS = ["jawaban_salah", "ambigu", "di_luar_materi"];
