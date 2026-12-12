import { llm } from "./llm/index.js";
import { quizSchema } from "./llm/schemas.js";
import { fetchTutorialById } from "./tutorialService.js";
import { addToBank, getBank, getSeen, markSeen } from "./quizBankService.js";
import { getMastery } from "./insightsService.js";
import { getDueConcepts } from "./reviewService.js";
import { listEntries } from "./historyService.js";
import { judgeQuestions } from "./quizJudgeService.js";
import {
  fitSections,
  materialToSections,
  resolveConcept,
} from "../utils/content/contentProcessor.js";
import { buildQuizPrompt } from "../utils/prompts/quizPromptBuilder.js";
import { validateQuiz } from "../utils/quiz/quizValidation.js";
import { pickFromBank } from "../utils/quiz/quizBankLogic.js";
import {
  failedQuestions,
  PRACTICE_LEVEL,
  selectPracticeConcepts,
} from "../utils/quiz/practice.js";
import { HttpError } from "../utils/httpError.js";

const MAX_CONTEXT_CHARS = 10000;
const PRACTICE_CONTEXT_CHARS = 6000;
const QUESTION_COUNT = 3;

export const titleOf = (tutorial, tutorialId) =>
  tutorial.format === "markdown"
    ? tutorial.title || `Tutorial ${tutorialId}`
    : tutorial.content?.match(/<h2[^>]*>(.*?)<\/h2>/i)?.[1]?.trim() ||
      tutorial.title ||
      `Tutorial ${tutorialId}`;

const buildResult = (tutorialId, title, level, quiz, extra) => ({
  tutorial: { id: tutorialId, title },
  meta: {
    level,
    totalQuestions: quiz.length,
    multiple_choice: quiz.filter((q) => q.type === "multiple_choice").length,
    multiple_answer: quiz.filter((q) => q.type === "multiple_answer").length,
    ...extra,
  },
  quiz,
});

/** Latihan (level 4): soal baru khusus konsep yang lemah atau jatuh tempo. */
const generatePractice = async ({ tutorialId, userId, title, sections }) => {
  if (userId == null) throw new HttpError(400, "userId wajib untuk latihan.");

  const headings = sections.filter((s) => !s.intro).map((s) => s.heading);
  const [mastery, due, history] = await Promise.all([
    getMastery(userId, tutorialId),
    getDueConcepts(userId, { tutorialId }),
    listEntries(userId, tutorialId).catch(() => []),
  ]);

  const { concepts, level } = selectPracticeConcepts({
    mastery,
    due: due.map((d) => d.concept),
    headings,
  });
  if (!concepts.length) {
    throw new HttpError(409, "Belum ada konsep yang perlu dilatih. Selesaikan satu kuis dulu.");
  }

  const picked = sections.filter((s) => !s.intro && concepts.includes(s.heading));
  const context = fitSections(picked, PRACTICE_CONTEXT_CHARS);

  const result = await llm.run({
    prompt: buildQuizPrompt({
      content: context.text,
      headings: context.headings,
      count: QUESTION_COUNT,
      level,
      avoid: failedQuestions(history, concepts),
    }),
    schema: quizSchema,
    parse: (json) => {
      const v = validateQuiz(json, { count: QUESTION_COUNT, defaultConcept: concepts[0] });
      return v.ok
        ? {
            ok: true,
            value: v.questions.map((q) => ({
              ...q,
              concept:
                concepts.length === 1 ? concepts[0] : resolveConcept(q.concept, picked, q.question),
            })),
          }
        : { ok: false, error: v.errors.join("; ") };
    },
  });

  return buildResult(tutorialId, title, PRACTICE_LEVEL, result.value, {
    source: "ai",
    kind: "practice",
    concepts,
    provider: result.provider,
    model: result.model,
  });
};

export const generateQuiz = async ({ tutorialId, level, userId }) => {
  const tutorial = await fetchTutorialById(tutorialId);
  const title = titleOf(tutorial, tutorialId);
  const sections = materialToSections(tutorial, title);

  if (!sections.length) throw new HttpError(404, "Tutorial content not found.");

  if (level === PRACTICE_LEVEL) {
    return generatePractice({ tutorialId, userId, title, sections });
  }

  const context = fitSections(sections, MAX_CONTEXT_CHARS);
  const version = tutorial.version;
  const bank = await getBank(tutorialId, level, version);

  if (userId != null) {
    const seen = await getSeen(userId, tutorialId, level);
    const picked = pickFromBank(bank, seen, QUESTION_COUNT);

    if (picked) {
      await markSeen(userId, tutorialId, level, picked);
      return buildResult(tutorialId, title, level, picked, { source: "bank" });
    }
  }

  const prompt = buildQuizPrompt({
    content: context.text,
    headings: context.headings.length >= 2 ? context.headings : [],
    count: QUESTION_COUNT,
    level,
    avoid: bank.slice(0, 8).map((q) => q.question),
  });

  const existingIds = new Set(bank.map((q) => q.id));

  const result = await llm.run({
    prompt,
    schema: quizSchema,
    parse: (json) => {
      const v = validateQuiz(json, {
        count: QUESTION_COUNT,
        defaultConcept: title,
        existingIds,
      });
      return v.ok
        ? {
            ok: true,
            value: v.questions.map((q) => ({
              ...q,
              concept: resolveConcept(q.concept, sections, q.question),
            })),
          }
        : { ok: false, error: v.errors.join("; ") };
    },
  });

  // Hanya soal yang lolos pemeriksa (bila aktif) masuk bank bersama.
  const approved = await judgeQuestions({ content: context.text, questions: result.value });
  if (approved.length) await addToBank(tutorialId, level, approved, version);
  if (userId != null) await markSeen(userId, tutorialId, level, result.value);

  return buildResult(tutorialId, title, level, result.value, {
    source: "ai",
    provider: result.provider,
    model: result.model,
  });
};
