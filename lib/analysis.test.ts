import { test } from "node:test";
import assert from "node:assert/strict";
import { chartAgent, financeAgent, marketAgent, leader, aiTrade, rsi } from "./analysis.ts";
import { emptyAccount } from "./portfolio.ts";

const up = Array.from({ length: 80 }, (_, i) => 100 + i * i * 0.05);
const down = [...up].reverse();

test("추세에 따라 점수 방향이 갈린다", () => {
  assert.ok(chartAgent(up).score! > 0);
  assert.ok(chartAgent(down).score! < 0);
  assert.equal(rsi([1, 1, 1]), 50);
});

test("데이터가 없으면 점수를 만들지 않는다", () => {
  assert.equal(chartAgent([1, 2]).score, null);
  assert.equal(financeAgent(null).score, null);
  assert.equal(leader(chartAgent([1]), financeAgent(null), marketAgent(up, "지수")).verdict, "보유");
  assert.equal(leader(chartAgent(up), financeAgent(null), marketAgent(up, "지수")).verdict, "매수");
});

test("AI 계좌는 10% 한도로 사고 전량 판다", () => {
  const q = { symbol: "A", name: "A", currency: "KRW" as const, price: 100_000, fx: 1 };
  const bought = aiTrade(emptyAccount(), q, "매수").account;
  assert.equal(bought.holdings[0].qty, 10);
  assert.equal(aiTrade(bought, q, "매수").account, bought);
  assert.equal(aiTrade(bought, q, "매도").account.holdings.length, 0);
});
