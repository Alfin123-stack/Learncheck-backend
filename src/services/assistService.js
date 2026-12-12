import { llm } from "./llm/index.js";
import { hintSchema, summarySchema } from "./llm/schemas.js";
import { fetchTutorialById } from "./tutorialService.js";
import {
  fitSections,
  materialToSections,
  pickRelevantSection,
} from "../utils/content/contentProcessor.js";
import { leaksOption } from "../utils/quiz/hintGuard.js";
import { buildHintPrompt } from "../utils/prompts/hintPrompt.js";
import { buildSummaryPrompt } from "../utils/prompts/summaryPrompt.js";
import { HttpError } from "../utils/httpError.js";

export const loadSections = async (tutorialId) => {
  const tutorial = await fetchTutorialById(tutorialId);
  const sections = materialToSections(tutorial, tutorial?.title || `Tutorial ${tutorialId}`);
  if (!sections.length) throw new HttpError(404, "Tutorial content not found.");
  return sections;
};

const parseString = (field) => (json) => {
  const value = typeof json?.[field] === "string" ? json[field].trim() : "";
  return value.length >= 10
    ? { ok: true, value }
    : { ok: false, error: `${field} kosong atau terlalu pendek` };
};

export const generateHint = async ({
  tutorialId,
  question,
  options,
  concept,
  hintLevel = 1,
}) => {
  const sections = await loadSections(tutorialId);
  const relevant = pickRelevantSection(sections, `${concept || ""} ${question}`);

  try {
    const prompt = buildHintPrompt({
      question,
      options,
      concept,
      excerpt: relevant?.text || "",
      hintLevel,
    });

    const result = await llm.run({
      prompt,
      schema: hintSchema,
      parse: (json) => {
        const parsed = parseString("hint")(json);
        if (parsed.ok && leaksOption(parsed.value, options)) {
          return { ok: false, error: "petunjuk mengutip teks opsi" };
        }
        return parsed;
      },
    });

    return { hint: result.value, provider: result.provider, fallback: false };
  } catch (err) {
    // Petunjuk tetap tersedia walau semua provider AI gagal.
    if (!(err instanceof HttpError) || err.status !== 503) throw err;
    return {
      hint: relevant?.heading
        ? `Petunjuk: tinjau kembali bagian "${relevant.heading}" pada materi.`
        : "Petunjuk: baca ulang materi yang berkaitan dengan soal ini.",
      provider: null,
      fallback: true,
    };
  }
};

export const generateSummary = async ({ tutorialId, concepts = [] }) => {
  const sections = await loadSections(tutorialId);

  const wanted = concepts.map((c) => c.toLowerCase());
  const matched = sections.filter((s) => {
    const heading = s.heading.toLowerCase();
    return heading && wanted.some((c) => heading.includes(c) || c.includes(heading));
  });
  const used = matched.length ? matched : sections;
  const context = fitSections(used, 6000);

  try {
    const result = await llm.run({
      prompt: buildSummaryPrompt({ content: context.text, concepts }),
      schema: summarySchema,
      parse: (json) => {
        const summary = typeof json?.summary === "string" ? json.summary.trim() : "";
        const points = Array.isArray(json?.points)
          ? json.points.filter((p) => typeof p === "string" && p.trim()).slice(0, 5)
          : [];
        return summary.length >= 20
          ? { ok: true, value: { summary, points } }
          : { ok: false, error: "ringkasan kosong atau terlalu pendek" };
      },
    });

    return { ...result.value, provider: result.provider, fallback: false };
  } catch (err) {
    if (!(err instanceof HttpError) || err.status !== 503) throw err;
    return {
      summary: "Ringkasan otomatis sedang tidak tersedia. Baca ulang bagian materi berikut.",
      points: context.headings.slice(0, 5),
      provider: null,
      fallback: true,
    };
  }
};
