import { GoogleGenAI } from "@google/genai";
import { env } from "../../config/env.js";

let client = null;
const getClient = () => {
  client ??= new GoogleGenAI({ apiKey: env.llm.gemini.apiKey });
  return client;
};

export const geminiProvider = {
  name: "gemini",
  isConfigured: () => Boolean(env.llm.gemini.apiKey),
  models: () => env.llm.gemini.models,

  async generateJSON({ model, prompt, schema }) {
    const response = await getClient().models.generateContent({
      model,
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        ...(schema ? { responseSchema: schema } : {}),
        temperature: 0.7,
      },
    });

    return response.text;
  },
};
