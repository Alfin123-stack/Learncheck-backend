import test from "node:test";
import assert from "node:assert/strict";
import {
  cleanHeading,
  countWords,
  extractToc,
  parseFrontMatter,
  slugifyHeading,
  splitMarkdownSections,
  structurePlainText,
} from "../src/utils/content/markdown.js";
import { materialToSections, fitSections, resolveConcept } from "../src/utils/content/contentProcessor.js";

const DOC = `> Tujuan belajar: contoh.

## Elemen dan tag

Teks satu.

\`\`\`bash
## ini komentar, bukan judul
echo hi
\`\`\`

### Sub judul

Isi sub.

## Atribut

Teks dua.
`;

test("parseFrontMatter membaca kunci, angka, dan tanda kutip", () => {
  const { meta, body } = parseFrontMatter('---\ntitle: "Halo: dunia"\norder: 2\nslug: a-b\n---\nIsi\n');
  assert.deepEqual(meta, { title: "Halo: dunia", order: 2, slug: "a-b" });
  assert.equal(body, "Isi\n");
  assert.deepEqual(parseFrontMatter("tanpa front matter").meta, {});
});

test("slugifyHeading dan cleanHeading", () => {
  assert.equal(slugifyHeading("Elemen & Tag: Dasar!"), "elemen-tag-dasar");
  assert.equal(slugifyHeading("Çafé Ünik"), "cafe-unik");
  assert.equal(slugifyHeading("!!!"), "bagian");
  assert.equal(cleanHeading("Pakai **`const`** dan [tautan](http://x)"), "Pakai const dan tautan");
});

test("extractToc mengabaikan judul di dalam pagar kode dan memberi id unik", () => {
  const toc = extractToc(`${DOC}\n## Atribut\n`);
  assert.deepEqual(
    toc.map((t) => [t.id, t.level]),
    [["elemen-dan-tag", 2], ["sub-judul", 3], ["atribut", 2], ["atribut-2", 2]]
  );
  assert.ok(toc.every((t) => t.line > 0));
});

test("splitMarkdownSections: pecah per ##, ### ikut induk, komentar kode tidak memecah", () => {
  const s = splitMarkdownSections(DOC, "Judul Materi");
  assert.deepEqual(s.map((x) => x.heading), ["Judul Materi", "Elemen dan tag", "Atribut"]);
  assert.equal(s[0].intro, true);
  assert.match(s[1].body, /## ini komentar/);
  assert.match(s[1].body, /### Sub judul/);
  assert.equal(s[2].intro, undefined);
});

test("materialToSections: markdown vs html; fitSections tidak menghitung pengantar sebagai konsep", () => {
  const md = materialToSections({ format: "markdown", title: "T", content: DOC });
  assert.equal(fitSections(md, 5000).headings.join("|"), "Elemen dan tag|Atribut");

  const html = materialToSections({ title: "T", content: "<h2>Satu</h2><p>a</p><h2>Dua</h2><p>b</p>" });
  assert.deepEqual(html.map((x) => x.heading), ["Satu", "Dua"]);
  assert.deepEqual(materialToSections({ title: "T", content: "" }), []);
});

test("resolveConcept memetakan ke judul bagian dan mengabaikan pengantar", () => {
  const md = splitMarkdownSections(DOC, "Judul Materi");
  assert.equal(resolveConcept("atribut", md), "Atribut");
  assert.equal(resolveConcept("Judul Materi", md, "tag"), "Elemen dan tag");
});

test("fitSections menutup pagar kode yang terpotong", () => {
  const body = "```js\n" + "const a = 1;\n".repeat(200) + "```";
  const { text } = fitSections([{ heading: "A", body }], 200);
  assert.equal((text.match(/```/g) || []).length % 2, 0);
});

test("countWords tidak menghitung isi blok kode", () => {
  assert.equal(countWords("satu dua tiga\n```js\nconst x = 1 + 2 + 3\n```\nempat"), 4);
});

test("structurePlainText memberi judul Bagian N pada teks tanpa judul", () => {
  const out = structurePlainText(("Paragraf panjang. ".repeat(60) + "\n\n").repeat(3), 1200);
  assert.match(out, /^## Bagian 1/);
  assert.match(out, /## Bagian 2/);
  const withHeadings = "## A\n\nisi\n\n## B\n\nisi";
  assert.equal(structurePlainText(withHeadings), withHeadings);
});
