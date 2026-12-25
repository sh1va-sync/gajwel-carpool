import { currentUser } from "../../../lib/server/auth";
import { endpoint, json } from "../../../lib/server/http";
import { appData } from "../../../lib/server/app-data";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export const GET = endpoint(async (request) =>
  json(await appData(await currentUser(request))),
);
