/**
 * Pengulangan berjarak ala Leitner per konsep.
 * Benar: naik satu kotak. Salah: kembali ke kotak pertama.
 * Jeda kotak 1..5 = 1, 3, 7, 14, 30 hari.
 */
export const INTERVALS_DAYS = [1, 3, 7, 14, 30];
export const CORRECT_AT = 0.7;
const DAY = 24 * 60 * 60 * 1000;
const MAX_ITEMS = 200;

export const srsKey = (tutorialId, concept) => `${tutorialId}::${concept}`;

export const parseSrsKey = (key) => {
  const i = key.indexOf("::");
  return { tutorialId: key.slice(0, i), concept: key.slice(i + 2) };
};

export const nextReview = (state, correct, now = new Date()) => {
  const box = correct ? Math.min((state?.box ?? 0) + 1, INTERVALS_DAYS.length) : 1;
  return {
    box,
    dueAt: new Date(now.getTime() + INTERVALS_DAYS[box - 1] * DAY).toISOString(),
    lastAt: now.toISOString(),
    lastResult: correct ? "ok" : "miss",
    reviews: (state?.reviews || 0) + 1,
  };
};

/** Menerapkan hasil satu percobaan (conceptStats: [{concept, earned, total}]) ke peta SRS. */
export const applyAttempt = (map = {}, tutorialId, stats = [], now = new Date()) => {
  const next = { ...map };

  for (const s of stats) {
    if (!s?.concept || !s.total) continue;
    const key = srsKey(tutorialId, s.concept);
    next[key] = nextReview(next[key], s.earned / s.total >= CORRECT_AT, now);
  }

  const entries = Object.entries(next);
  if (entries.length <= MAX_ITEMS) return next;
  return Object.fromEntries(
    entries.sort((a, b) => b[1].lastAt.localeCompare(a[1].lastAt)).slice(0, MAX_ITEMS)
  );
};

/** Konsep yang jatuh tempo (urut paling lama dulu), opsional per tutorial. */
export const dueConcepts = (map = {}, now = new Date(), { tutorialId } = {}) =>
  Object.entries(map)
    .filter(([, v]) => v?.dueAt && new Date(v.dueAt) <= now)
    .map(([key, v]) => ({ ...parseSrsKey(key), box: v.box, dueAt: v.dueAt }))
    .filter((d) => tutorialId == null || d.tutorialId === String(tutorialId))
    .sort((a, b) => a.dueAt.localeCompare(b.dueAt));
