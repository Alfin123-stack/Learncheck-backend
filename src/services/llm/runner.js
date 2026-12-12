import { extractJSON } from "../../utils/llm/json.js";
import { HttpError } from "../../utils/httpError.js";

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

export const withTimeout = (promise, ms, label) => {
  let timer;
  const timeout = new Promise((_, reject) => {
    timer = setTimeout(
      () =>
        reject(
          Object.assign(new Error(`${label} timeout setelah ${ms}ms`), {
            status: 504,
            retryable: true,
          })
        ),
      ms
    );
  });
  return Promise.race([promise, timeout]).finally(() => clearTimeout(timer));
};

const isRetryable = (err) =>
  Boolean(err?.retryable) || [408, 429, 500, 502, 503, 504].includes(err?.status);

const isAuthError = (err) => [401, 403].includes(err?.status);

/**
 * Menjalankan prompt ke beberapa provider LLM secara berurutan.
 * Urutan: provider (mis. Gemini) -> semua modelnya -> provider cadangan (Groq).
 * `parse(json)` harus mengembalikan { ok: true, value } atau { ok: false, error }.
 */
export const createLlmRunner = ({
  providers,
  order,
  timeoutMs = 30000,
  totalBudgetMs = 55000,
  minAttemptMs = 3000,
  attemptsPerModel = 2,
  backoffMs = 600,
  logger = console,
}) => {
  const run = async ({ prompt, schema, parse }) => {
    const attempts = [];
    const startedAt = Date.now();
    const remaining = () => totalBudgetMs - (Date.now() - startedAt);

    outer: for (const name of order) {
      const provider = providers[name];

      if (!provider || !provider.isConfigured()) {
        attempts.push({ provider: name, skipped: "belum dikonfigurasi" });
        continue;
      }

      let providerBlocked = false;

      for (const model of provider.models()) {
        if (providerBlocked) break;

        for (let attempt = 1; attempt <= attemptsPerModel; attempt++) {
          const left = remaining();
          if (left < minAttemptMs) {
            attempts.push({ error: "batas waktu total terlampaui" });
            break outer;
          }

          try {
            const text = await withTimeout(
              provider.generateJSON({ model, prompt, schema }),
              Math.min(timeoutMs, left),
              `${name}/${model}`
            );

            const json = extractJSON(text);
            const result =
              json === null
                ? { ok: false, error: "keluaran bukan JSON valid" }
                : parse(json);

            if (result.ok) {
              return { value: result.value, provider: name, model, attempts };
            }

            attempts.push({ provider: name, model, attempt, error: result.error });
            logger.warn(`[LLM] ${name}/${model} keluaran tidak valid: ${result.error}`);
          } catch (err) {
            attempts.push({ provider: name, model, attempt, error: err.message });
            logger.warn(`[LLM] ${name}/${model} gagal: ${err.message}`);

            if (isAuthError(err)) {
              providerBlocked = true;
              break;
            }
            if (!isRetryable(err)) break;
            if (attempt < attemptsPerModel) await sleep(backoffMs * attempt);
          }
        }
      }
    }

    throw new HttpError(
      503,
      "AI sedang sibuk atau tidak tersedia, silakan coba lagi beberapa saat.",
      { attempts }
    );
  };

  return { run };
};
