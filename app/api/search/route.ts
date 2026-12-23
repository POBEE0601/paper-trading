import { NextRequest, NextResponse } from "next/server";
import { mergeSearch, searchStocks, type Stock } from "../../../lib/stocks";
import { withKoreanUsNames } from "../../../lib/server/us-names";

export const dynamic = "force-dynamic";

const headers = { "User-Agent": "Mozilla/5.0" };

// 네이버 종목코드(BRK B)를 Yahoo 티커(BRK-B)로 맞춘다
const usSymbol = (code: string) => code.trim().toUpperCase().replace(/\s+/g, "-");

async function naverSearch(q: string): Promise<Stock[]> {
  const res = await fetch(`https://ac.stock.naver.com/ac?q=${encodeURIComponent(q)}&target=stock`, {
    headers, signal: AbortSignal.timeout(5000),
  });
  if (!res.ok) return [];
  const items: any[] = (await res.json()).items ?? [];
  const out: Stock[] = [];
  for (const x of items) {
    if (x.category && x.category !== "stock") continue;
    if (x.nationCode === "USA") {
      const symbol = usSymbol(String(x.code ?? ""));
      if (symbol) out.push({ symbol, name: x.name ?? symbol, market: "미국" });
    } else if (x.nationCode === "KOR") {
      const code = String(x.code ?? "");
      if (!/^\d[0-9A-Z]{5}$/.test(code)) continue;
      const kosdaq = x.typeCode === "KOSDAQ";
      out.push({ symbol: `${code}.${kosdaq ? "KQ" : "KS"}`, name: x.name ?? code, market: kosdaq ? "코스닥" : "코스피" });
    }
  }
  return out;
}

async function yahooSearch(q: string): Promise<Stock[]> {
  const res = await fetch(`https://query1.finance.yahoo.com/v1/finance/search?q=${encodeURIComponent(q)}&quotesCount=8&newsCount=0`, {
    headers, signal: AbortSignal.timeout(5000),
  });
  if (!res.ok) return [];
  const out: Stock[] = [];
  for (const x of (await res.json()).quotes ?? []) {
    const us = ["NMS", "NYQ", "NGM", "NCM", "PCX", "ASE", "BTS"].includes(x.exchange);
    if (us && x.symbol) out.push({ symbol: x.symbol, name: x.shortname ?? x.symbol, market: "미국" });
  }
  return out;
}

export async function GET(req: NextRequest) {
  const q = (req.nextUrl.searchParams.get("q") ?? "").trim().slice(0, 40);
  const local = searchStocks(q, 12);
  const remote: Stock[] = [];
  const korean = /[가-힣]/.test(q);
  // 한글 질의는 Yahoo가 거절하므로 네이버 자동완성으로 해외 종목을 보충한다
  if (korean) {
    try { remote.push(...await naverSearch(q)); } catch {}
  } else if (local.length < 5 && /^[A-Za-z][A-Za-z0-9 .&\-]+$/.test(q)) {
    try { remote.push(...await yahooSearch(q)); } catch {}
  }
  const results = mergeSearch(q, local, remote);
  try { return NextResponse.json({ results: await withKoreanUsNames(results) }); }
  catch { return NextResponse.json({ results }); }
}
