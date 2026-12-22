import { NextRequest, NextResponse } from "next/server";
import { fetchFinance } from "../../../lib/server/finance.ts";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const symbol = req.nextUrl.searchParams.get("symbol") ?? "";
  if (!/^[A-Z0-9.\-]{1,15}$/.test(symbol)) return NextResponse.json({ finance: null }, { status: 400 });
  return NextResponse.json(await fetchFinance(symbol));
}
