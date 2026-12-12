// Infrastruktur tiruan: Redis di memori dan LLM yang membaca aturan dari prompt.
// Dipakai tes integrasi dan `npm run dev:fake` (menjalankan UI tanpa kunci API).
import { mock } from "node:test";

// ───────── Redis tiruan (menyimpan salinan JSON seperti klien Upstash) ─────────
export const store = new Map();
const clone = (v) => (v === undefined ? v : JSON.parse(JSON.stringify(v)));
const list = (k) => store.get(k) || [];
export const fakeRedis = {
  get: async (k) => clone(store.get(k) ?? null),
  set: async (k, v) => (store.set(k, clone(v)), "OK"),
  del: async (k) => (store.delete(k) ? 1 : 0),
  incr: async (k) => (store.set(k, (store.get(k) || 0) + 1), store.get(k)),
  expire: async () => 1,
  lpush: async (k, ...v) => (store.set(k, [...v.map(clone).reverse(), ...list(k)]), list(k).length),
  rpush: async (k, ...v) => (store.set(k, [...list(k), ...v.map(clone)]), list(k).length),
  ltrim: async (k, a, b) => (store.set(k, list(k).slice(a, b + 1)), "OK"),
  lrange: async (k, a, b) => clone(b === -1 ? list(k).slice(a) : list(k).slice(a, b + 1)),
  sadd: async (k, ...v) => (store.set(k, [...new Set([...list(k), ...v])]), 1),
  smembers: async (k) => clone(list(k)),
  srem: async (k, v) => (store.set(k, list(k).filter((x) => x !== v)), 1),
  hincrby: async (k, f, n) => {
    const h = store.get(k) || {};
    h[f] = (h[f] || 0) + n;
    store.set(k, h);
    return h[f];
  },
  hgetall: async (k) => clone(store.get(k) ?? null),
  flushdb: async () => store.clear(),
};
const safeRedis = async (fn, fallback = null) => {
  try {
    return await fn(fakeRedis);
  } catch {
    return fallback;
  }
};

// ───────── LLM tiruan: membaca aturan dari prompt, menghasilkan JSON valid ─────────
const { quizSchema, askSchema, judgeSchema } = await import("../../src/services/llm/schemas.js");
export const prompts = [];
let counter = 0;

const makeQuiz = (prompt) => {
  const count = Number(prompt.match(/Jumlah soal tepat (\d+)/)?.[1] || 3);
  const list = prompt.match(/\(salin persis\): ((?:"[^"]+"(?:, )?)+)\./)?.[1] || '"Umum"';
  const headings = [...list.matchAll(/"([^"]+)"/g)].map((m) => m[1]);

  return {
    questions: Array.from({ length: count }, (_, i) => {
      counter += 1;
      const heading = headings[i % headings.length];
      const withCode = i === 0 && prompt.includes("```");
      return {
        question: withCode
          ? `Soal tiruan nomor ${counter}: apa fungsi \`<p>\` pada potongan kode berikut (${heading})?`
          : `Soal tiruan nomor ${counter} tentang ${heading}?`,
        ...(withCode ? { code: { language: "html", text: "<p>Halo</p>\n<p>Dunia</p>" } } : {}),
        type: "multiple_choice",
        concept: headings[i % headings.length],
        explanation: "Penjelasan singkat.",
        options: Object.fromEntries(
          ["A", "B", "C", "D"].map((k) => [k, { text: `Opsi ${k} soal ${counter}`, isCorrect: k === "A", feedback: "f" }])
        ),
      };
    }),
  };
};

export const fakeLlm = {
  async run({ prompt, schema, parse }) {
    prompts.push(prompt);
    let json;
    if (schema === quizSchema) json = makeQuiz(prompt);
    else if (schema === askSchema) json = { answer: "Jawaban dari materi tentang konsep ini.", sectionHeading: "Box model" };
    else if (schema === judgeSchema) {
      json = { verdicts: [0, 1, 2].map((index) => ({ index, ok: index !== 0, issue: index === 0 ? "ambigu" : "" })) };
    } else json = { hint: "Petunjuk tanpa membocorkan jawaban." };

    const r = parse(json);
    if (!r.ok) throw new Error(`parse gagal: ${r.error}`);
    return { value: r.value, provider: "fake", model: "fake-1" };
  },
};


/** Harus dipanggil sebelum mengimpor src/app.js. Butuh --experimental-test-module-mocks. */
export const installFakes = () => {
  mock.module(new URL("../../src/utils/redis.js", import.meta.url).href, {
    namedExports: { redis: fakeRedis, safeRedis },
  });
  mock.module(new URL("../../src/services/llm/index.js", import.meta.url).href, {
    namedExports: { llm: fakeLlm },
  });
};
