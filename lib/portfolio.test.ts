import { test } from "node:test";
import assert from "node:assert/strict";
import { emptyAccount, order, totalValue, START_CASH } from "./portfolio.ts";

const kr = { symbol: "005930.KS", name: "A", currency: "KRW" as const, price: 100_000, fx: 1 };

test("매수·매도에 수수료와 거래세 반영", () => {
  const a = order(emptyAccount(), "buy", kr, 10);
  assert.equal(a.cash, START_CASH - 1_000_150);
  const b = order(a, "sell", kr, 10);
  assert.equal(b.cash, START_CASH - 150 - 150 - 2000);
  assert.equal(b.holdings.length, 0);
  assert.equal(b.trades[0].profit, -2300);
});

test("미국 종목은 환율로 원화 환산", () => {
  const a = order(emptyAccount(), "buy", { ...kr, symbol: "AAPL", currency: "USD", price: 100, fx: 1400 }, 1);
  assert.equal(a.cash, START_CASH - 140_350);
  assert.equal(totalValue(a), START_CASH - 350);
});

test("현금·수량 초과 주문 거부", () => {
  assert.throws(() => order(emptyAccount(), "buy", kr, 101));
  assert.throws(() => order(emptyAccount(), "sell", kr, 1));
  assert.throws(() => order(emptyAccount(), "buy", kr, 1.5));
});

test("예약 매도로 묶인 수량은 바로 팔 수 없다", () => {
  const held = order(emptyAccount(), "buy", kr, 10);
  const reserved = { ...held, orders: [{ id: "r1", symbol: kr.symbol, name: "A", qty: 6, target: 120_000, currency: "KRW" as const, at: 1 }] };
  assert.throws(() => order(reserved, "sell", kr, 5), /예약/);
  assert.equal(order(reserved, "sell", kr, 4).holdings[0].qty, 6);
});

import { avgPrice, stockStats } from "./portfolio.ts";
test("주식 수익률은 이벤트 현금을 뺀다", () => {
  const a = { ...emptyAccount(), cash: 10_000_000 + 1_000_000, bonus: 1_000_000 };
  const s = stockStats(a);
  assert.equal(s.gain, 0);
  assert.equal(s.rate, 0);
  assert.equal(stockStats({ ...a, cash: a.cash + 1_100_000 }).rate, 10);
});
test("평단가는 가중평균이고 부분 매도로 바뀌지 않는다", () => {
  let a = emptyAccount();
  const q = { symbol: "AAA", name: "에이", currency: "KRW" as const, price: 1000, fx: 1 };
  a = order(a, "buy", q, 10, 1);
  a = order(a, "buy", { ...q, price: 2000 }, 10, 2);
  assert.equal(avgPrice(a, "AAA"), 1500);
  a = order(a, "sell", { ...q, price: 3000 }, 5, 3);
  assert.equal(avgPrice(a, "AAA"), 1500);
  assert.equal(avgPrice(a, "ZZZ"), 0);
});
