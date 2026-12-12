export const stripFences = (text = "") =>
  String(text)
    .trim()
    .replace(/^```(?:json)?\s*/i, "")
    .replace(/\s*```$/, "")
    .trim();

/** Mengambil JSON dari keluaran LLM, toleran terhadap pagar kode dan teks tambahan. */
export const extractJSON = (text) => {
  const cleaned = stripFences(text);
  if (!cleaned) return null;

  try {
    return JSON.parse(cleaned);
  } catch {
    // lanjut ke ekstraksi manual
  }

  const start = cleaned.search(/[[{]/);
  if (start === -1) return null;

  const close = cleaned[start] === "{" ? "}" : "]";
  const end = cleaned.lastIndexOf(close);
  if (end <= start) return null;

  try {
    return JSON.parse(cleaned.slice(start, end + 1));
  } catch {
    return null;
  }
};
