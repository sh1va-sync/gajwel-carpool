import { requireUser } from "../../../lib/server/auth";
import { body, endpoint, json } from "../../../lib/server/http";
import { cancelRide, createRide } from "../../../lib/server/rides";

export const POST = endpoint(async (request) => {
  const user = await requireUser(request);
  return json(await createRide(user, await body(request)), 201);
});
export const PATCH = endpoint(async (request) =>
  json(await cancelRide(await requireUser(request), await body(request))),
);
