import {
  signup,
  startSession,
  publicProfile,
} from "../../../../lib/server/auth";
import { body, endpoint, json } from "../../../../lib/server/http";

export const POST = endpoint(async (request) => {
  const user = await signup(await body(request));
  return startSession(
    request,
    json({ profile: publicProfile(user) }, 201),
    user._id,
  );
});
