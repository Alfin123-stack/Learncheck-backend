import test from "node:test";
import assert from "node:assert/strict";
import { resolveConcept } from "../src/utils/content/contentProcessor.js";
import { leaksOption } from "../src/utils/quiz/hintGuard.js";
import { buildHistoryEntry } from "../src/utils/quiz/historyEntry.js";
import { createLlmRunner } from "../src/services/llm/runner.js";

const sections = [
  { heading: "Pengenalan React", body: "React adalah library untuk membangun antarmuka." },
  { heading: "Props dan Komponen", body: "Props mengirim data dari induk ke komponen anak." },
  { heading: "State dan Hooks", body: "State menyimpan data yang berubah, hooks mengelolanya." },
];

test("resolveConcept: judul persis (tanpa peduli huruf besar) dipertahankan", () => {
  assert.equal(resolveConcept("props dan komponen", sections), "Props dan Komponen");
});

test("resolveConcept: konsep parsial dipetakan ke judul", () => {
  assert.equal(resolveConcept("Hooks", sections), "State dan Hooks");
});

test("resolveConcept: konsep karangan dipetakan lewat kemiripan dengan soal", () => {
  assert.equal(
    resolveConcept("Pengiriman data", sections, "Bagaimana props mengirim data ke komponen anak?"),
    "Props dan Komponen"
  );
});

test("resolveConcept: tanpa kemiripan mempertahankan konsep dari AI", () => {
  assert.equal(resolveConcept("Konsep Karangan", sections, "zzz qqq"), "Konsep Karangan");
  assert.equal(resolveConcept("", sections, "zzz qqq"), "Pengenalan React");
});

test("resolveConcept: satu bagian saja memakai konsep dari AI", () => {
  assert.equal(resolveConcept("Closure", [{ heading: "Judul", body: "x" }]), "Closure");
  assert.equal(resolveConcept("", [{ heading: "Judul", body: "x" }]), "Judul");
  assert.equal(resolveConcept("", []), "Umum");
});

test("leaksOption mendeteksi kutipan opsi panjang saja", () => {
  const options = ["Mengirim data ke komponen anak", "Ya"];
  assert.equal(leaksOption("Jawabannya adalah mengirim data ke komponen anak.", options), true);
  assert.equal(leaksOption("Ingat arah aliran data pada React.", options), false);
  assert.equal(leaksOption("Ya, coba pikirkan lagi.", options), false);
});

test("buildHistoryEntry menghitung ulang skor dan merapikan jawaban", () => {
  const quizData = [
    { type: "multiple_choice", correctAnswers: ["A"], concept: "Props" },
    { type: "multiple_choice", correctAnswers: ["B"], concept: "State" },
  ];
  const entry = buildHistoryEntry(
    { tutorialId: 1, userId: 2, level: 1, score: 100, totalQuestions: 9, quizData, userAnswers: [["A"], null] },
    "2026-01-01T00:00:00.000Z"
  );
  assert.equal(entry.score, 50);
  assert.equal(entry.percentage, 50);
  assert.equal(entry.totalQuestions, 2);
  assert.deepEqual(entry.userAnswers, [["A"], []]);
  assert.deepEqual(entry.conceptStats.map((c) => c.concept), ["Props", "State"]);
  assert.equal(entry.timestamp, "2026-01-01T00:00:00.000Z");
});

test("buildHistoryEntry memakai skor kiriman bila quizData tidak lengkap", () => {
  const entry = buildHistoryEntry({
    tutorialId: 1, userId: 2, level: 1, score: 80, totalQuestions: 3,
    quizData: [{ question: "tanpa correctAnswers" }],
  });
  assert.equal(entry.score, 80);
  assert.deepEqual(entry.conceptStats, []);
});

test("runner berhenti saat anggaran waktu total habis", async () => {
  const hanging = {
    name: "gemini",
    isConfigured: () => true,
    models: () => ["g1", "g2"],
    generateJSON: () => new Promise(() => {}),
  };
  const runner = createLlmRunner({
    providers: { gemini: hanging },
    order: ["gemini"],
    timeoutMs: 5000,
    totalBudgetMs: 60,
    minAttemptMs: 10,
    attemptsPerModel: 2,
    backoffMs: 1,
    logger: { warn() {} },
  });

  const started = Date.now();
  await assert.rejects(
    () => runner.run({ prompt: "x", parse: () => ({ ok: true, value: 1 }) }),
    (err) => err.status === 503
  );
  assert.ok(Date.now() - started < 1500);
});
