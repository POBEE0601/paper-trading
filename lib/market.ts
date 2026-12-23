// 시장 둘러보기 목록. 서버가 네이버·야후에서 받아 온 값을 화면용으로 다듬는다.
export type MarketKind = "value" | "volume" | "up" | "down";
export type MarketRegion = "kr" | "us";
export type MarketRow = {
  symbol: string; name: string; market: string; price: number; change: number; pct: number;
  volume: number; value: number; currency: "KRW" | "USD";
};

export const MARKET_KINDS: { id: MarketKind; label: string }[] = [
  { id: "value", label: "거래대금" },
  { id: "volume", label: "거래량" },
  { id: "up", label: "급상승" },
  { id: "down", label: "급하락" },
];

const num = (v: unknown) => {
  const n = typeof v === "number" ? v : Number(String(v ?? "").replace(/,/g, ""));
  return Number.isFinite(n) ? n : 0;
};

export function parseNaverStocks(raw: unknown, fallbackMarket: string): MarketRow[] {
  const stocks = raw && typeof raw === "object" && Array.isArray((raw as any).stocks) ? (raw as any).stocks : [];
  const out: MarketRow[] = [];
  for (const s of stocks) {
    const code = String(s?.itemCode ?? "");
    if (!/^\d[0-9A-Z]{5}$/.test(code)) continue;
    const ex = s?.stockExchangeType?.code === "KQ" || s?.sosok === "1" ? "KQ" : "KS";
    const price = num(s.closePriceRaw ?? s.closePrice);
    if (!price) continue;
    out.push({
      symbol: `${code}.${ex}`, name: String(s.stockName ?? code), market: ex === "KQ" ? "코스닥" : fallbackMarket,
      price, change: num(s.compareToPreviousClosePriceRaw ?? s.compareToPreviousClosePrice),
      pct: num(s.fluctuationsRatio), volume: num(s.accumulatedTradingVolumeRaw ?? s.accumulatedTradingVolume),
      value: num(s.accumulatedTradingValueRaw ?? s.accumulatedTradingValue), currency: "KRW",
    });
  }
  return out;
}

export function parseYahooQuotes(raw: unknown): MarketRow[] {
  const quotes = raw && typeof raw === "object" ? (raw as any).finance?.result?.[0]?.quotes : null;
  if (!Array.isArray(quotes)) return [];
  return quotes.flatMap((q: any) => {
    const symbol = String(q?.symbol ?? "");
    const price = num(q?.regularMarketPrice);
    if (!symbol || !price || q?.currency && q.currency !== "USD") return [];
    const volume = num(q.regularMarketVolume);
    return [{
      symbol, name: String(q.shortName ?? q.displayName ?? symbol), market: "미국",
      price, change: num(q.regularMarketChange), pct: num(q.regularMarketChangePercent),
      volume, value: price * volume, currency: "USD" as const,
    }];
  });
}

export function mergeMarket(rows: MarketRow[], kind: MarketKind, limit = 20): MarketRow[] {
  const seen = new Set<string>();
  const uniq = rows.filter((r) => (seen.has(r.symbol) ? false : (seen.add(r.symbol), true)));
  const sorted = [...uniq].sort((a, b) =>
    kind === "value" ? b.value - a.value : kind === "volume" ? b.volume - a.volume : kind === "up" ? b.pct - a.pct : a.pct - b.pct);
  return sorted.slice(0, limit);
}

export const isMarketKind = (v: unknown): v is MarketKind => v === "value" || v === "volume" || v === "up" || v === "down";
export const isMarketRegion = (v: unknown): v is MarketRegion => v === "kr" || v === "us";
