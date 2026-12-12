import { env } from "../config/env.js";
import { llm } from "./llm/index.js";
import { askSchema } from "./llm/schemas.js";
import { loadSections } from "./assistService.js";
import { dayStamp, hit } from "./quotaService.js";
import { pickRelevantSection } from "../utils/content/contentProcessor.js";
import { buildAskPrompt } from "../utils/prompts/askPrompt.js";
import { HttpError } from "../utils/httpError.js";

export const MAX_FOLLOWUPS_PER_QUESTION = 3;
const DAY_SEC = 60 * 60 * 26;

const stripHtml = (t) => String(t).replace(/<\/?[A-Za-z][^>]*>/g, "").trim();

export const parseAnswer = (json) => {
  const answer = typeof json?.answer === "string" ? stripHtml(json.answer) : "";
  if (answer.length < 10) return { ok: false, error: "jawaban kosong atau terlalu pendek" };

  return {
    ok: true,
    value: {
      answer: answer.slice(0, 900),
      sectionHeading:
        typeof json?.sectionHeading === "string" ? stripHtml(json.sectionHeading).slice(0, 200) : "",
    },
  };
};

const consumeQuota = async ({ userId, tutorialId, questionId, ip }) => {
  const perQuestion = await hit(
    `ask_q:${userId}:${tutorialId}:${questionId}`,
    MAX_FOLLOWUPS_PER_QUESTION,
    DAY_SEC
  );
  if (!perQuestion.ok) {
    throw new HttpError(429, "Batas pertanyaan untuk soal ini sudah tercapai. Baca ulang bagian materinya ya.");
  }

  const daily = await hit(`ask_day:${userId}:${dayStamp()}`, env.askDailyQuota, DAY_SEC);
  if (!daily.ok) {
    throw new HttpError(429, "Kuota tanya AI hari ini sudah habis. Coba lagi besok.");
  }

  // ID pengguna anonim bisa dibuat sesuka hati, jadi biaya AI juga dibatasi per IP.
  if (ip) {
    const perIp = await hit(`ask_ip:${ip}:${dayStamp()}`, env.askDailyQuota * 3, DAY_SEC);
    if (!perIp.ok) throw new HttpError(429, "Kuota tanya AI dari jaringan ini hari ini sudah habis.");
  }
};

export const askAboutQuestion = async ({
  tutorialId,
  userId,
  questionId,
  question,
  concept,
  userQuestion,
  history = [],
  ip,
}) => {
  await consumeQuota({ userId, tutorialId, questionId, ip });

  const sections = await loadSections(tutorialId);
  const relevant = pickRelevantSection(sections, `${concept || ""} ${userQuestion}`, 3000);

  try {
    const result = await llm.run({
      prompt: buildAskPrompt({
        excerpt: relevant?.text || "",
        question,
        concept,
        userQuestion,
        history,
      }),
      schema: askSchema,
      parse: parseAnswer,
    });
    return { ...result.value, provider: result.provider, fallback: false };
  } catch (err) {
    if (!(err instanceof HttpError) || err.status !== 503) throw err;
    return {
      answer: relevant?.heading
        ? `Tutor AI sedang sibuk. Coba baca bagian "${relevant.heading}" pada materi.`
        : "Tutor AI sedang sibuk. Coba baca ulang materi yang berkaitan.",
      sectionHeading: relevant?.heading || "",
      provider: null,
      fallback: true,
    };
  }
};
