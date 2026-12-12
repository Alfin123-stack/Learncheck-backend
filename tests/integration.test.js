// Tes integrasi: seluruh API HTTP dengan Redis dan LLM tiruan (tanpa jaringan).
// Dijalankan dengan --experimental-test-module-mocks (lihat script "test").
import test, { before, after } from "node:test";
import assert from "node:assert/strict";

process.env.ADMIN_API_KEY = "kunci-admin-uji";
process.env.QUIZ_JUDGE = "on";
process.env.ASK_DAILY_QUOTA = "30";

import { installFakes, prompts, store } from "./helpers/fakeInfra.js";

installFakes();

const { default: app } = await import("../src/app.js");

let server;
let base;
before(async () => {
  await new Promise((resolve) => {
    server = app.listen(0, "127.0.0.1", resolve);
  });
  base = `http://127.0.0.1:${server.address().port}/api`;
});
after(() => server.close());

const call = async (method, path, body, headers = {}) => {
  const res = await fetch(`${base}${path}`, {
    method,
    headers: { "content-type": "application/json", ...headers },
    body: body ? JSON.stringify(body) : undefined,
  });
  return { status: res.status, body: await res.json().catch(() => ({})) };
};
const ADMIN = { "x-admin-key": "kunci-admin-uji" };

// Bentuk soal seperti yang dikirim frontend (setelah normalizeQuiz).
const asClient = (q) => ({
  id: q.id,
  question: q.question,
  type: q.type,
  concept: q.concept,
  correctAnswers: Object.entries(q.options).filter(([, o]) => o.isCorrect).map(([k]) => k),
  options: Object.entries(q.options).map(([key, o]) => ({ key, text: o.text, isCorrect: o.isCorrect })),
});

const submit = (userId, tutorialId, level, quiz, answerFor) =>
  call("POST", "/quiz/history", {
    tutorialId,
    userId,
    level,
    score: 0,
    totalQuestions: quiz.length,
    quizData: quiz.map(asClient),
    userAnswers: quiz.map((q, i) => [answerFor(q, i)]),
  });

test("materi: daftar kelas, detail, dan galat 404 yang rapi", async () => {
  const courses = await call("GET", "/courses");
  assert.equal(courses.status, 200);
  assert.ok(courses.body.courses[0].materials.length >= 4);
  assert.ok(courses.body.courses[0].materials.every((m) => m.sectionCount >= 2), "sectionCount tersedia untuk progres baca");

  const mat = await call("GET", "/materials/css-dasar");
  assert.equal(mat.body.material.prev.slug, "html-dasar");
  assert.equal((await call("GET", "/materials/tidak-ada")).status, 404);
  assert.equal((await call("GET", "/materials/..%2Fetc")).status, 400);
  assert.equal((await call("GET", "/tutorial/heading?tutorialId=css-dasar")).body.heading, "CSS Dasar");
});

test("generate level 1: tiga soal valid, hanya soal yang lolos penilai masuk bank", async () => {
  const r = await call("POST", "/quiz/generate", { tutorialId: "html-dasar", userId: "u-gen", level: 1 });
  assert.equal(r.status, 200, JSON.stringify(r.body));
  assert.equal(r.body.quiz.length, 3);
  assert.equal(r.body.meta.source, "ai");
  assert.match(r.body.quiz[0].id, /^[a-f0-9]{12}$/);

  const bankKeys = [...store.keys()].filter((k) => k.startsWith("quiz_bank:html-dasar:1:"));
  assert.equal(bankKeys.length, 1, "kunci bank memuat versi materi");
  assert.equal(store.get(bankKeys[0]).length, 2, "soal pertama ditolak penilai");

  const concepts = new Set(r.body.quiz.map((q) => q.concept));
  for (const c of concepts) assert.ok(["Elemen dan tag", "Atribut", "Tag semantik", "Judul dan daftar"].includes(c), c);
});

test("alur penuh: riwayat -> insight -> jatuh tempo -> latihan -> level disarankan tidak berubah", async () => {
  const user = "u-flow";
  const gen = await call("POST", "/quiz/generate", { tutorialId: "css-dasar", userId: user, level: 1 });
  const quiz = gen.body.quiz;

  // Jawab salah semua (pilih B) agar semua konsep lemah.
  const saved = await submit(user, "css-dasar", 1, quiz, () => "B");
  assert.equal(saved.status, 200, JSON.stringify(saved.body));
  assert.equal(saved.body.entry.percentage, 0);

  const insights = (await call("GET", `/quiz/insights?userId=${user}&tutorialId=css-dasar`)).body.insights;
  assert.ok(insights.weakConcepts.length >= 1);
  assert.equal(insights.recommendedLevel.level, 1);

  // Jadwal ulasan: baru dijadwalkan besok, jadi belum jatuh tempo.
  assert.equal((await call("GET", `/review/due?userId=${user}`)).body.count, 0);
  const srsKey = `quiz_srs:${user}`;
  const srs = store.get(srsKey);
  assert.ok(Object.keys(srs).every((k) => k.startsWith("css-dasar::")));
  for (const v of Object.values(srs)) v.dueAt = new Date(Date.now() - 1000).toISOString();
  store.set(srsKey, srs);
  const due = (await call("GET", `/review/due?userId=${user}`)).body;
  assert.ok(due.count >= 1 && due.due[0].tutorialId === "css-dasar");

  // Latihan: hanya bagian konsep lemah yang dikirim ke AI.
  prompts.length = 0;
  const weak = insights.weakConcepts.map((c) => c.concept);
  const practice = await call("POST", "/quiz/generate", { tutorialId: "css-dasar", userId: user, level: 4 });
  assert.equal(practice.status, 200, JSON.stringify(practice.body));
  assert.equal(practice.body.meta.kind, "practice");
  assert.equal(practice.body.meta.level, 4);
  assert.ok(practice.body.quiz.every((q) => weak.includes(q.concept)));
  const prompt = prompts.at(-1);
  const excluded = ["Selektor dan aturan", "Box model", "Flexbox", "Satuan ukuran"].filter((h) => !weak.includes(h));
  for (const h of excluded) assert.ok(!prompt.includes(`## ${h}`), `bagian "${h}" tidak boleh ikut`);
  assert.match(prompt, /Hindari pertanyaan yang mirip/, "soal yang pernah salah dijadikan 'hindari'");

  // Menyelesaikan latihan dengan nilai sempurna tidak menaikkan level disarankan dan
  // tidak menjadikan latihan sebagai percobaan terakhir untuk rekomendasi.
  await submit(user, "css-dasar", 4, practice.body.quiz, () => "A");
  const after = (await call("GET", `/quiz/insights?userId=${user}&tutorialId=css-dasar`)).body.insights;
  assert.equal(after.recommendedLevel.level, 1);

  // Latihan butuh riwayat: pengguna baru ditolak dengan 409 yang jelas.
  const fresh = await call("POST", "/quiz/generate", { tutorialId: "css-dasar", userId: "u-baru", level: 4 });
  assert.equal(fresh.status, 409);
  assert.match(fresh.body.message, /Belum ada konsep/);
  assert.equal((await call("POST", "/quiz/generate", { tutorialId: "css-dasar", level: 4 })).status, 400);
});

test("tanya AI: jawaban dari materi, batas 3 per soal, validasi masukan", async () => {
  const body = (q, extra = {}) => ({
    tutorialId: "css-dasar", userId: "u-ask", questionId: "abc123def456", question: "Apa itu padding?",
    concept: "Box model", userQuestion: q, ...extra,
  });

  for (let i = 0; i < 3; i++) {
    const r = await call("POST", "/quiz/ask", body("Kenapa margin berbeda dari padding?"));
    assert.equal(r.status, 200, JSON.stringify(r.body));
    assert.equal(r.body.sectionHeading, "Box model");
  }
  const blocked = await call("POST", "/quiz/ask", body("Satu lagi dong"));
  assert.equal(blocked.status, 429);
  assert.match(blocked.body.message, /Batas pertanyaan/);

  // Soal lain milik pengguna yang sama tetap bisa.
  assert.equal((await call("POST", "/quiz/ask", body("Halo?", { questionId: "other0000000" }))).status, 200);

  assert.equal((await call("POST", "/quiz/ask", body("x"))).status, 400, "terlalu pendek");
  assert.equal((await call("POST", "/quiz/ask", body("y".repeat(301)))).status, 400, "terlalu panjang");
  assert.equal((await call("POST", "/quiz/ask", body("ok?", { history: Array(5).fill({ role: "user", text: "a" }) }))).status, 400);
  assert.equal((await call("POST", "/quiz/ask", { ...body("halo?"), extra: 1 })).status, 400, "field asing ditolak");
});

test("laporan: tiga pelapor berbeda memasukkan soal ke karantina; admin dapat memulihkan", async () => {
  const gen = await call("POST", "/quiz/generate", { tutorialId: "javascript-dasar", userId: "u-rep", level: 2 });
  const qid = gen.body.quiz[1].id;

  for (const u of ["r1", "r1", "r2"]) {
    const r = await call("POST", "/quiz/report", { tutorialId: "javascript-dasar", userId: u, questionId: qid, reason: "ambigu" });
    assert.equal(r.status, 200);
    assert.equal(r.body.quarantined, false);
  }
  const third = await call("POST", "/quiz/report", { tutorialId: "javascript-dasar", userId: "r3", questionId: qid, reason: "jawaban_salah" });
  assert.equal(third.body.reports, 3);
  assert.equal(third.body.quarantined, true);

  const bank = store.get([...store.keys()].find((k) => k.startsWith("quiz_bank:javascript-dasar:2:")));
  assert.ok(bank.some((q) => q.id === qid), "soal masih ada di bank mentah");

  assert.equal((await call("GET", "/admin/questions?tutorialId=javascript-dasar")).status, 401, "tanpa kunci admin");
  const listed = await call("GET", "/admin/questions?tutorialId=javascript-dasar&flagged=1", null, ADMIN);
  const row = listed.body.questions.find((q) => q.id === qid);
  assert.ok(row && row.retired && row.reports === 3);

  // Pengguna baru tidak lagi mendapat soal itu dari bank.
  const { getBank } = await import("../src/services/quizBankService.js");
  const ver = (await call("GET", "/materials/javascript-dasar")).body.material.version;
  assert.ok(!(await getBank("javascript-dasar", 2, ver)).some((q) => q.id === qid));

  await call("POST", `/admin/questions/${qid}/restore`, { tutorialId: "javascript-dasar" }, ADMIN);
  assert.ok((await getBank("javascript-dasar", 2, ver)).some((q) => q.id === qid));
  assert.equal((await call("POST", "/quiz/report", { tutorialId: "x", userId: "u", questionId: "bukan-hex", reason: "ambigu" })).status, 400);
});

test("statistik: kunci mencurigakan dikeluarkan otomatis setelah 30 percobaan", async () => {
  const gen = await call("POST", "/quiz/generate", { tutorialId: "dom-dan-event", userId: "u-stat", level: 1 });
  const quiz = gen.body.quiz;
  const target = quiz[1];

  for (let i = 0; i < 29; i++) await submit(`s${i}`, "dom-dan-event", 1, [target], () => "B");
  assert.ok(!(await call("GET", "/admin/questions?tutorialId=dom-dan-event&flagged=1", null, ADMIN)).body.questions.some((q) => q.id === target.id),
    "belum cukup percobaan");

  await submit("s29", "dom-dan-event", 1, [target], () => "B");
  const rows = (await call("GET", "/admin/questions?tutorialId=dom-dan-event&flagged=1", null, ADMIN)).body.questions;
  const row = rows.find((q) => q.id === target.id);
  assert.ok(row, "soal ditandai");
  assert.ok(row.flags.includes("kunci_mencurigakan"));
  assert.equal(row.retired, true);
  assert.equal(row.attempts, 30);
});

test("catatan jadi kuis: dibuat, dipecah per bagian, dan bisa dikuis", async () => {
  const text = Array.from({ length: 6 }, (_, i) => `Paragraf ${i + 1}. ${"Fotosintesis mengubah cahaya menjadi energi kimia. ".repeat(6)}`).join("\n\n");

  assert.equal((await call("POST", "/materials/custom", { userId: "u-cat", text: "pendek" })).status, 400);
  const made = await call("POST", "/materials/custom", { userId: "u-cat", title: "Biologi <b>dasar</b>", text });
  assert.equal(made.status, 201, JSON.stringify(made.body));
  assert.match(made.body.id, /^cat-[a-f0-9]{16}$/);
  assert.ok(made.body.sections >= 1);

  const heading = await call("GET", `/tutorial/heading?tutorialId=${made.body.id}`);
  assert.equal(heading.body.heading, "Biologi dasar");

  const quiz = await call("POST", "/quiz/generate", { tutorialId: made.body.id, userId: "u-cat", level: 1 });
  assert.equal(quiz.status, 200, JSON.stringify(quiz.body));
  assert.ok(quiz.body.quiz.every((q) => /^Bagian \d+$/.test(q.concept)));
  assert.equal((await call("GET", "/tutorial/heading?tutorialId=cat-0000000000000000")).status, 404);
});

test("validasi: level 5, ID berbahaya, dan mode lokal tidak memanggil API preferensi", async () => {
  assert.equal((await call("POST", "/quiz/generate", { tutorialId: "css-dasar", userId: "u", level: 5 })).status, 400);
  assert.equal((await call("POST", "/quiz/generate", { tutorialId: "../etc", userId: "u", level: 1 })).status, 400);
  assert.equal((await call("POST", "/quiz/generate", { tutorialId: "tidak-ada", userId: "u", level: 1 })).status, 404);
  const prefs = await call("GET", "/users/u-1/preferences");
  assert.equal(prefs.status, 200);
  assert.equal(prefs.body.data, null);
});
