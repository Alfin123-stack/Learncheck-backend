import { conceptStats, scoreQuiz } from "./scoring.js";

export const normalizeAnswers = (quizData, userAnswers = []) =>
  quizData.map((_, i) =>
    Array.isArray(userAnswers?.[i]) ? userAnswers[i].map(String) : []
  );

/**
 * Menyusun entri riwayat. Skor dihitung ulang dari quizData dan jawaban yang
 * dikirim bila datanya lengkap (ada correctAnswers). Ini menjaga konsistensi
 * data, bukan perlindungan terhadap klien yang memalsukan quizData.
 */
export const buildHistoryEntry = (body, now = new Date().toISOString()) => {
  let { score, totalQuestions } = body;
  let breakdown = [];
  let userAnswers = body.userAnswers;

  const canScore =
    Array.isArray(body.quizData) &&
    body.quizData.length > 0 &&
    body.quizData.every((q) => Array.isArray(q?.correctAnswers));

  if (canScore) {
    userAnswers = normalizeAnswers(body.quizData, body.userAnswers);
    score = scoreQuiz(body.quizData, userAnswers).percentage;
    totalQuestions = body.quizData.length;
    breakdown = conceptStats(body.quizData, userAnswers);
  }

  return {
    ...body,
    ...(userAnswers ? { userAnswers } : {}),
    id: body.id ?? Date.now(),
    score,
    percentage: score,
    totalQuestions,
    conceptStats: breakdown,
    createdAt: body.createdAt || now,
    timestamp: body.timestamp || body.createdAt || now,
  };
};
