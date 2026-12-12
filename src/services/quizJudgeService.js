import { env } from "../config/env.js";
import { llm } from "./llm/index.js";
import { judgeSchema } from "./llm/schemas.js";
import { buildJudgePrompt } from "../utils/prompts/judgePrompt.js";

/** Soal yang lolos pemeriksaan. Verdict tidak lengkap dianggap lolos (fail-open). */
export const applyVerdicts = (questions, json) => {
  const verdicts = Array.isArray(json?.verdicts) ? json.verdicts : [];
  const bad = new Set(verdicts.filter((v) => v && v.ok === false).map((v) => Number(v.index)));
  return questions.filter((_, i) => !bad.has(i));
};

/**
 * Pemeriksa mutu opsional (QUIZ_JUDGE=on). Hanya menentukan soal mana yang boleh
 * masuk bank bersama; soal tetap ditampilkan ke pengguna yang sedang menunggu.
 */
export const judgeQuestions = async ({ content, questions }) => {
  if (!env.quizJudge) return questions;

  try {
    const result = await llm.run({
      prompt: buildJudgePrompt({ content, questions }),
      schema: judgeSchema,
      parse: (json) =>
        Array.isArray(json?.verdicts)
          ? { ok: true, value: json }
          : { ok: false, error: "verdicts bukan daftar" },
    });
    return applyVerdicts(questions, result.value);
  } catch (err) {
    console.warn("Pemeriksa soal dilewati:", err.message);
    return questions;
  }
};
