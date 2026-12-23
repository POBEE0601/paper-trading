import { route } from "../../../lib/server/http.ts";
import { cancelReserve, reserveSell } from "../../../lib/server/engine.ts";

export const dynamic = "force-dynamic";
export const POST = route(({ deps, userId, body }) => (body?.cancel ? cancelReserve(deps, userId, body) : reserveSell(deps, userId, body)));
