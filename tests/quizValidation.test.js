import test from "node:test";
import assert from "node:assert/strict";
import { validateQuiz } from "../src/utils/quiz/quizValidation.js";

const opt = (text, isCorrect, feedback = "ok") => ({ text, isCorrect, feedback });

const makeQ = (overrides = {}) => ({
  question: "Apa fungsi props di React?",
  type: "multiple_choice",
  concept: "Props",
  explanation: "Props mengirim data.",
  options: {
    A: opt("Mengirim data ke komponen anak", true),
    B: opt("Menyimpan state internal", false),
    C: opt("Membuat route", false),
    D: opt("Mengatur CSS", false),
    E: opt("Menjalankan server", false),
  },
  ...overrides,
});

const three = () => [
  makeQ(),
  makeQ({ question: "Apa itu state?" }),
  makeQ({ question: "Apa itu JSX?" }),
];

test("menerima daftar soal valid dan memberi id", () => {
  const r = validateQuiz({ questions: three() }, { count: 3 });
  assert.equal(r.ok, true);
  assert.equal(r.questions.length, 3);
  assert.ok(r.questions[0].id);
});

test("menerima array langsung dan memotong sesuai count", () => {
  const r = validateQuiz([...three(), makeQ({ question: "Soal keempat?" })], { count: 3 });
  assert.equal(r.ok, true);
  assert.equal(r.questions.length, 3);
});

test("menolak keluaran yang bukan daftar", () => {
  assert.equal(validateQuiz({ foo: 1 }).ok, false);
  assert.equal(validateQuiz(null).ok, false);
});

test("multiple_choice dengan 2 jawaban benar ditolak", () => {
  const bad = makeQ();
  bad.options.B.isCorrect = true;
  const r = validateQuiz([bad], { count: 1 });
  assert.equal(r.ok, false);
  assert.match(r.errors.join(" "), /tepat 1 jawaban benar/);
});

test("multiple_answer dengan 1 jawaban benar dikonversi menjadi multiple_choice", () => {
  const r = validateQuiz([makeQ({ type: "multiple_answer" })], { count: 1 });
  assert.equal(r.ok, true);
  assert.equal(r.questions[0].type, "multiple_choice");
});

test("multiple_answer dengan 4 jawaban benar ditolak", () => {
  const q = makeQ({ type: "multiple_answer" });
  ["A", "B", "C", "D"].forEach((k) => (q.options[k].isCorrect = true));
  assert.equal(validateQuiz([q], { count: 1 }).ok, false);
});

test("opsi duplikat ditolak", () => {
  const q = makeQ();
  q.options.C.text = q.options.B.text;
  assert.equal(validateQuiz([q], { count: 1 }).ok, false);
});

test("opsi 'semua jawaban benar' ditolak", () => {
  const q = makeQ();
  q.options.E.text = "Semua jawaban di atas benar";
  assert.equal(validateQuiz([q], { count: 1 }).ok, false);
});

test("tanpa jawaban benar ditolak", () => {
  const q = makeQ();
  q.options.A.isCorrect = false;
  assert.equal(validateQuiz([q], { count: 1 }).ok, false);
});

test("isCorrect bertipe string diubah menjadi boolean", () => {
  const q = makeQ();
  q.options.A.isCorrect = "true";
  q.options.B.isCorrect = "false";
  assert.equal(validateQuiz([q], { count: 1 }).ok, true);
});

test("opsi dalam bentuk array diberi huruf A, B, C...", () => {
  const q = makeQ();
  q.options = Object.values(q.options);
  const r = validateQuiz([q], { count: 1 });
  assert.equal(r.ok, true);
  assert.deepEqual(Object.keys(r.questions[0].options), ["A", "B", "C", "D", "E"]);
});

test("feedback kosong diberi teks bawaan dan concept kosong memakai default", () => {
  const q = makeQ({ concept: "" });
  q.options.B.feedback = "";
  const r = validateQuiz([q], { count: 1, defaultConcept: "React Dasar" });
  assert.equal(r.questions[0].concept, "React Dasar");
  assert.equal(r.questions[0].options.B.feedback, "Jawaban ini kurang tepat.");
});

test("soal yang sudah ada di bank ditolak sebagai duplikat", () => {
  const first = validateQuiz([makeQ()], { count: 1 }).questions[0];
  const r = validateQuiz([makeQ()], { count: 1, existingIds: new Set([first.id]) });
  assert.equal(r.ok, false);
});

test("jumlah soal valid kurang dari count menghasilkan ok=false", () => {
  const r = validateQuiz([makeQ()], { count: 3 });
  assert.equal(r.ok, false);
  assert.equal(r.questions.length, 1);
});
