import { route, requestOrigin } from "../../../lib/server/http.ts";
import { requestPasswordReset } from "../../../lib/server/engine.ts";

export const dynamic = "force-dynamic";
export const POST = route(({ deps, body, req }) => requestPasswordReset(deps, body, requestOrigin(req)), { auth: false });
