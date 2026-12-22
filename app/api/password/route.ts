import { route } from "../../../lib/server/http.ts";
import { changePassword } from "../../../lib/server/engine.ts";

export const dynamic = "force-dynamic";
export const POST = route(({ deps, userId, body }) => changePassword(deps, userId, body));
