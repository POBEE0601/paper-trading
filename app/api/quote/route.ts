import { NextRequest, NextResponse } from "next/server";
import { fetchQuote } from "../../../lib/server/quotes.ts";
import { UserError } from "../../../lib/server/errors.ts";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  try {
    return NextResponse.json(await fetchQuote(req.nextUrl.searchParams.get("symbol") ?? ""));
  } catch (e) {
    const status = e instanceof UserError ? e.status : 500;
    return NextResponse.json({ error: e instanceof UserError ? e.message : "서버 오류가 발생했어요." }, { status });
  }
}
