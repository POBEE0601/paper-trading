import { test } from "node:test";
import assert from "node:assert/strict";
import { parseAccount } from "./account-data.ts";
import { emptyAccount } from "./portfolio.ts";

test("빈 계좌와 보유 종목을 읽는다", () => {
  const empty = parseAccount(emptyAccount());
  assert.equal(empty?.cash, 10_000_000);
  const parsed = parseAccount({
    cash: 1000,
    holdings: [{ symbol: "005930.KS", name: "삼성전자", currency: "KRW", qty: 2, cost: 200, price: 110, fx: 1 }],
    trades: [],
    history: [{ date: "2026-12-22", total: 1220 }],
  });
  assert.equal(parsed?.holdings[0].qty, 2);
  assert.equal(parsed?.history[0].total, 1220);
  assert.deepEqual(parsed?.orders, []);
  const withOrder = parseAccount({
    cash: 1000, holdings: [], trades: [], history: [],
    orders: [{ id: "r1", symbol: "005930.KS", name: "삼성전자", qty: 2, target: 200000, currency: "KRW", at: 1 }],
  });
  assert.equal(withOrder?.orders[0].target, 200000);
});

test("형식이 깨진 계좌는 버린다", () => {
  assert.equal(parseAccount({ cash: "x", holdings: [], trades: [], history: [] }), null);
  assert.equal(parseAccount({ cash: 1, holdings: [{ symbol: "AAPL" }], trades: [], history: [] }), null);
});
