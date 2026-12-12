import test from "node:test";
import assert from "node:assert/strict";
import { validateQuery } from "../src/middlewares/validate.js";
import { parseIds } from "../src/utils/helper.js";

const makeRes = () => {
  const res = { statusCode: 200 };
  res.status = (c) => ((res.statusCode = c), res);
  res.json = (b) => ((res.body = b), res);
  return res;
};

test("validateQuery bekerja dengan req.query yang hanya getter (Express 5)", () => {
  const req = {};
  Object.defineProperty(req, "query", { get: () => ({ level: "2" }), configurable: true });

  const schema = { validate: (v) => ({ value: { level: Number(v.level) } }) };
  let called = false;

  validateQuery(schema)(req, makeRes(), () => (called = true));

  assert.equal(called, true);
  assert.deepEqual(req.query, { level: 2 });
});

test("validateQuery membalas 400 saat tidak valid", () => {
  const req = { query: {} };
  const schema = { validate: () => ({ error: { details: [{ message: "salah" }] } }) };
  const res = makeRes();

  validateQuery(schema)(req, res, () => assert.fail("tidak boleh lanjut"));

  assert.equal(res.statusCode, 400);
  assert.equal(res.body.success, false);
  assert.deepEqual(res.body.errors, ["salah"]);
});

test("parseIds menerima angka dan teks aman", () => {
  assert.deepEqual(parseIds(35363, 1, "2"), { tID: "35363", uID: "1", lvl: 2 });
  assert.deepEqual(parseIds("react-basic", "student01", 1), {
    tID: "react-basic",
    uID: "student01",
    lvl: 1,
  });
});

test("parseIds menolak ID berbahaya atau level di luar rentang", () => {
  assert.equal(parseIds("../etc", 1, 1), null);
  assert.equal(parseIds(1, "a b", 1), null);
  assert.equal(parseIds(1, 1, 5), null);
  assert.equal(parseIds("", 1, 1), null);
  assert.equal(parseIds(1, undefined, 1), null);
});
