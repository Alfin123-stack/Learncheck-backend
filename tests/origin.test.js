import test from "node:test";
import assert from "node:assert/strict";
import { isOriginAllowed } from "../src/utils/origin.js";

const allowed = ["https://app.test"];

test("tanpa Origin diizinkan (curl, server ke server)", () => {
  assert.equal(isOriginAllowed({ origin: undefined, host: "api.test", allowed }), true);
});

test("origin dalam daftar diizinkan", () => {
  assert.equal(isOriginAllowed({ origin: "https://app.test", host: "api.test", allowed }), true);
});

test("origin yang sama dengan host server diizinkan (Swagger UI)", () => {
  assert.equal(isOriginAllowed({ origin: "https://api.test", host: "api.test", allowed }), true);
});

test("origin asing ditolak, termasuk yang tidak valid", () => {
  assert.equal(isOriginAllowed({ origin: "https://evil.test", host: "api.test", allowed }), false);
  assert.equal(isOriginAllowed({ origin: "bukan-url", host: "api.test", allowed }), false);
  assert.equal(isOriginAllowed({ origin: "https://x.test", host: undefined, allowed }), false);
});
