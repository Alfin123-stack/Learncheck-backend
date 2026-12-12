const norm = (s = "") =>
  String(s)
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s]/gu, " ")
    .replace(/\s+/g, " ")
    .trim();

/** True bila petunjuk mengutip teks sebuah opsi (kemungkinan membocorkan jawaban). */
export const leaksOption = (hint, options = [], minLength = 12) => {
  const h = norm(hint);
  return options.some((o) => {
    const t = norm(o);
    return t.length >= minLength && h.includes(t);
  });
};
