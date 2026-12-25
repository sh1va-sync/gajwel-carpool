import { requireUser } from "../../../lib/server/auth";
import { body, endpoint, json } from "../../../lib/server/http";
import { createBooking, updateBooking } from "../../../lib/server/bookings";

export const POST = endpoint(async (request) => {
  const user = await requireUser(request);
  return json({ id: await createBooking(user, await body(request)) }, 201);
});

export const PATCH = endpoint(async (request) => {
  const user = await requireUser(request);
  return json({ status: await updateBooking(user, await body(request)) });
});
