import { route } from "../../../lib/server/http.ts";
import { analyze } from "../../../lib/server/engine.ts";

export const dynamic = "force-dynamic";
export const POST = route(({ deps, userId, body }) => analyze(deps, userId, body));
