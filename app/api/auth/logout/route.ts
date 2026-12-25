import { endSession } from "../../../../lib/server/auth";
import { body, endpoint, json } from "../../../../lib/server/http";

export const POST = endpoint(async (request) => {
  await body(request);
  return endSession(request, json({ ok: true }));
});
