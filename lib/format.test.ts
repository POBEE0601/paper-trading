import test from "node:test";
import assert from "node:assert/strict";
import { won, price, tone, pct, signed } from "./format.ts";

test("원화와 달러 표시", () => {
  assert.equal(won(1234567.6), "1,234,568원");
  assert.equal(price(1500, "KRW"), "1,500원");
  assert.equal(price(12.3456, "USD"), "$12.35");
});
test("부호와 색 톤", () => {
  assert.equal(tone(1), "up");
  assert.equal(tone(-1), "down");
  assert.equal(tone(0), "");
  assert.equal(signed(500), "+500원");
  assert.equal(signed(-500), "-500원");
  assert.equal(pct(-0.0001), "0.00");
  assert.equal(pct(1.234), "1.23");
});
