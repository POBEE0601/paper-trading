import { route } from "../../../lib/server/http.ts";
import { trade } from "../../../lib/server/engine.ts";

export const dynamic = "force-dynamic";
export const POST = route(({ deps, userId, body }) => trade(deps, userId, body));
