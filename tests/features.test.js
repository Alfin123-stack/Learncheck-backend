import test from "node:test";
import assert from "node:assert/strict";
import { applyAttempt, dueConcepts, nextReview, srsKey } from "../src/utils/quiz/spaced.js";
import { buildStatDeltas, evaluateStats, shouldAutoRetire } from "../src/utils/quiz/stats.js";
import { failedQuestions, selectPracticeConcepts } from "../src/utils/quiz/practice.js";
import { recommendLevel, updateMastery } from "../src/utils/quiz/insights.js";
import { normalizeCode, validateQuiz } from "../src/utils/quiz/quizValidation.js";
import { applyVerdicts } from "../src/services/quizJudgeService.js";
import { parseAnswer } from "../src/services/askService.js";
import { buildQuizPrompt } from "../src/utils/prompts/quizPromptBuilder.js";

const NOW = new Date("2026-12-01T00:00:00Z");
const day = (n) => new Date(NOW.getTime() + n * 86400000).toISOString();

test("Leitner: benar naik kotak, salah kembali ke kotak 1, jeda 1-3-7-14-30 hari", () => {
  let s = nextReview(undefined, true, NOW);
  assert.deepEqual([s.box, s.dueAt], [1, day(1)]);
  s = nextReview(s, true, NOW);
  assert.deepEqual([s.box, s.dueAt], [2, day(3)]);
  for (let i = 0; i < 6; i++) s = nextReview(s, true, NOW);
  assert.deepEqual([s.box, s.dueAt], [5, day(30)]);
  s = nextReview(s, false, NOW);
  assert.deepEqual([s.box, s.lastResult], [1, "miss"]);
});

test("applyAttempt memakai ambang 70% dan dueConcepts menyaring per tutorial", () => {
  const map = applyAttempt({}, "html", [
    { concept: "Tag", earned: 3, total: 3 },
    { concept: "Atribut", earned: 1, total: 3 },
    { concept: "Kosong", earned: 0, total: 0 },
  ], NOW);
  assert.equal(map[srsKey("html", "Tag")].lastResult, "ok");
  assert.equal(map[srsKey("html", "Atribut")].lastResult, "miss");
  assert.equal(map[srsKey("html", "Kosong")], undefined);

  const later = new Date(NOW.getTime() + 2 * 86400000);
  assert.equal(dueConcepts(map, NOW).length, 0);
  assert.equal(dueConcepts(map, later).length, 2);
  assert.equal(dueConcepts(map, later, { tutorialId: "css" }).length, 0);
  assert.equal(dueConcepts(map, later, { tutorialId: "html" })[0].concept.length > 0, true);
});

const Q = (id, correct = ["A"]) => ({
  id, type: "multiple_choice", correctAnswers: correct,
  options: { A: { text: "a", isCorrect: correct.includes("A") }, B: { text: "b", isCorrect: correct.includes("B") } },
});

test("statistik: delta per soal dan penanda hanya setelah cukup percobaan", () => {
  const d = buildStatDeltas([Q("aaaaaaaaaaaa"), Q("bad id"), Q("bbbbbbbbbbbb")], [["A"], ["A"], ["B"]]);
  assert.equal(d.length, 2);
  assert.deepEqual(d[0].fields, { shown: 1, full: 1, pick_A: 1 });
  assert.deepEqual(d[1].fields, { shown: 1, wrong: 1, pick_B: 1 });

  assert.deepEqual(evaluateStats({ shown: 10, full: 0, pick_B: 10 }, ["A"]).flags, []);
  const sus = evaluateStats({ shown: 40, full: 5, pick_B: 30, pick_A: 5 }, ["A"]);
  assert.ok(sus.flags.includes("kunci_mencurigakan") && shouldAutoRetire(sus.flags));
  assert.deepEqual(evaluateStats({ shown: 40, full: 40, pick_A: 40 }, ["A"]).flags, ["terlalu_mudah"]);
  assert.deepEqual(evaluateStats(null, []).flags, []);
});

test("latihan: memilih konsep lemah/jatuh tempo yang ada di materi, maksimal 3", () => {
  const mastery = { A: { score: 0.2 }, B: { score: 0.9 }, C: { score: 0.5 }, "Palsu": { score: 0.1 } };
  const r = selectPracticeConcepts({ mastery, due: ["B"], headings: ["A", "B", "C"] });
  assert.deepEqual(r.concepts, ["A", "C", "B"]);
  assert.equal(r.level, 2);
  assert.equal(selectPracticeConcepts({ mastery: { A: { score: 0.1 } }, headings: ["A"] }).level, 1);
  // semua kuat: tetap ambil yang terendah agar latihan tersedia
  assert.deepEqual(selectPracticeConcepts({ mastery: { A: { score: 0.9 }, B: { score: 0.8 } }, headings: ["A", "B"] }).concepts, ["B", "A"]);
  assert.deepEqual(selectPracticeConcepts({ mastery: {}, headings: ["A"] }).concepts, []);
});

test("failedQuestions mengumpulkan soal yang salah pada konsep terkait", () => {
  const history = [{ quizData: [{ ...Q("x"), concept: "A", question: "Soal A?" }, { ...Q("y"), concept: "B", question: "Soal B?" }], userAnswers: [["B"], ["B"]] }];
  assert.deepEqual(failedQuestions(history, ["A"]), ["Soal A?"]);
});

test("latihan tidak memengaruhi rekomendasi level; bobot memperlambat penguasaan", () => {
  const r = recommendLevel([{ level: 4, percentage: 0 }, { level: 2, percentage: 90 }]);
  assert.equal(r.level, 3);
  const full = updateMastery({ A: { score: 1, attempts: 1 } }, [{ concept: "A", earned: 0, total: 1 }]);
  const half = updateMastery({ A: { score: 1, attempts: 1 } }, [{ concept: "A", earned: 0, total: 1 }], { weight: 0.5 });
  assert.ok(half.A.score > full.A.score);
});

const opts = (n = 4) =>
  Object.fromEntries("ABCDE".slice(0, n).split("").map((k, i) => [k, { text: `opsi ${k}`, isCorrect: i === 0, feedback: "f" }]));

test("soal berkode: kode dinormalkan, id memperhitungkan kode, kode terlalu panjang ditolak", () => {
  assert.deepEqual(normalizeCode({ language: "JS", text: "\nlet a = 1;\n" }).value, { language: "js", text: "let a = 1;" });
  assert.equal(normalizeCode({ language: "<b>", text: "x" }).value.language, "text");
  assert.equal(normalizeCode(undefined).value, null);
  assert.ok(normalizeCode({ language: "js", text: "x\n".repeat(60) }).error);

  const mk = (code) => ({ question: "Apa hasilnya?", type: "multiple_choice", concept: "C", explanation: "e", options: opts(), code });
  const a = validateQuiz({ questions: [mk({ language: "js", text: "let a = 1" })] }, { count: 1 });
  const b = validateQuiz({ questions: [mk({ language: "js", text: "let a = 2" })] }, { count: 1 });
  assert.ok(a.ok && a.questions[0].code.text === "let a = 1");
  assert.notEqual(a.questions[0].id, b.questions[0].id);
  assert.equal(validateQuiz({ questions: [mk(undefined)] }, { count: 1 }).questions[0].code, undefined);
  assert.equal(validateQuiz({ questions: [mk({ language: "js", text: "x\n".repeat(60) })] }, { count: 1 }).ok, false);
});

test("prompt kuis memuat aturan kode opsional", () => {
  assert.match(buildQuizPrompt({ content: "m", level: 1 }), /"code" OPSIONAL/);
});

test("penilai: soal bermasalah tidak lolos; verdict rusak dianggap lolos", () => {
  const qs = [{ id: 1 }, { id: 2 }, { id: 3 }];
  assert.deepEqual(applyVerdicts(qs, { verdicts: [{ index: 1, ok: false }, { index: 0, ok: true }] }).map((q) => q.id), [1, 3]);
  assert.equal(applyVerdicts(qs, null).length, 3);
});

test("tanya AI: jawaban dibersihkan dari HTML dan dibatasi panjangnya", () => {
  assert.equal(parseAnswer({ answer: "pendek" }).ok, false);
  const r = parseAnswer({ answer: `<b>Elemen</b> adalah bagian halaman. ${"x".repeat(1200)}`, sectionHeading: "<i>Tag</i>" });
  assert.ok(r.ok && !r.value.answer.includes("<b>") && r.value.answer.length <= 900);
  assert.equal(r.value.sectionHeading, "Tag");
});
