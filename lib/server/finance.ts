import type { Finance } from "../analysis.ts";

export type FinanceResult = { finance: Finance | null; source?: string; error?: string };
const TYPES = ["annualTotalRevenue", "annualOperatingRevenue", "annualNetIncome", "annualStockholdersEquity", "annualTotalLiabilitiesNetMinorityInterest"];

type Point = { date: string; value: number };
const headers = { "User-Agent": "Mozilla/5.0" };
const get = async (url: string) => {
  const res = await fetch(url, { headers, cache: "no-store", signal: AbortSignal.timeout(8000) });
  if (!res.ok) throw new Error(`응답 ${res.status}`);
  return res.json();
};

// 국내: 네이버 증권 (비공식). 추정치(컨센서스) 연도는 제외
async function naver(code: string): Promise<Finance | null> {
  const info = (await get(`https://m.stock.naver.com/api/stock/${code}/finance/annual`)).financeInfo;
  const periods = (info?.trTitleList ?? []).filter((p: any) => p.isConsensus !== "Y").sort((a: any, b: any) => a.key.localeCompare(b.key));
  const value = (title: string, key?: string) => {
    const raw = info.rowList?.find((r: any) => r.title === title)?.columns?.[key ?? ""]?.value;
    const n = Number(String(raw ?? "").replace(/,/g, ""));
    return raw && raw !== "-" && Number.isFinite(n) ? n : undefined;
  };
  const last = periods.at(-1), prev = periods.at(-2);
  if (!last) return null;
  const rev = value("매출액", last.key), before = value("매출액", prev?.key);
  const percent = (title: string) => { const v = value(title, last.key); return v == null ? undefined : v / 100; };
  const finance: Finance = {
    asOf: last.title.replace(/\.$/, ""),
    revenueGrowth: rev != null && before && before > 0 ? rev / before - 1 : undefined,
    margin: percent("순이익률"), roe: percent("ROE"), debtRatio: percent("부채비율"),
  };
  return [finance.revenueGrowth, finance.margin, finance.roe, finance.debtRatio].some((v) => v != null) ? finance : null;
}

export function financeFromYahooTimeseries(body: any): Finance | null {
  const result: any[] = body.timeseries?.result ?? [];
  const series = (type: string): Point[] =>
    (result.find((r) => r.meta?.type?.[0] === type)?.[type] ?? [])
      .filter((x: any) => x?.reportedValue?.raw != null)
      .map((x: any) => ({ date: x.asOfDate, value: x.reportedValue.raw }))
      .sort((a: Point, b: Point) => a.date.localeCompare(b.date));
  // Yahoo가 annualTotalRevenue를 비워 두는 종목이 많아 영업수익으로 보충한다
  const total = series("annualTotalRevenue"), operating = series("annualOperatingRevenue");
  const revenue = total.length ? total : operating;
  const income = series("annualNetIncome"), equity = series("annualStockholdersEquity"), debt = series("annualTotalLiabilitiesNetMinorityInterest");
  const asOf = revenue.at(-1)?.date;
  if (!asOf) return null;
  const at = (s: Point[]) => s.find((x) => x.date === asOf)?.value;
  const rev = at(revenue)!, prev = revenue.at(-2)?.value, net = at(income), eq = at(equity), li = at(debt);
  return {
    asOf,
    revenueGrowth: prev && prev > 0 ? rev / prev - 1 : undefined,
    margin: net != null && rev > 0 ? net / rev : undefined,
    roe: net != null && eq && eq > 0 ? net / eq : undefined,
    debtRatio: li != null && eq && eq > 0 ? li / eq : undefined,
  };
}

async function yahoo(symbol: string): Promise<Finance | null> {
  const now = Math.floor(Date.now() / 1000);
  const body = await get(`https://query2.finance.yahoo.com/ws/fundamentals-timeseries/v1/finance/timeseries/${symbol}?symbol=${symbol}&type=${TYPES}&period1=${now - 5 * 31536000}&period2=${now}`);
  return financeFromYahooTimeseries(body);
}

export async function fetchFinance(symbol: string): Promise<FinanceResult> {
  const code = symbol.match(/^(\w{6})\.K[SQ]$/)?.[1];
  const sources: [string, () => Promise<Finance | null>][] = [["Yahoo", () => yahoo(symbol)]];
  if (code) sources.unshift(["네이버", () => naver(code)]);
  const errors: string[] = [];
  for (const [name, load] of sources) {
    try {
      const finance = await load();
      if (finance) return { finance, source: name };
      errors.push(`${name}: 자료 없음`);
    } catch (e) {
      errors.push(`${name}: ${(e as Error).message}`);
    }
  }
  return { finance: null, error: errors.join(" / ") };
}
