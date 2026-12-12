import { env } from "../../config/env.js";

// Groq kompatibel dengan format OpenAI Chat Completions.
export const groqProvider = {
  name: "groq",
  isConfigured: () => Boolean(env.llm.groq.apiKey),
  models: () => env.llm.groq.models,

  async generateJSON({ model, prompt }) {
    const res = await fetch(`${env.llm.groq.baseUrl}/chat/completions`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${env.llm.groq.apiKey}`,
      },
      body: JSON.stringify({
        model,
        messages: [
          {
            role: "system",
            content:
              "Kamu hanya menjawab dengan SATU objek JSON valid sesuai instruksi pengguna, tanpa teks lain.",
          },
          { role: "user", content: prompt },
        ],
        response_format: { type: "json_object" },
        temperature: 0.6,
        max_completion_tokens: 8000,
      }),
    });

    if (!res.ok) {
      const detail = await res.text().catch(() => "");
      throw Object.assign(
        new Error(`Groq ${res.status}: ${detail.slice(0, 200)}`),
        { status: res.status, retryable: res.status === 429 || res.status >= 500 }
      );
    }

    const data = await res.json();
    return data?.choices?.[0]?.message?.content ?? "";
  },
};
