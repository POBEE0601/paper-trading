import { route } from "../../../lib/server/http.ts";
import { signUp } from "../../../lib/server/engine.ts";

export const dynamic = "force-dynamic";
export const POST = route(({ deps, body }) => signUp(deps, body), { auth: false });
