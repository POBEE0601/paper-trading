import { route } from "../../../lib/server/http.ts";
import { attendXmas } from "../../../lib/server/engine.ts";

export const dynamic = "force-dynamic";
export const POST = route(({ deps, userId }) => attendXmas(deps, userId));
