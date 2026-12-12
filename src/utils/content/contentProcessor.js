import { splitMarkdownSections } from "./markdown.js";

const ENTITIES = {
  "&amp;": "&",
  "&lt;": "<",
  "&gt;": ">",
  "&quot;": '"',
  "&apos;": "'",
  "&#39;": "'",
  "&nbsp;": " ",
};

const fromCodePoint = (n) => {
  try {
    return String.fromCodePoint(n);
  } catch {
    return "";
  }
};

const decodeEntities = (s) =>
  s
    .replace(/&(amp|lt|gt|quot|apos|nbsp|#39);/g, (m) => ENTITIES[m] ?? m)
    .replace(/&#x([0-9a-f]+);/gi, (_, h) => fromCodePoint(parseInt(h, 16)))
    .replace(/&#(\d+);/g, (_, d) => fromCodePoint(Number(d)));

/** HTML materi -> teks bersih. Judul h1-h6 ditandai dengan "## ". */
export const htmlToPlainText = (html = "") => {
  if (typeof html !== "string" || !html) return "";

  const text = html
    .replace(/<!--[\s\S]*?-->/g, "")
    .replace(/<(script|style|noscript)[\s\S]*?<\/\1>/gi, "")
    .replace(
      /<h[1-6][^>]*>([\s\S]*?)<\/h[1-6]>/gi,
      (_, inner) => `\n\n## ${inner.replace(/<[^>]+>/g, "").trim()}\n`
    )
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/<li[^>]*>/gi, "\n- ")
    .replace(/<\/(p|div|li|tr|ul|ol|pre|table|blockquote)>/gi, "\n")
    .replace(/<[^>]+>/g, "");

  return decodeEntities(text)
    .replace(/[ \t\f\v]+/g, " ")
    .replace(/ ?\n ?/g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
};

/** Memecah teks menjadi bagian-bagian berdasarkan judul "## ". */
export const splitSections = (text = "", fallbackTitle = "") => {
  const sections = [];
  let current = { heading: fallbackTitle, lines: [] };

  const flush = () => {
    const body = current.lines.join("\n").trim();
    if (body) sections.push({ heading: current.heading, body });
  };

  for (const line of text.split("\n")) {
    const match = line.match(/^##\s+(.+)$/);
    if (match) {
      flush();
      current = { heading: match[1].trim(), lines: [] };
    } else {
      current.lines.push(line);
    }
  }
  flush();

  return sections;
};

// Memotong di tengah blok kode meninggalkan pagar yang tidak tertutup; tutup agar AI tidak bingung.
const closeFences = (text) =>
  (text.match(/^ {0,3}(```|~~~)/gm) || []).length % 2 ? `${text}\n\`\`\`` : text;

/**
 * Membagi anggaran karakter ke semua bagian sehingga seluruh materi terwakili,
 * bukan hanya bagian awal. Bagian pendek diambil utuh, sisanya dibagi rata.
 */
export const fitSections = (sections, maxChars = 10000) => {
  const items = sections.map((s, i) => ({
    i,
    heading: s.heading,
    body: s.body,
    len: s.body.length + s.heading.length + 4,
  }));

  const allocation = new Map();
  let remaining = maxChars;
  let left = items.length;

  for (const item of [...items].sort((a, b) => a.len - b.len)) {
    const share = Math.floor(remaining / left);
    const take = Math.min(item.len, share);
    allocation.set(item.i, take);
    remaining -= take;
    left -= 1;
  }

  const parts = items
    .map((item) => {
      const head = item.heading ? `## ${item.heading}\n` : "";
      const bodyBudget = Math.max(0, allocation.get(item.i) - head.length);
      const body =
        item.body.length > bodyBudget
          ? `${closeFences(item.body.slice(0, bodyBudget).replace(/\s+\S*$/, ""))}…`
          : item.body;
      return head + body;
    })
    .filter(Boolean);

  return {
    text: parts.join("\n\n"),
    headings: [
      ...new Set(sections.filter((s) => !s.intro).map((s) => s.heading).filter(Boolean)),
    ],
  };
};

const tokenize = (s = "") => s.toLowerCase().match(/[a-z0-9à-ÿ]{3,}/g) || [];

/** Memilih bagian materi yang paling relevan dengan sebuah query. */
export const pickRelevantSection = (sections, query, maxChars = 2500) => {
  if (!sections.length) return null;

  const queryTokens = new Set(tokenize(query));
  let best = { section: sections[0], score: 0 };

  for (const section of sections) {
    const headingTokens = new Set(tokenize(section.heading));
    const bodyTokens = new Set(tokenize(section.body));
    let score = 0;

    for (const t of queryTokens) {
      if (headingTokens.has(t)) score += 3;
      if (bodyTokens.has(t)) score += 1;
    }

    if (score > best.score) best = { section, score };
  }

  return {
    heading: best.section.heading,
    text: best.section.body.slice(0, maxChars),
    score: best.score,
  };
};

const norm = (s = "") => String(s).toLowerCase().replace(/\s+/g, " ").trim();

/**
 * Menyamakan konsep dari AI dengan judul bagian materi, agar penguasaan per
 * konsep tidak terpecah oleh variasi penulisan. Bila materi hanya punya satu
 * bagian, konsep dari AI dipakai apa adanya.
 */
export const resolveConcept = (raw, allSections, question = "") => {
  const sections = allSections.filter((s) => !s.intro);
  const headings = sections.map((s) => s.heading).filter(Boolean);
  const given = String(raw || "").trim();

  if (headings.length < 2) return given || headings[0] || "Umum";

  const n = norm(given);
  const exact = headings.find((h) => norm(h) === n);
  if (exact) return exact;

  if (n.length >= 4) {
    const partial = headings.find((h) => norm(h).includes(n) || n.includes(norm(h)));
    if (partial) return partial;
  }

  const best = pickRelevantSection(sections, `${given} ${question}`);
  // Tanpa kemiripan sama sekali, lebih baik mempertahankan konsep dari AI
  // daripada menempelkan judul bagian yang salah.
  if (best && best.score > 0 && best.heading) return best.heading;
  return given || headings[0];
};

/**
 * Materi dari penyedia mana pun menjadi daftar bagian.
 * Markdown dipecah per judul "##"; HTML (mode LMS) lewat teks polos.
 */
export const materialToSections = (tutorial, fallbackTitle = "") => {
  const title = tutorial?.title || fallbackTitle;
  if (tutorial?.format === "markdown") {
    return splitMarkdownSections(tutorial.content || "", title);
  }

  const plain = htmlToPlainText(tutorial?.content || "");
  return plain ? splitSections(plain, title) : [];
};
