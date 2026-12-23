import { test } from "node:test";
import assert from "node:assert/strict";
import { seasonLabel, seasonOf, seasonStartMs } from "./season.ts";

test("시즌은 한국 시간 기준으로 나뉜다", () => {
  // 2026-12-31 15:00 UTC = 한국 2027-01-01 00:00
  assert.equal(seasonOf(Date.UTC(2026, 11, 31, 14, 59, 59)), "2026-12");
  assert.equal(seasonOf(Date.UTC(2026, 11, 31, 15, 0, 0)), "2027-01");
  assert.equal(seasonStartMs("2027-01"), Date.UTC(2026, 11, 31, 15, 0, 0));
  assert.equal(seasonLabel("2026-12"), "2026년 12월 시즌");
});
