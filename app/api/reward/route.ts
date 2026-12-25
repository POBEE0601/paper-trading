import { route } from "../../../lib/server/http.ts";
import { reward } from "../../../lib/server/engine.ts";

export const dynamic = "force-dynamic";
export const POST = route(({ deps, userId, body }) => reward(deps, userId, body));
