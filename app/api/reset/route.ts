import { route } from "../../../lib/server/http.ts";
import { reset } from "../../../lib/server/engine.ts";

export const dynamic = "force-dynamic";
export const POST = route(({ deps, userId }) => reset(deps, userId));
