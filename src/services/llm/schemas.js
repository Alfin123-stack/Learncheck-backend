// Skema respons untuk Gemini (structured output). Groq memakai JSON mode.
const optionKeys = ["A", "B", "C", "D", "E"];

const optionSchema = {
  type: "OBJECT",
  properties: {
    text: { type: "STRING" },
    isCorrect: { type: "BOOLEAN" },
    feedback: { type: "STRING" },
  },
  required: ["text", "isCorrect", "feedback"],
};

export const quizSchema = {
  type: "OBJECT",
  properties: {
    questions: {
      type: "ARRAY",
      items: {
        type: "OBJECT",
        properties: {
          question: { type: "STRING" },
          type: { type: "STRING", enum: ["multiple_choice", "multiple_answer"] },
          concept: { type: "STRING" },
          explanation: { type: "STRING" },
          code: {
            type: "OBJECT",
            properties: { language: { type: "STRING" }, text: { type: "STRING" } },
            required: ["language", "text"],
          },
          options: {
            type: "OBJECT",
            properties: Object.fromEntries(optionKeys.map((k) => [k, optionSchema])),
            required: optionKeys,
          },
        },
        required: ["question", "type", "concept", "explanation", "options"],
      },
    },
  },
  required: ["questions"],
};

export const hintSchema = {
  type: "OBJECT",
  properties: { hint: { type: "STRING" } },
  required: ["hint"],
};

export const summarySchema = {
  type: "OBJECT",
  properties: {
    summary: { type: "STRING" },
    points: { type: "ARRAY", items: { type: "STRING" } },
  },
  required: ["summary", "points"],
};

export const askSchema = {
  type: "OBJECT",
  properties: { answer: { type: "STRING" }, sectionHeading: { type: "STRING" } },
  required: ["answer", "sectionHeading"],
};

export const judgeSchema = {
  type: "OBJECT",
  properties: {
    verdicts: {
      type: "ARRAY",
      items: {
        type: "OBJECT",
        properties: {
          index: { type: "INTEGER" },
          ok: { type: "BOOLEAN" },
          issue: { type: "STRING" },
        },
        required: ["index", "ok", "issue"],
      },
    },
  },
  required: ["verdicts"],
};
