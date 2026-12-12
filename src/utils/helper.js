const SAFE_ID = /^[A-Za-z0-9_-]{1,64}$/;

export const extractHeading = (html = "") => {
  if (!html) return null;

  const headingMatch =
    html.match(/<h1[^>]*>(.*?)<\/h1>/i) ||
    html.match(/<h2[^>]*>(.*?)<\/h2>/i) ||
    html.match(/<h3[^>]*>(.*?)<\/h3>/i);

  return headingMatch?.[1]?.trim() || null;
};

export const quizKey = (userId, tutorialId, level) =>
  `quiz_cache:${userId}:${tutorialId}:${level}`;

export const progressKey = (userId, tutorialId, level) =>
  `quiz_progress:${userId}:${tutorialId}:${level}`;

export const toBool = (v) => v === true || v === "true" || v === 1 || v === "1";

export const isSafeId = (value) => SAFE_ID.test(String(value ?? "").trim());

/**
 * Menormalkan ID dari request. ID boleh angka atau string aman
 * (huruf, angka, "_" dan "-"), sehingga contoh seperti "student01" valid.
 */
export const parseIds = (tutorialId, userId, level) => {
  const tID = String(tutorialId ?? "").trim();
  const uID = String(userId ?? "").trim();
  const lvl = Number(level);

  if (!SAFE_ID.test(tID) || !SAFE_ID.test(uID) || ![1, 2, 3, 4].includes(lvl)) {
    return null;
  }

  return { tID, uID, lvl };
};
