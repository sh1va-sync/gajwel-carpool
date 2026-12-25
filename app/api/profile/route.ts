import { publicProfile, requireUser } from "../../../lib/server/auth";
import { collections } from "../../../lib/server/db";
import {
  ApiError,
  body,
  endpoint,
  json,
  phone,
  text,
} from "../../../lib/server/http";

export const PATCH = endpoint(async (request) => {
  const user = await requireUser(request);
  const input = await body(request);
  const name = text(input.name, "name", 100);
  const contact = phone(input.phone);
  if (typeof input.notifications !== "boolean")
    throw new ApiError(400, "Invalid notification preference.");
  const { users } = await collections();
  const updated = await users.findOneAndUpdate(
    { _id: user._id },
    { $set: { name, phone: contact, notifications: input.notifications } },
    { returnDocument: "after" },
  );
  if (!updated) throw new ApiError(401, "Log in to continue.");
  return json({ profile: publicProfile(updated) });
});
