import { NextRequest, NextResponse } from "next/server";
import { searchStocks, type Stock } from "../../../lib/stocks";

export async function GET(req: NextRequest) {
  const q = (req.nextUrl.searchParams.get("q") ?? "").trim().slice(0, 40);
  const results: Stock[] = searchStocks(q);
  // 목록에 없는 영문 이름은 Yahoo 검색으로 보충
  if (results.length < 5 && /^[A-Za-z][A-Za-z0-9 .&\-]+$/.test(q)) {
    try {
      const res = await fetch(`https://query1.finance.yahoo.com/v1/finance/search?q=${encodeURIComponent(q)}&quotesCount=8&newsCount=0`,
        { headers: { "User-Agent": "Mozilla/5.0" }, signal: AbortSignal.timeout(5000) });
      for (const x of (await res.json()).quotes ?? []) {
        const us = ["NMS", "NYQ", "NGM", "NCM", "PCX", "ASE", "BTS"].includes(x.exchange);
        if (us && !results.some((r) => r.symbol === x.symbol)) results.push({ symbol: x.symbol, name: x.shortname ?? x.symbol, market: "미국" });
      }
    } catch {}
  }
  return NextResponse.json({ results: results.slice(0, 8) });
}
