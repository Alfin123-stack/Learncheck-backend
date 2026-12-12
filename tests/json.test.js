import test from "node:test";
import assert from "node:assert/strict";
import { extractJSON } from "../src/utils/llm/json.js";

test("mem-parse JSON biasa", () => {
  assert.deepEqual(extractJSON('{"a":1}'), { a: 1 });
});

test("membuang pagar kode markdown", () => {
  assert.deepEqual(extractJSON('```json\n{"a":1}\n```'), { a: 1 });
});

test("mengambil JSON dari teks tambahan", () => {
  assert.deepEqual(extractJSON('Berikut hasilnya: {"a":[1,2]} semoga membantu'), { a: [1, 2] });
  assert.deepEqual(extractJSON("hasil [1,2,3] selesai"), [1, 2, 3]);
});

test("mengembalikan null bila tidak ada JSON valid", () => {
  assert.equal(extractJSON(""), null);
  assert.equal(extractJSON("tidak ada json"), null);
  assert.equal(extractJSON("{rusak"), null);
});
