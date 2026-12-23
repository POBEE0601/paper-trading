import { NextRequest, NextResponse } from "next/server";
import { isMarketKind, isMarketRegion } from "../../../lib/market.ts";
import { fetchMarket } from "../../../lib/server/market.ts";
import { UserError } from "../../../lib/server/errors.ts";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  try {
    const kind = req.nextUrl.searchParams.get("kind") ?? "value";
    const region = req.nextUrl.searchParams.get("region") ?? "kr";
    if (!isMarketKind(kind) || !isMarketRegion(region)) throw new UserError("목록 종류가 올바르지 않아요.");
    return NextResponse.json(await fetchMarket(kind, region), { headers: { "Cache-Control": "no-store" } });
  } catch (e) {
    const status = e instanceof UserError ? e.status : 500;
    return NextResponse.json({ error: e instanceof UserError ? e.message : "서버 오류가 발생했어요." }, { status });
  }
}
