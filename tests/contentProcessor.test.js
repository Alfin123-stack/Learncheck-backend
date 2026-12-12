import test from "node:test";
import assert from "node:assert/strict";
import {
  fitSections,
  htmlToPlainText,
  pickRelevantSection,
  splitSections,
} from "../src/utils/content/contentProcessor.js";

const html = `
<h2>Pengenalan React</h2><p>React adalah library &amp; UI.</p>
<script>alert(1)</script>
<h3>Komponen</h3><ul><li>Function component</li><li>Props</li></ul>
<h3>State</h3><p>State menyimpan data yang berubah.</p>`;

test("htmlToPlainText menghapus tag, script, dan mendekode entitas", () => {
  const text = htmlToPlainText(html);
  assert.ok(!text.includes("<"));
  assert.ok(!text.includes("alert"));
  assert.ok(text.includes("React adalah library & UI."));
  assert.ok(text.includes("## Komponen"));
  assert.ok(text.includes("- Props"));
});

test("splitSections memecah berdasarkan judul", () => {
  const sections = splitSections(htmlToPlainText(html), "Fallback");
  assert.deepEqual(
    sections.map((s) => s.heading),
    ["Pengenalan React", "Komponen", "State"]
  );
});

test("splitSections memakai judul fallback untuk teks sebelum judul pertama", () => {
  const sections = splitSections("Pembuka\n\n## A\nisi A", "Judul Utama");
  assert.equal(sections[0].heading, "Judul Utama");
  assert.equal(sections[1].heading, "A");
});

test("fitSections menjaga semua judul dan tidak melewati anggaran", () => {
  const long = "kata ".repeat(2000);
  const sections = [
    { heading: "Satu", body: long },
    { heading: "Dua", body: "pendek" },
    { heading: "Tiga", body: long },
  ];
  const { text, headings } = fitSections(sections, 1000);
  assert.deepEqual(headings, ["Satu", "Dua", "Tiga"]);
  assert.ok(text.length <= 1050, `panjang ${text.length}`);
  assert.ok(text.includes("## Dua\npendek"));
  assert.ok(text.includes("## Tiga"));
});

test("fitSections mengambil bagian pendek secara utuh bila anggaran cukup", () => {
  const sections = [{ heading: "A", body: "isi" }];
  assert.equal(fitSections(sections, 500).text, "## A\nisi");
});

test("pickRelevantSection memilih bagian yang paling cocok", () => {
  const sections = splitSections(htmlToPlainText(html), "Fallback");
  const best = pickRelevantSection(sections, "apa itu state data berubah");
  assert.equal(best.heading, "State");
  assert.ok(best.score > 0);
});

test("pickRelevantSection mengembalikan null untuk daftar kosong", () => {
  assert.equal(pickRelevantSection([], "x"), null);
});
