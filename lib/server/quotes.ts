import { koreanName } from "../stocks.ts";
import { UserError } from "./errors.ts";
import type { Currency } from "../portfolio.ts";
import { resolveUsName } from "./us-names.ts";
import { parseNaverBasic } from "../naver-quote.ts";

export type Candle = { time: string; open: number; high: number; low: number; close: number };
export type ServerQuote = { symbol: string; name: string; currency: Currency; price: number; fx: number; time: number; candles: Candle[]; source?: "yahoo" | "naver" };

const TTL = 5_000; // 서버 캐시를 짧게 해서 사용자마다 시세가 달라 보이는 폭을 줄인다
const cache = new Map<string, { at: number; value: Promise<any> }>();

// Yahoo Finance 비공식 엔드포인트. 같은 종목은 5초 동안 한 번만 요청한다.
function chart(symbol: string): Promise<any> {
  const hit = cache.get(symbol);
  if (hit && Date.now() - hit.at < TTL) return hit.value;
  const value = (async () => {
    const res = await fetch(
      `https://query1.finance.yahoo.com/v8/finance/chart/${encodeURIComponent(symbol)}?range=6mo&interval=1d`,
      { headers: { "User-Agent": "Mozilla/5.0" }, cache: "no-store", signal: AbortSignal.timeout(8000) },
    );
    if (res.status === 404) return null;
    if (!res.ok) throw new Error(`시세 서버 응답 ${res.status}`);
    const r = (await res.json()).chart?.result?.[0];
    return r?.meta?.regularMarketPrice ? r : null;
  })();
  cache.set(symbol, { at: Date.now(), value });
  value.catch(() => cache.delete(symbol));
  if (cache.size > 300) cache.delete(cache.keys().next().value!);
  return value;
}

// 국내 종목은 야후보다 네이버가 덜 지연돼서, 받아지면 그 가격을 쓴다. 실패하면 조용히 야후 가격을 쓴다.
async function naverPrice(code: string) {
  try {
    const res = await fetch(`https://m.stock.naver.com/api/stock/${code}/basic`, { headers: { "User-Agent": "Mozilla/5.0" }, cache: "no-store", signal: AbortSignal.timeout(2500) });
    return res.ok ? parseNaverBasic(await res.json()) : null;
  } catch { return null; }
}

export async function fetchQuote(raw: string): Promise<ServerQuote> {
  const input = raw.trim().toUpperCase();
  if (!/^\^?[A-Z0-9.\-]{1,15}$/.test(input)) throw new UserError("종목코드(005930) 또는 티커(AAPL)를 입력하세요.", 400);
  // 6자리 국내 코드는 코스피(.KS) 다음 코스닥(.KQ) 순서로 확인
  const candidates = /^\d[0-9A-Z]{5}$/.test(input) ? [`${input}.KS`, `${input}.KQ`] : [input];
  try {
    for (const symbol of candidates) {
      const r = await chart(symbol);
      if (!r) continue;
      const { currency, regularMarketPrice, regularMarketTime, longName, shortName } = r.meta;
      if (currency !== "KRW" && currency !== "USD") throw new UserError("한국·미국 종목만 지원합니다.", 400);
      let fx = 1;
      if (currency === "USD") {
        const rate = await chart("KRW=X");
        if (!rate) throw new Error("환율을 가져오지 못했습니다.");
        fx = rate.meta.regularMarketPrice;
      }
      const q = r.indicators.quote[0];
      const day = (t: number) => new Date((t + r.meta.gmtoffset) * 1000).toISOString().slice(0, 10);
      const candles: Candle[] = (r.timestamp ?? []).flatMap((t: number, i: number) =>
        q.close[i] == null || q.open[i] == null ? [] : [{ time: day(t), open: q.open[i], high: q.high[i], low: q.low[i], close: q.close[i] }]);
      const fallback = longName ?? shortName ?? symbol;
      const name = currency === "USD" ? await resolveUsName(symbol, fallback) : (koreanName(symbol) ?? fallback);
      let price = regularMarketPrice, time = regularMarketTime * 1000, source: "yahoo" | "naver" = "yahoo";
      if (currency === "KRW" && /^\d[0-9A-Z]{5}\./.test(symbol)) {
        const n = await naverPrice(symbol.slice(0, 6));
        if (n && n.time >= time - 60_000 && Math.abs(n.price / price - 1) < 0.31) { price = n.price; time = Math.max(time, n.time); source = "naver"; }
      }
      return { symbol, name, currency, price, time, fx, candles, source };
    }
  } catch (e) {
    if (e instanceof UserError) throw e;
    // 실패 시 가짜 가격으로 대체하지 않음
    throw new UserError(`실시간 시세를 가져오지 못했습니다. (${(e as Error).message})`, 502);
  }
  throw new UserError("종목을 찾지 못했습니다.", 404);
}
