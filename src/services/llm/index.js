import { env } from "../../config/env.js";
import { createLlmRunner } from "./runner.js";
import { geminiProvider } from "./geminiProvider.js";
import { groqProvider } from "./groqProvider.js";

export const llm = createLlmRunner({
  providers: { gemini: geminiProvider, groq: groqProvider },
  order: env.llm.providerOrder,
  timeoutMs: env.llm.timeoutMs,
  totalBudgetMs: env.llm.totalBudgetMs,
  attemptsPerModel: env.llm.attemptsPerModel,
});
