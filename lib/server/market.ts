import { mergeMarket, parseNaverStocks, parseYahooQuotes, type MarketKind, type MarketRegion, type MarketRow } from "../market.ts";
import { UserError } from "./errors.ts";
import { withKoreanUsNames } from "./us-names.ts";

const headers = { "User-Agent": "Mozilla/5.0" };
const TTL = 20_000;
const cache = new Map<string, { at: number; value: Promise<MarketRow[]> }>();

const NAVER: Record<MarketKind, string> = { value: "priceTop", volume: "quantTop", up: "up", down: "down" };
const YAHOO: Record<MarketKind, string> = { value: "most_actives", volume: "most_actives", up: "day_gainers", down: "day_losers" };

async function cached(key: string, load: () => Promise<MarketRow[]>) {
  const hit = cache.get(key);
  if (hit && Date.now() - hit.at < TTL) return hit.value;
  const value = load();
  cache.set(key, { at: Date.now(), value });
  value.catch(() => cache.delete(key));
  return value;
}

async function naverList(kind: MarketKind, market: "KOSPI" | "KOSDAQ") {
  const res = await fetch(`https://m.stock.naver.com/api/stocks/${NAVER[kind]}/${market}?page=1&pageSize=20`, {
    headers, cache: "no-store", signal: AbortSignal.timeout(8000),
  });
  if (!res.ok) throw new Error(`네이버 응답 ${res.status}`);
  return parseNaverStocks(await res.json(), market === "KOSDAQ" ? "코스닥" : "코스피");
}

async function yahooList(kind: MarketKind) {
  const res = await fetch(`https://query1.finance.yahoo.com/v1/finance/screener/predefined/saved?formatted=false&scrIds=${YAHOO[kind]}&count=25`, {
    headers, cache: "no-store", signal: AbortSignal.timeout(8000),
  });
  if (!res.ok) throw new Error(`시세 서버 응답 ${res.status}`);
  return parseYahooQuotes(await res.json());
}

export async function fetchMarket(kind: MarketKind, region: MarketRegion): Promise<{ kind: MarketKind; region: MarketRegion; rows: MarketRow[] }> {
  try {
    const rows = await cached(`${region}:${kind}`, async () => {
      if (region === "us") return withKoreanUsNames(mergeMarket(await yahooList(kind), kind));
      const [kospi, kosdaq] = await Promise.all([naverList(kind, "KOSPI"), naverList(kind, "KOSDAQ")]);
      return mergeMarket([...kospi, ...kosdaq], kind);
    });
    if (!rows.length) throw new UserError("시장 목록을 가져오지 못했어요.", 502);
    return { kind, region, rows };
  } catch (e) {
    if (e instanceof UserError) throw e;
    throw new UserError(`시장 목록을 가져오지 못했어요. (${(e as Error).message})`, 502);
  }
}
