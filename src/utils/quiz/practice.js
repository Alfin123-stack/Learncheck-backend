import { scoreQuestion } from "./scoring.js";

/** Level 4 = "Latihan": soal dibuat dari konsep yang lemah atau jatuh tempo. */
export const PRACTICE_LEVEL = 4;
export const WEAK_BELOW = 0.6;
const MAX_CONCEPTS = 3;

/**
 * Memilih konsep latihan. `mastery`: { konsep: { score 0..1 } }.
 * Hanya konsep yang benar-benar ada di judul materi yang dipakai.
 */
export const selectPracticeConcepts = ({ mastery = {}, due = [], headings = [] }) => {
  const known = new Set(headings);
  const score = (c) => mastery[c]?.score ?? 0.5;

  let pool = new Set(
    Object.entries(mastery)
      .filter(([c, m]) => known.has(c) && m.score < WEAK_BELOW)
      .map(([c]) => c)
  );
  for (const c of due) if (known.has(c)) pool.add(c);

  if (!pool.size) {
    pool = new Set(
      Object.keys(mastery)
        .filter((c) => known.has(c))
        .sort((a, b) => score(a) - score(b))
        .slice(0, 2)
    );
  }

  const concepts = [...pool].sort((a, b) => score(a) - score(b)).slice(0, MAX_CONCEPTS);
  const avg = concepts.length
    ? concepts.reduce((sum, c) => sum + score(c), 0) / concepts.length
    : 0.5;

  return { concepts, level: avg < 0.4 ? 1 : 2 };
};

/** Soal yang pernah salah pada konsep tertentu; dipakai agar soal baru memakai sudut lain. */
export const failedQuestions = (history = [], concepts = [], limit = 6) => {
  const out = [];

  for (const entry of history) {
    (entry.quizData || []).forEach((q, i) => {
      if (!concepts.includes(q?.concept)) return;
      if (scoreQuestion(q, entry.userAnswers?.[i] || []) < 1) out.push(String(q.question));
    });
    if (out.length >= limit) break;
  }
  return [...new Set(out)].slice(0, limit);
};
