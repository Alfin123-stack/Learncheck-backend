import { createHash } from "node:crypto";

export const MAX_BANK_SIZE = 15;

export const normalizeText = (s) =>
  String(s ?? "")
    .toLowerCase()
    .replace(/\s+/g, " ")
    .trim();

export const questionId = (text) =>
  createHash("sha1").update(normalizeText(text)).digest("hex").slice(0, 12);

export const shuffle = (arr, rng = Math.random) => {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
};

/** Menggabungkan soal baru ke bank (tanpa duplikat, terbaru di depan). */
export const mergeIntoBank = (bank, incoming, max = MAX_BANK_SIZE) => {
  const seen = new Set();
  const merged = [];

  for (const q of [...incoming, ...bank]) {
    const id = q.id || questionId(q.question);
    if (seen.has(id)) continue;
    seen.add(id);
    merged.push({ ...q, id });
  }

  return merged.slice(0, max);
};

/** Mengambil soal yang belum pernah dilihat user. Null bila belum cukup. */
export const pickFromBank = (bank, seenIds, count, rng = Math.random) => {
  const unseen = bank.filter((q) => !seenIds.has(q.id));
  if (unseen.length < count) return null;
  return shuffle(unseen, rng).slice(0, count);
};
