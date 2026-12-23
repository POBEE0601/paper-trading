import { test } from "node:test";
import assert from "node:assert/strict";
import { mergeMarket, parseNaverStocks, parseYahooQuotes } from "./market.ts";

test("네이버 순위 목록을 종목 코드와 함께 읽는다", () => {
  const rows = parseNaverStocks({
    stocks: [{
      itemCode: "005930", stockName: "삼성전자", sosok: "0", closePriceRaw: "182300",
      compareToPreviousClosePriceRaw: "3400", fluctuationsRatio: "1.90",
      accumulatedTradingVolumeRaw: "15976180", accumulatedTradingValueRaw: "2903439000000",
      stockExchangeType: { code: "KS" },
    }, { itemCode: "bad" }],
  }, "코스피");
  assert.equal(rows.length, 1);
  assert.equal(rows[0].symbol, "005930.KS");
  assert.equal(rows[0].price, 182300);
  assert.equal(rows[0].value, 2_903_439_000_000);
});

test("코스닥 코드는 .KQ를 붙인다", () => {
  const rows = parseNaverStocks({
    stocks: [{ itemCode: "247540", stockName: "에코프로비엠", sosok: "1", closePriceRaw: "1000", stockExchangeType: { code: "KQ" } }],
  }, "코스피");
  assert.equal(rows[0].symbol, "247540.KQ");
  assert.equal(rows[0].market, "코스닥");
});

test("야후 급상승 목록을 읽고 거래대금 순으로 다시 정렬한다", () => {
  const rows = parseYahooQuotes({
    finance: { result: [{ quotes: [
      { symbol: "AAA", shortName: "A", currency: "USD", regularMarketPrice: 10, regularMarketChange: 1, regularMarketChangePercent: 10, regularMarketVolume: 100 },
      { symbol: "BBB", shortName: "B", currency: "USD", regularMarketPrice: 50, regularMarketChange: 1, regularMarketChangePercent: 2, regularMarketVolume: 1000 },
    ] }] },
  });
  assert.equal(mergeMarket(rows, "value")[0].symbol, "BBB");
  assert.equal(mergeMarket(rows, "up")[0].symbol, "AAA");
});
