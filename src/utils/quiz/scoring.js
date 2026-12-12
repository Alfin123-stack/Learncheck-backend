const SINGLE = new Set(["multiple_choice", "true_false"]);

export const scoreQuestion = (q, selected) => {
  const answers = Array.isArray(selected) ? [...new Set(selected)] : [];
  const correct = q?.correctAnswers || [];
  if (!correct.length) return 0;

  if (SINGLE.has(q.type)) return answers[0] === correct[0] ? 1 : 0;

  if (q.type === "multiple_answer") {
    const hits = answers.filter((a) => correct.includes(a)).length;
    return hits / Math.max(correct.length, answers.length);
  }

  return 0;
};

export const scoreQuiz = (quizData = [], userAnswers = []) => {
  const perQuestion = quizData.map((q, i) => scoreQuestion(q, userAnswers[i]));
  const earned = perQuestion.reduce((a, b) => a + b, 0);
  const total = quizData.length;

  return {
    earned,
    total,
    perQuestion,
    percentage: total ? Math.round((earned / total) * 100) : 0,
  };
};

/** Skor per konsep: [{ concept, earned, total }]. */
export const conceptStats = (quizData = [], userAnswers = []) => {
  const map = new Map();

  quizData.forEach((q, i) => {
    const concept = q?.concept || "Umum";
    const cur = map.get(concept) || { concept, earned: 0, total: 0 };
    cur.earned += scoreQuestion(q, userAnswers[i]);
    cur.total += 1;
    map.set(concept, cur);
  });

  return [...map.values()].map((s) => ({
    ...s,
    earned: Math.round(s.earned * 100) / 100,
  }));
};
