import { scanLines, extractToc } from "../../utils/content/markdown.js";

const SAFE_SLUG = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const MAX_CONTEXT_CHARS = 10000;

/** Memeriksa satu materi. Mengembalikan { errors, warnings } berupa teks. */
export const lintMaterial = (m) => {
  const errors = [];
  const warnings = [];
  const where = m.file || m.slug;
  const err = (t) => errors.push(`${where}: ${t}`);
  const warn = (t) => warnings.push(`${where}: ${t}`);

  if (!SAFE_SLUG.test(m.slug) || m.slug.length > 64 || m.slug.startsWith("cat-")) {
    err(`slug "${m.slug}" tidak valid (huruf kecil, angka, tanda minus; maksimal 64; tidak diawali "cat-")`);
  }
  if (!m.title) err("front matter wajib memuat title");
  if (!m.summary) warn("sebaiknya ada summary singkat");

  const toc = extractToc(m.content);
  const h2 = toc.filter((t) => t.level === 2);
  if (h2.length < 2) err("minimal 2 judul `##` agar deteksi konsep lemah berguna");
  if (h2.length > 8) warn(`ada ${h2.length} judul \`##\`; 3-6 lebih mudah dikuis`);
  if (toc.some((t) => t.level === 1)) warn("hindari judul `#` di isi; judul materi sudah ada di front matter");

  const seen = new Set();
  for (const t of h2) {
    const key = t.title.toLowerCase();
    if (seen.has(key)) err(`judul \`##\` ganda: "${t.title}"`);
    seen.add(key);
  }

  if (m.wordCount < 200) err(`terlalu pendek (${m.wordCount} kata, minimal 200)`);
  else if (m.wordCount < 400) warn(`pendek (${m.wordCount} kata); target 600-1.500 kata`);
  else if (m.wordCount > 2000) warn(`panjang (${m.wordCount} kata); target 600-1.500 kata`);
  if (m.content.length > MAX_CONTEXT_CHARS) {
    warn(`isi ${m.content.length} karakter; AI hanya membaca ringkasan hingga ${MAX_CONTEXT_CHARS} karakter`);
  }

  const lines = scanLines(m.content);
  let prev = "";
  for (const l of lines) {
    if (l.fenceOpen) {
      const info = l.text.replace(/^ {0,3}(`{3,}|~{3,})/, "").trim();
      if (!info) err(`blok kode tanpa bahasa di baris ${l.line}`);
    }
    if (!l.inFence) {
      if (/!\[\s*\]\(/.test(l.text)) err(`gambar tanpa teks alternatif di baris ${l.line}`);
      const plain = l.text.replace(/`[^`]*`/g, "");
      if (/<\/?[A-Za-z][^>]*>/.test(plain)) err(`HTML mentah tidak didukung (baris ${l.line})`);
      if (
        /^(=+|-{2,})[ \t]*$/.test(l.text) &&
        prev.trim() &&
        !/^\s*([-*+>|]|\d+\.|#)/.test(prev)
      ) {
        err(`judul garis-bawah di baris ${l.line}; pakai "#" atau "##"`);
      }
    }
    prev = l.inFence ? "" : l.text;
  }
  if (lines.some((l) => l.inFence) && lines.at(-1)?.inFence && !/^ {0,3}(`{3,}|~{3,})\s*$/.test(lines.at(-1).text)) {
    err("pagar kode tidak ditutup");
  }

  return { errors, warnings };
};

export const lintLibrary = (library) => {
  const errors = [];
  const warnings = [];
  const slugs = new Map();

  for (const course of library.courses) {
    if (!course.title) errors.push(`${course.slug}/kelas.md: wajib memuat title`);
    if (!course.materials.length) warnings.push(`${course.slug}: kelas belum punya materi`);

    for (const m of course.materials) {
      if (slugs.has(m.slug)) {
        errors.push(`${m.file}: slug "${m.slug}" sudah dipakai oleh ${slugs.get(m.slug)}`);
      }
      slugs.set(m.slug, m.file);

      const r = lintMaterial(m);
      errors.push(...r.errors);
      warnings.push(...r.warnings);
    }
  }
  return { errors, warnings };
};
