import { route } from "../../../lib/server/http.ts";
import { buyLook, wearLook } from "../../../lib/server/engine.ts";

export const dynamic = "force-dynamic";
export const POST = route(({ deps, userId, body }) => (body?.wear ? wearLook(deps, userId, body) : buyLook(deps, userId, body)));
