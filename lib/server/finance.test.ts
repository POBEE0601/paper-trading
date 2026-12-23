import { test } from "node:test";
import assert from "node:assert/strict";
import { financeFromYahooTimeseries } from "./finance.ts";

const point = (date: string, raw: number) => ({ asOfDate: date, reportedValue: { raw } });

test("annualTotalRevenue가 비면 annualOperatingRevenue로 재무를 만든다", () => {
  const finance = financeFromYahooTimeseries({
    timeseries: {
      result: [
        { meta: { type: ["annualTotalRevenue"] } },
        { meta: { type: ["annualOperatingRevenue"] }, annualOperatingRevenue: [point("2024-12-31", 100), point("2025-12-31", 120)] },
        { meta: { type: ["annualNetIncome"] }, annualNetIncome: [point("2025-12-31", 24)] },
        { meta: { type: ["annualStockholdersEquity"] }, annualStockholdersEquity: [point("2025-12-31", 80)] },
        { meta: { type: ["annualTotalLiabilitiesNetMinorityInterest"] }, annualTotalLiabilitiesNetMinorityInterest: [point("2025-12-31", 40)] },
      ],
    },
  });
  assert.equal(finance?.asOf, "2025-12-31");
  assert.ok(Math.abs((finance?.revenueGrowth ?? 0) - 0.2) < 1e-9);
  assert.ok(Math.abs((finance?.margin ?? 0) - 0.2) < 1e-9);
  assert.ok(Math.abs((finance?.roe ?? 0) - 0.3) < 1e-9);
  assert.ok(Math.abs((finance?.debtRatio ?? 0) - 0.5) < 1e-9);
});

test("매출 시계열이 없으면 재무를 만들지 않는다", () => {
  assert.equal(financeFromYahooTimeseries({ timeseries: { result: [{ meta: { type: ["annualNetIncome"] }, annualNetIncome: [point("2025-12-31", 1)] }] } }), null);
});
