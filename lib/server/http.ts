import { NextRequest, NextResponse } from "next/server";
import { UserError } from "./errors.ts";
import { publicOrigin } from "./origin.ts";
import { getDeps } from "./supabase.ts";
import type { Deps } from "./engine.ts";

type Ctx = { deps: Deps; userId: string; body: any; req: NextRequest };

export function requestOrigin(req: NextRequest) {
  return publicOrigin(req.headers, req.nextUrl.origin);
}

// 모든 API 라우트의 공통 처리: 로그인 확인, 본문 읽기, 오류를 JSON으로 변환
export function route(fn: (ctx: Ctx) => Promise<unknown>, options: { auth?: boolean } = {}) {
  return async (req: NextRequest) => {
    try {
      const deps = getDeps();
      const userId = options.auth === false ? "" : await deps.authenticate(req.headers.get("authorization"));
      const body = req.method === "POST" ? await req.json().catch(() => ({})) : {};
      return NextResponse.json(await fn({ deps, userId, body, req }), { headers: { "Cache-Control": "no-store" } });
    } catch (e) {
      if (e instanceof UserError) return NextResponse.json({ error: e.message }, { status: e.status });
      console.error(e);
      return NextResponse.json({ error: "서버 오류가 발생했어요. 잠시 후 다시 시도해 주세요." }, { status: 500 });
    }
  };
}
