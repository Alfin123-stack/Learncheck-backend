const EMA_ALPHA = 0.5;

/** Memperbarui penguasaan per konsep (rata-rata bergerak eksponensial). */
export const updateMastery = (mastery = {}, stats = [], { weight = 1 } = {}) => {
  const alpha = EMA_ALPHA * weight;
  const next = { ...mastery };

  for (const s of stats) {
    if (!s.total) continue;
    const ratio = s.earned / s.total;
    const prev = next[s.concept];

    next[s.concept] = {
      score: prev
        ? alpha * ratio + (1 - alpha) * prev.score
        : ratio,
      attempts: (prev?.attempts || 0) + 1,
    };
  }

  return next;
};

/** Rekomendasi level berikutnya dari hasil percobaan terakhir. */
export const recommendLevel = (history = []) => {
  // Latihan (level 4) tidak memengaruhi rekomendasi level.
  const latest = history.find((h) => Number(h.level) <= 3);
  if (!latest) {
    return { level: 1, reason: "Mulai dari level Mudah untuk mengukur pemahaman awalmu." };
  }

  const level = Number(latest.level) || 1;
  const pct = Number(latest.percentage ?? latest.score) || 0;

  if (pct >= 80) {
    return level < 3
      ? { level: level + 1, reason: "Skormu tinggi, saatnya naik ke level yang lebih menantang." }
      : { level: 3, reason: "Kamu sudah menguasai level tertinggi. Ulangi untuk mempertahankan pemahaman." };
  }
  if (pct >= 40) {
    return { level, reason: "Perkuat konsep yang masih lemah, lalu ulangi level ini." };
  }
  return level > 1
    ? { level: level - 1, reason: "Mundur satu level agar fondasi konsepmu lebih kuat." }
    : { level: 1, reason: "Baca ulang materi, lalu coba level ini lagi." };
};

const toList = (mastery, predicate, sorter, limit = 5) =>
  Object.entries(mastery)
    .map(([concept, m]) => ({
      concept,
      score: Math.round(m.score * 100),
      attempts: m.attempts,
    }))
    .filter(predicate)
    .sort(sorter)
    .slice(0, limit);

export const buildInsights = (
  mastery = {},
  history = [],
  { weakBelow = 60, strongFrom = 85 } = {}
) => ({
  weakConcepts: toList(mastery, (c) => c.score < weakBelow, (a, b) => a.score - b.score),
  strongConcepts: toList(mastery, (c) => c.score >= strongFrom, (a, b) => b.score - a.score),
  recommendedLevel: recommendLevel(history),
  attempts: history.length,
  lastScore: history[0] ? Number(history[0].percentage ?? history[0].score) || 0 : null,
});
