import { requireUser } from "../../../lib/server/auth";
import { body, endpoint, json, text } from "../../../lib/server/http";
import {
  hasSubscription,
  removeSubscription,
  saveSubscription,
  vapidKeys,
} from "../../../lib/server/activity";

export const GET = endpoint(async (request) => {
  await requireUser(request);
  return json({ publicKey: (await vapidKeys()).publicKey });
});
export const PATCH = endpoint(async (request) => {
  const user = await requireUser(request);
  return json({
    subscribed: await hasSubscription(
      user._id,
      text((await body(request)).endpoint, "push endpoint", 2048),
    ),
  });
});
export const POST = endpoint(async (request) => {
  const user = await requireUser(request);
  await saveSubscription(user._id, await body(request));
  return json({ ok: true });
});
export const DELETE = endpoint(async (request) => {
  const user = await requireUser(request);
  await removeSubscription(user._id, (await body(request)).endpoint);
  return json({ ok: true });
});
