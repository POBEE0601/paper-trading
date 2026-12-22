import { route, requestOrigin } from "../../../lib/server/http.ts";
import { findLoginId } from "../../../lib/server/engine.ts";

export const dynamic = "force-dynamic";
export const POST = route(({ deps, body, req }) => findLoginId(deps, body, requestOrigin(req)), { auth: false });
