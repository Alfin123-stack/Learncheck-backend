import test from "node:test";
import assert from "node:assert/strict";
import {
  mergeIntoBank,
  normalizeText,
  pickFromBank,
  questionId,
} from "../src/utils/quiz/quizBankLogic.js";

const q = (text) => ({ question: text });

test("questionId stabil terhadap huruf besar dan spasi", () => {
  assert.equal(questionId("Apa  itu  State?"), questionId("apa itu state?"));
  assert.notEqual(questionId("A"), questionId("B"));
  assert.equal(normalizeText("  A   B "), "a b");
});

test("mergeIntoBank menghapus duplikat dan membatasi ukuran", () => {
  const bank = mergeIntoBank([], [q("satu"), q("dua"), q("satu")]);
  assert.equal(bank.length, 2);
  assert.ok(bank.every((b) => b.id));

  const capped = mergeIntoBank(bank, [q("tiga"), q("empat")], 3);
  assert.equal(capped.length, 3);
  assert.equal(capped[0].question, "tiga");
});

test("pickFromBank mengambil soal yang belum dilihat", () => {
  const bank = mergeIntoBank([], [q("a"), q("b"), q("c"), q("d")]);
  const seen = new Set([bank[0].id]);
  const picked = pickFromBank(bank, seen, 3);
  assert.equal(picked.length, 3);
  assert.ok(picked.every((p) => !seen.has(p.id)));
});

test("pickFromBank mengembalikan null bila soal belum cukup", () => {
  const bank = mergeIntoBank([], [q("a"), q("b"), q("c")]);
  assert.equal(pickFromBank(bank, new Set([bank[0].id]), 3), null);
});
