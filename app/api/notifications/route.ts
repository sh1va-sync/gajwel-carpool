import { requireUser } from "../../../lib/server/auth";
import { collections } from "../../../lib/server/db";
import { body, endpoint, json, text } from "../../../lib/server/http";
import { listActivity } from "../../../lib/server/activity";

export const GET = endpoint(async (request) =>
  json(await listActivity((await requireUser(request))._id)),
);
export const PATCH = endpoint(async (request) => {
  const user = await requireUser(request);
  const input = await body(request);
  const { activity } = await collections();
  const filter =
    input.id === "all"
      ? { userId: user._id }
      : { userId: user._id, _id: text(input.id, "notification ID", 64) };
  await activity.updateMany(
    { ...filter, readAt: { $exists: false } },
    { $set: { readAt: new Date() } },
  );
  return json({ ok: true });
});
