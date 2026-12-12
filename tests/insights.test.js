import test from "node:test";
import assert from "node:assert/strict";
import { buildInsights, recommendLevel, updateMastery } from "../src/utils/quiz/insights.js";

test("updateMastery menyimpan rasio pertama lalu merata-ratakan", () => {
  const first = updateMastery({}, [{ concept: "Props", earned: 1, total: 2 }]);
  assert.equal(first.Props.score, 0.5);
  assert.equal(first.Props.attempts, 1);

  const second = updateMastery(first, [{ concept: "Props", earned: 2, total: 2 }]);
  assert.equal(second.Props.score, 0.75);
  assert.equal(second.Props.attempts, 2);
});

test("updateMastery mengabaikan konsep tanpa soal", () => {
  assert.deepEqual(updateMastery({}, [{ concept: "X", earned: 0, total: 0 }]), {});
});

test("recommendLevel tanpa riwayat mulai dari level 1", () => {
  assert.equal(recommendLevel([]).level, 1);
});

test("recommendLevel naik, tetap, dan turun sesuai skor", () => {
  assert.equal(recommendLevel([{ level: 1, percentage: 90 }]).level, 2);
  assert.equal(recommendLevel([{ level: 3, percentage: 90 }]).level, 3);
  assert.equal(recommendLevel([{ level: 2, percentage: 60 }]).level, 2);
  assert.equal(recommendLevel([{ level: 2, percentage: 20 }]).level, 1);
  assert.equal(recommendLevel([{ level: 1, percentage: 10 }]).level, 1);
});

test("buildInsights memisahkan konsep lemah dan kuat", () => {
  const mastery = {
    Props: { score: 0.3, attempts: 2 },
    State: { score: 0.95, attempts: 1 },
    Hooks: { score: 0.7, attempts: 1 },
  };
  const r = buildInsights(mastery, [{ level: 1, percentage: 85 }]);
  assert.deepEqual(r.weakConcepts.map((c) => c.concept), ["Props"]);
  assert.deepEqual(r.strongConcepts.map((c) => c.concept), ["State"]);
  assert.equal(r.recommendedLevel.level, 2);
  assert.equal(r.lastScore, 85);
  assert.equal(r.attempts, 1);
});
