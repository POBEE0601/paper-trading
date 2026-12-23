import { catalogUsName, naverTickerQuery, parseNaverUsName, pickUsName } from "../us-names.ts";
import { koreanName } from "../stocks.ts";

const headers = { "User-Agent": "Mozilla/5.0" };
const TTL = 6 * 60 * 60 * 1000;
const cache = new Map<string, { at: number; value: Promise<string | null> }>();

async function lookupNaverUsName(symbol: string): Promise<string | null> {
  const key = symbol.trim().toUpperCase();
  const hit = cache.get(key);
  if (hit && Date.now() - hit.at < TTL) return hit.value;
  const value = (async () => {
    try {
      const res = await fetch(`https://ac.stock.naver.com/ac?q=${encodeURIComponent(naverTickerQuery(key))}&target=stock`, {
        headers, cache: "no-store", signal: AbortSignal.timeout(4000),
      });
      if (!res.ok) return null;
      return parseNaverUsName(await res.json(), key);
    } catch {
      return null;
    }
  })();
  cache.set(key, { at: Date.now(), value });
  value.then((name) => { if (!name) cache.delete(key); }).catch(() => cache.delete(key));
  if (cache.size > 400) cache.delete(cache.keys().next().value!);
  return value;
}

// 목록·시세·검색이 실패해도 영어 이름으로 남긴다
export async function resolveUsName(symbol: string, fallback: string): Promise<string> {
  try {
    const catalog = catalogUsName(symbol);
    if (catalog) return catalog;
    const naver = await lookupNaverUsName(symbol);
    return pickUsName(koreanName(symbol), naver, fallback);
  } catch {
    return pickUsName(koreanName(symbol), null, fallback);
  }
}

export async function withKoreanUsNames<T extends { symbol: string; name: string; market?: string }>(rows: T[]): Promise<T[]> {
  return Promise.all(rows.map(async (row) => {
    if (row.market && row.market !== "미국") return row;
    if (!row.market && row.symbol.includes(".")) return row;
    return { ...row, name: await resolveUsName(row.symbol, row.name) };
  }));
}
