import { route } from "../../../lib/server/http.ts";
import { claim } from "../../../lib/server/engine.ts";

export const dynamic = "force-dynamic";
export const POST = route(({ deps, userId, body }) => claim(deps, userId, body));
