import { test } from "node:test";
import assert from "node:assert/strict";
import { holidayOf, XMAS_CASH, xmasDays, xmasOpen, xmasVisible } from "./holiday.ts";

test("크리스마스·연말·새해 테마는 날짜에 맞춰 바뀐다", () => {
  assert.equal(holidayOf("2026-12-23"), null);
  assert.equal(holidayOf("2026-12-24"), "christmas");
  assert.equal(holidayOf("2026-12-25"), "christmas");
  assert.equal(holidayOf("2026-12-26"), "christmas");
  assert.equal(holidayOf("2026-12-27"), "yearend");
  assert.equal(holidayOf("2026-12-31"), "yearend");
  assert.equal(holidayOf("2027-01-01"), "newyear");
  assert.equal(holidayOf("2027-01-03"), "newyear");
  assert.equal(holidayOf("2027-01-04"), null);
});

test("크리스마스 특별 출석은 23일에 안내하고 24~26일에 연다", () => {
  assert.equal(xmasVisible("2026-12-23"), true);
  assert.equal(xmasOpen("2026-12-23"), false);
  assert.equal(xmasOpen("2026-12-24"), true);
  assert.equal(xmasOpen("2026-12-26"), true);
  assert.equal(xmasOpen("2026-12-27"), false);
  assert.deepEqual(xmasDays("2026-12-25"), ["2026-12-24", "2026-12-25", "2026-12-26"]);
  assert.deepEqual(XMAS_CASH, [1_000_000, 5_000_000, 3_000_000]);
});
