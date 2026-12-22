import { route } from "../../../lib/server/http.ts";
import { getAccount } from "../../../lib/server/engine.ts";

export const dynamic = "force-dynamic";
export const GET = route(({ deps, userId }) => getAccount(deps, userId));
