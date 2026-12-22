import { route } from "../../../lib/server/http.ts";
import { checkNickname } from "../../../lib/server/engine.ts";

export const dynamic = "force-dynamic";
export const GET = route(({ deps, req }) => checkNickname(deps, req.nextUrl.searchParams.get("name")), { auth: false });
