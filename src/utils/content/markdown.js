/**
 * Pemroses Markdown murni (tanpa dependensi) untuk materi.
 * Aturan: judul bagian (konsep) = "## ", sub-judul "###" ikut bagian induknya.
 * Semua pemindai mengenali pagar kode agar "## komentar" di dalam kode tidak dianggap judul.
 */
const FENCE_OPEN = /^ {0,3}(`{3,}|~{3,})(.*)$/;
const HEADING = /^ {0,3}(#{1,6})[ \t]+(.+?)[ \t]*#*[ \t]*$/;

export const parseFrontMatter = (raw = "") => {
  const text = String(raw).replace(/^\uFEFF/, "").replace(/\r\n?/g, "\n");
  const m = text.match(/^---\n([\s\S]*?)\n---[ \t]*(?:\n|$)/);
  if (!m) return { meta: {}, body: text };

  const meta = {};
  for (const line of m[1].split("\n")) {
    const kv = line.match(/^([A-Za-z_][\w-]*):[ \t]*(.*)$/);
    if (!kv) continue;
    let value = kv[2].trim();
    if (/^(".*"|'.*')$/.test(value)) value = value.slice(1, -1);
    else if (/^-?\d+$/.test(value)) value = Number(value);
    meta[kv[1]] = value;
  }
  return { meta, body: text.slice(m[0].length) };
};

/** Memindai baris dan menandai mana yang berada di dalam pagar kode. */
export const scanLines = (body = "") => {
  let fence = null;
  return String(body)
    .split("\n")
    .map((text, i) => {
      const open = text.match(FENCE_OPEN);
      let inFence = Boolean(fence);
      let opening = false;

      if (open) {
        if (!fence) {
          fence = open[1][0];
          inFence = true;
          opening = true;
        } else if (open[1][0] === fence && open[2].trim() === "") {
          fence = null;
          inFence = true;
        }
      }
      return { line: i + 1, text, inFence, fenceOpen: opening };
    });
};

export const cleanHeading = (text = "") =>
  String(text)
    .replace(/!?\[([^\]]*)\]\([^)]*\)/g, "$1")
    .replace(/[*_`~]/g, "")
    .replace(/\s+/g, " ")
    .trim();

export const slugifyHeading = (text = "") => {
  const slug = cleanHeading(text)
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 48)
    .replace(/-+$/g, "");
  return slug || "bagian";
};

/** Daftar isi dari judul level 1-3. `line` dipakai klien untuk memetakan judul ke id. */
export const extractToc = (body = "") => {
  const used = new Map();
  const toc = [];

  for (const { line, text, inFence } of scanLines(body)) {
    if (inFence) continue;
    const m = text.match(HEADING);
    if (!m || m[1].length > 3) continue;

    const title = cleanHeading(m[2]);
    const base = slugifyHeading(title);
    const n = (used.get(base) || 0) + 1;
    used.set(base, n);

    toc.push({ id: n === 1 ? base : `${base}-${n}`, title, level: m[1].length, line });
  }
  return toc;
};

/**
 * Memecah materi menjadi bagian per judul "## ". Teks sebelum judul pertama menjadi
 * bagian pengantar (`intro: true`) yang tidak dihitung sebagai konsep.
 */
export const splitMarkdownSections = (body = "", fallbackTitle = "") => {
  const sections = [];
  let current = { heading: fallbackTitle, intro: true, lines: [] };

  const flush = () => {
    const text = current.lines.join("\n").trim();
    if (!text) return;
    sections.push(
      current.intro
        ? { heading: current.heading, body: text, intro: true }
        : { heading: current.heading, body: text }
    );
  };

  for (const { text, inFence } of scanLines(body)) {
    const m = !inFence && text.match(HEADING);
    if (m && m[1].length === 2) {
      flush();
      current = { heading: cleanHeading(m[2]), intro: false, lines: [] };
    } else {
      current.lines.push(text);
    }
  }
  flush();
  return sections;
};

const withoutCode = (body) =>
  scanLines(body)
    .filter((l) => !l.inFence)
    .map((l) => l.text)
    .join("\n");

export const countWords = (body = "") =>
  (withoutCode(body).match(/[\p{L}\p{N}][\p{L}\p{N}'’-]*/gu) || []).length;

export const readMinutes = (words) => Math.max(1, Math.ceil(words / 200));

/** Memecah teks polos (catatan) menjadi bagian "## Bagian N" bila belum punya judul. */
export const structurePlainText = (text = "", maxChars = 1500) => {
  const clean = String(text).replace(/\r\n?/g, "\n").trim();
  if (scanLines(clean).some((l) => !l.inFence && /^ {0,3}##[ \t]+\S/.test(l.text))) {
    return clean;
  }

  const paragraphs = clean.split(/\n{2,}/).map((p) => p.trim()).filter(Boolean);
  const chunks = [];
  let buf = "";

  for (const p of paragraphs) {
    if (buf && buf.length + p.length > maxChars) {
      chunks.push(buf);
      buf = "";
    }
    buf = buf ? `${buf}\n\n${p}` : p;
  }
  if (buf) chunks.push(buf);

  return chunks.map((c, i) => `## Bagian ${i + 1}\n\n${c}`).join("\n\n");
};
