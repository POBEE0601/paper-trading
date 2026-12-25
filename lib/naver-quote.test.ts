import { test } from "node:test";
import assert from "node:assert/strict";
import { ageLabel, parseNaverBasic, quoteAgeSec } from "./naver-quote.ts";

test("네이버 현재가 응답을 읽는다", () => {
  const r = parseNaverBasic({ closePrice: "183,500", localTradedAt: "2026-12-24T15:30:00+09:00" });
  assert.equal(r?.price, 183500);
  assert.equal(r?.time, Date.parse("2026-12-24T15:30:00+09:00"));
});
test("모양이 다르면 null", () => {
  assert.equal(parseNaverBasic(null), null);
  assert.equal(parseNaverBasic({ closePrice: "x", localTradedAt: "2026-12-24" }), null);
  assert.equal(parseNaverBasic({ closePrice: "100" }), null);
});
test("시세 나이 표시", () => {
  assert.equal(quoteAgeSec(1000, 31_000), 30);
  assert.equal(ageLabel(30), "방금 전");
  assert.equal(ageLabel(20 * 60), "20분 전");
  assert.equal(ageLabel(5 * 3600), "5시간 전");
});
