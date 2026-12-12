import { questionId } from "./quizBankLogic.js";

const LETTERS = ["A", "B", "C", "D", "E"];
const TYPES = new Set(["multiple_choice", "multiple_answer"]);
const BAD_OPTION =
  /\b(semua (jawaban )?(di atas )?benar|semua (jawaban )?salah|tidak ada (jawaban )?(yang )?benar|all of the above|none of the above)\b/i;

const asText = (v) => (typeof v === "string" ? v.trim() : "");

const asBool = (v) => {
  if (typeof v === "boolean") return v;
  if (v === "true") return true;
  if (v === "false") return false;
  return null;
};

const normalizeOptions = (raw) => {
  const entries = Array.isArray(raw)
    ? raw.map((opt, i) => [LETTERS[i], opt])
    : Object.entries(raw || {});

  return entries.map(([key, opt]) => ({
    key: /^\d+$/.test(String(key)) ? LETTERS[Number(key)] : String(key).toUpperCase(),
    text: asText(opt?.text),
    isCorrect: asBool(opt?.isCorrect),
    feedback: asText(opt?.feedback),
  }));
};

const MAX_CODE_LINES = 40;
const MAX_CODE_CHARS = 2000;

/** Kode pada soal: teks polos berbahasa aman, dibatasi panjangnya. Tidak ada HTML. */
export const normalizeCode = (raw) => {
  if (!raw || typeof raw !== "object") return { value: null };
  const text = typeof raw.text === "string" ? raw.text.replace(/\r\n?/g, "\n").replace(/^\n+|\s+$/g, "") : "";
  if (!text) return { value: null };
  if (text.length > MAX_CODE_CHARS || text.split("\n").length > MAX_CODE_LINES) {
    return { error: "blok kode terlalu panjang" };
  }

  const language = /^[A-Za-z0-9+#.-]{1,20}$/.test(raw.language || "")
    ? String(raw.language).toLowerCase()
    : "text";
  return { value: { language, text } };
};

const validateOne = (q, { defaultConcept }) => {
  const question = asText(q?.question);
  if (!question) return { error: "pertanyaan kosong" };

  let type = asText(q?.type);
  if (!TYPES.has(type)) return { error: `tipe soal tidak dikenal: ${type || "-"}` };

  const options = normalizeOptions(q?.options);
  if (options.length < 4 || options.length > 5)
    return { error: "jumlah opsi harus 4 atau 5" };

  if (options.some((o) => !o.text)) return { error: "ada opsi tanpa teks" };
  if (options.some((o) => o.isCorrect === null))
    return { error: "isCorrect harus boolean" };

  if (new Set(options.map((o) => o.key)).size !== options.length)
    return { error: "kunci opsi duplikat" };

  const texts = options.map((o) => o.text.toLowerCase());
  if (new Set(texts).size !== texts.length) return { error: "opsi duplikat" };
  if (options.some((o) => BAD_OPTION.test(o.text)))
    return { error: "opsi 'semua/tidak ada yang benar' tidak diperbolehkan" };

  const correct = options.filter((o) => o.isCorrect).length;
  if (correct === 0) return { error: "tidak ada jawaban benar" };

  if (type === "multiple_answer" && correct === 1) type = "multiple_choice";
  if (type === "multiple_choice" && correct !== 1)
    return { error: "multiple_choice harus tepat 1 jawaban benar" };
  if (type === "multiple_answer" && correct > 3)
    return { error: "multiple_answer maksimal 3 jawaban benar" };

  const code = normalizeCode(q?.code);
  if (code.error) return { error: code.error };

  return {
    value: {
      id: questionId(code.value ? `${question}\n${code.value.text}` : question),
      question,
      ...(code.value ? { code: code.value } : {}),
      type,
      concept: asText(q?.concept) || defaultConcept,
      explanation: asText(q?.explanation),
      options: Object.fromEntries(
        options.map((o) => [
          o.key,
          {
            text: o.text,
            isCorrect: o.isCorrect,
            feedback:
              o.feedback ||
              (o.isCorrect ? "Jawaban ini benar." : "Jawaban ini kurang tepat."),
          },
        ])
      ),
    },
  };
};

/**
 * Memvalidasi keluaran AI. Soal yang cacat dibuang; hasil dianggap ok bila
 * jumlah soal valid minimal `count`.
 */
export const validateQuiz = (
  raw,
  { count = 3, defaultConcept = "Umum", existingIds = new Set() } = {}
) => {
  const list = Array.isArray(raw) ? raw : raw?.questions;
  if (!Array.isArray(list)) {
    return { ok: false, questions: [], errors: ["keluaran bukan daftar soal"] };
  }

  const questions = [];
  const errors = [];
  const seen = new Set(existingIds);

  list.forEach((q, i) => {
    const { value, error } = validateOne(q, { defaultConcept });
    if (error) return errors.push(`soal ${i + 1}: ${error}`);
    if (seen.has(value.id)) return errors.push(`soal ${i + 1}: duplikat`);
    seen.add(value.id);
    questions.push(value);
  });

  const ok = questions.length >= count;
  return {
    ok,
    questions: questions.slice(0, count),
    errors: ok ? errors : [...errors, `hanya ${questions.length} soal valid dari ${count}`],
  };
};
