import test from "node:test";
import assert from "node:assert/strict";
import { conceptStats, scoreQuestion, scoreQuiz } from "../src/utils/quiz/scoring.js";

const single = { type: "multiple_choice", correctAnswers: ["A"], concept: "Props" };
const multi = { type: "multiple_answer", correctAnswers: ["A", "B"], concept: "State" };

test("multiple_choice benar dan salah", () => {
  assert.equal(scoreQuestion(single, ["A"]), 1);
  assert.equal(scoreQuestion(single, ["B"]), 0);
  assert.equal(scoreQuestion(single, []), 0);
  assert.equal(scoreQuestion(single, undefined), 0);
});

test("multiple_answer memberi nilai parsial", () => {
  assert.equal(scoreQuestion(multi, ["A", "B"]), 1);
  assert.equal(scoreQuestion(multi, ["A", "C"]), 0.5);
  assert.equal(scoreQuestion(multi, ["C", "D"]), 0);
});

test("memilih lebih banyak dari jumlah benar dikenai penalti", () => {
  assert.ok(scoreQuestion(multi, ["A", "B", "C", "D"]) < 1);
});

test("scoreQuiz menghitung persentase", () => {
  const r = scoreQuiz([single, multi], [["A"], ["A", "C"]]);
  assert.equal(r.percentage, 75);
  assert.equal(r.total, 2);
});

test("scoreQuiz aman untuk data kosong", () => {
  assert.equal(scoreQuiz([], []).percentage, 0);
});

test("conceptStats mengelompokkan per konsep", () => {
  const stats = conceptStats([single, multi, single], [["A"], ["A", "C"], ["B"]]);
  const props = stats.find((s) => s.concept === "Props");
  const state = stats.find((s) => s.concept === "State");
  assert.deepEqual(props, { concept: "Props", earned: 1, total: 2 });
  assert.deepEqual(state, { concept: "State", earned: 0.5, total: 1 });
});
