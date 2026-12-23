import { route } from "../../../lib/server/http.ts";
import { attend } from "../../../lib/server/engine.ts";

export const dynamic = "force-dynamic";
export const POST = route(({ deps, userId }) => attend(deps, userId));
