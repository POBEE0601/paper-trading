import { route } from "../../../lib/server/http.ts";
import { ranking } from "../../../lib/server/engine.ts";

export const dynamic = "force-dynamic";
export const GET = route(({ deps, userId }) => ranking(deps, userId));
