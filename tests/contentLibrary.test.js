import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { buildMaterial, loadLibrary } from "../src/services/content/contentLibrary.js";
import { lintLibrary, lintMaterial } from "../src/services/content/lint.js";
import { buildCustomMaterial, sanitizeNotes } from "../src/services/content/customMaterialService.js";

const raw = (title, body, extra = "") => `---\ntitle: ${title}\n${extra}---\n${body}`;
const words = (n) => Array.from({ length: n }, (_, i) => `kata${i}`).join(" ");
const good = `${words(220)}\n\n## A\n\n${words(120)}\n\n## B\n\n${words(120)}\n`;

test("buildMaterial: slug dari nama berkas, versi berubah saat isi berubah", () => {
  const a = buildMaterial({ course: "k", file: "01-halo-dunia.md", raw: raw("Halo", good) });
  const b = buildMaterial({ course: "k", file: "01-halo-dunia.md", raw: raw("Halo", good + "tambahan") });
  assert.equal(a.slug, "halo-dunia");
  assert.equal(a.order, 1);
  assert.notEqual(a.version, b.version);
  assert.equal(a.toc.filter((t) => t.level === 2).length, 2);
});

test("lint: materi baik lolos, materi buruk ditandai", () => {
  const ok = buildMaterial({ course: "k", file: "01-ok.md", raw: raw("OK", good) });
  assert.deepEqual(lintMaterial(ok).errors, []);

  const bad = buildMaterial({
    course: "k",
    file: "02-bad.md",
    raw: raw("Bad", `Pendek.\n\n## Satu\n\n\`\`\`\nkode\n\`\`\`\n\n![](a.png)\n\n<div>html</div>\n\nJudul\n===\n`),
  });
  const { errors } = lintMaterial(bad);
  const all = errors.join("\n");
  assert.match(all, /minimal 2 judul/);
  assert.match(all, /terlalu pendek/);
  assert.match(all, /tanpa bahasa/);
  assert.match(all, /teks alternatif/);
  assert.match(all, /HTML mentah/);
  assert.match(all, /garis-bawah/);
});

test("lint: judul ## ganda dan slug ganda antarmateri", () => {
  const dup = buildMaterial({ course: "k", file: "01-dup.md", raw: raw("D", `${words(220)}\n\n## A\n\nx\n\n## A\n\ny\n`) });
  assert.match(lintMaterial(dup).errors.join(), /ganda/);

  const lib = {
    courses: [
      {
        slug: "k",
        title: "K",
        materials: [
          buildMaterial({ course: "k", file: "01-sama.md", raw: raw("A", good) }),
          buildMaterial({ course: "k", file: "02-sama.md", raw: raw("B", good) }),
        ],
      },
    ],
  };
  assert.match(lintLibrary(lib).errors.join(), /sudah dipakai/);
});

test("loadLibrary membaca folder kelas, urutan materi, dan tetangga", () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "lc-"));
  fs.mkdirSync(path.join(dir, "kelas-a"));
  fs.writeFileSync(path.join(dir, "kelas-a", "kelas.md"), "---\ntitle: Kelas A\n---\nDeskripsi");
  fs.writeFileSync(path.join(dir, "kelas-a", "02-dua.md"), raw("Dua", good));
  fs.writeFileSync(path.join(dir, "kelas-a", "01-satu.md"), raw("Satu", good));

  const lib = loadLibrary(dir);
  assert.equal(lib.courses[0].title, "Kelas A");
  assert.deepEqual(lib.courses[0].materials.map((m) => m.slug), ["satu", "dua"]);
  assert.ok(lib.bySlug.has("dua"));
  assert.deepEqual(loadLibrary(path.join(dir, "tidak-ada")).courses, []);
});

test("materi bawaan di content/ lulus lint tanpa galat", async () => {
  const { env } = await import("../src/config/env.js");
  const lib = loadLibrary(env.contentDir);
  assert.ok(lib.courses.length >= 1);
  assert.deepEqual(lintLibrary(lib).errors, []);
});

test("catatan: HTML dibersihkan, judul otomatis, id acak berawalan cat-", () => {
  assert.equal(sanitizeNotes('Halo <script>alert(1)</script><b>dunia</b>'), "Halo dunia");
  const m = buildCustomMaterial({ ownerId: "u1", title: "", text: `${words(200)}\n\n${words(200)}` });
  assert.match(m.id, /^cat-[a-f0-9]{16}$/);
  assert.match(m.content, /^## Bagian 1/);
  assert.equal(m.format, "markdown");
  assert.ok(m.title.length > 0);
});
