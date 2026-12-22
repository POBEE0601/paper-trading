import { route } from "../../../lib/server/http.ts";
import { refresh } from "../../../lib/server/engine.ts";

export const dynamic = "force-dynamic";
export const POST = route(({ deps, userId }) => refresh(deps, userId));
