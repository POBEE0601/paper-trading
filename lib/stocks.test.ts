import { test } from "node:test";
import assert from "node:assert/strict";
import { searchStocks } from "./stocks.ts";

test("회사명·코드·티커로 검색된다", () => {
  assert.equal(searchStocks("삼성전자")[0].symbol, "005930.KS");
  assert.equal(searchStocks("005930")[0].name, "삼성전자");
  assert.equal(searchStocks("테슬라")[0].symbol, "TSLA");
  assert.equal(searchStocks("nvda")[0].name, "엔비디아");
  assert.ok(searchStocks("카카오").length > 1);
  assert.equal(searchStocks(" ").length, 0);
});
