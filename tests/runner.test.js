import test from "node:test";
import assert from "node:assert/strict";
import { createLlmRunner } from "../src/services/llm/runner.js";

const silent = { warn() {} };

const provider = (name, models, handler, configured = true) => ({
  name,
  isConfigured: () => configured,
  models: () => models,
  generateJSON: handler,
});

const parse = (json) =>
  json?.ok ? { ok: true, value: json } : { ok: false, error: "tidak valid" };

const build = (providers, extra = {}) =>
  createLlmRunner({
    providers,
    order: ["gemini", "groq"],
    attemptsPerModel: 2,
    backoffMs: 1,
    timeoutMs: 200,
    logger: silent,
    ...extra,
  });

test("memakai provider utama bila berhasil", async () => {
  const runner = build({
    gemini: provider("gemini", ["g1"], async () => '{"ok":true}'),
    groq: provider("groq", ["q1"], async () => assert.fail("tidak boleh dipanggil")),
  });
  const r = await runner.run({ prompt: "x", parse });
  assert.equal(r.provider, "gemini");
  assert.equal(r.model, "g1");
});

test("beralih ke Groq ketika Gemini gagal (503)", async () => {
  const runner = build({
    gemini: provider("gemini", ["g1"], async () => {
      throw Object.assign(new Error("overloaded"), { status: 503 });
    }),
    groq: provider("groq", ["q1"], async () => '{"ok":true}'),
  });
  const r = await runner.run({ prompt: "x", parse });
  assert.equal(r.provider, "groq");
  assert.ok(r.attempts.length >= 1);
});

test("mencoba model berikutnya pada provider yang sama", async () => {
  const runner = build({
    gemini: provider("gemini", ["g1", "g2"], async ({ model }) => {
      if (model === "g1") throw Object.assign(new Error("not found"), { status: 404 });
      return '{"ok":true}';
    }),
    groq: provider("groq", ["q1"], async () => assert.fail("tidak boleh dipanggil")),
  });
  const r = await runner.run({ prompt: "x", parse });
  assert.equal(r.model, "g2");
});

test("keluaran tidak valid diulang lalu pindah provider", async () => {
  let geminiCalls = 0;
  const runner = build({
    gemini: provider("gemini", ["g1"], async () => {
      geminiCalls += 1;
      return '{"ok":false}';
    }),
    groq: provider("groq", ["q1"], async () => '{"ok":true}'),
  });
  const r = await runner.run({ prompt: "x", parse });
  assert.equal(geminiCalls, 2);
  assert.equal(r.provider, "groq");
});

test("teks yang bukan JSON dianggap tidak valid", async () => {
  const runner = build({
    gemini: provider("gemini", ["g1"], async () => "bukan json"),
    groq: provider("groq", ["q1"], async () => '{"ok":true}'),
  });
  assert.equal((await runner.run({ prompt: "x", parse })).provider, "groq");
});

test("provider yang belum dikonfigurasi dilewati", async () => {
  const runner = build({
    gemini: provider("gemini", ["g1"], async () => assert.fail("dilewati"), false),
    groq: provider("groq", ["q1"], async () => '{"ok":true}'),
  });
  assert.equal((await runner.run({ prompt: "x", parse })).provider, "groq");
});

test("error 401 menghentikan provider tanpa mencoba model lain", async () => {
  let calls = 0;
  const runner = build({
    gemini: provider("gemini", ["g1", "g2"], async () => {
      calls += 1;
      throw Object.assign(new Error("API key salah"), { status: 401 });
    }),
    groq: provider("groq", ["q1"], async () => '{"ok":true}'),
  });
  const r = await runner.run({ prompt: "x", parse });
  assert.equal(calls, 1);
  assert.equal(r.provider, "groq");
});

test("timeout dianggap gagal dan beralih provider", async () => {
  const runner = build(
    {
      gemini: provider("gemini", ["g1"], () => new Promise(() => {})),
      groq: provider("groq", ["q1"], async () => '{"ok":true}'),
    },
    { timeoutMs: 20, attemptsPerModel: 1 }
  );
  assert.equal((await runner.run({ prompt: "x", parse })).provider, "groq");
});

test("melempar 503 beserta riwayat percobaan bila semua gagal", async () => {
  const runner = build({
    gemini: provider("gemini", ["g1"], async () => {
      throw Object.assign(new Error("x"), { status: 500 });
    }),
    groq: provider("groq", ["q1"], async () => '{"ok":false}'),
  });
  await assert.rejects(
    () => runner.run({ prompt: "x", parse }),
    (err) => err.status === 503 && Array.isArray(err.attempts) && err.attempts.length > 0
  );
});
