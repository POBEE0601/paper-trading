import { test } from "node:test";
import assert from "node:assert/strict";
import { mergeSearch, searchStocks } from "./stocks.ts";

test("회사명·코드·티커로 검색된다", () => {
  assert.equal(searchStocks("삼성전자")[0].symbol, "005930.KS");
  assert.equal(searchStocks("005930")[0].name, "삼성전자");
  assert.equal(searchStocks("테슬라")[0].symbol, "TSLA");
  assert.equal(searchStocks("애플")[0].symbol, "AAPL");
  assert.equal(searchStocks("엔비디아")[0].symbol, "NVDA");
  assert.equal(searchStocks("마이크로소프트")[0].symbol, "MSFT");
  assert.equal(searchStocks("구글")[0].symbol, "GOOGL");
  assert.equal(searchStocks("스페이스X")[0].symbol, "SPCX");
  assert.equal(searchStocks("스트래티지")[0].symbol, "MSTR");
  assert.equal(searchStocks("마이크로스트래티지")[0].symbol, "MSTR");
  assert.equal(searchStocks("샌디스크")[0].symbol, "SNDK");
  assert.equal(searchStocks("nvda")[0].name, "엔비디아");
  assert.ok(searchStocks("카카오").length > 1);
  assert.equal(searchStocks(" ").length, 0);
});

test("한글 검색은 해외 종목 자리를 남겨 둔다", () => {
  const local = searchStocks("스페이스");
  const remote = [{ symbol: "SPCX", name: "스페이스X", market: "미국" }];
  const merged = mergeSearch("스페이스", local, remote);
  assert.ok(merged.some((s) => s.symbol === "SPCX"));
  assert.ok(merged.length <= 8);
});
