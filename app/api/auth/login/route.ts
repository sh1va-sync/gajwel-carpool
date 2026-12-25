import {
  login,
  startSession,
  publicProfile,
} from "../../../../lib/server/auth";
import { body, endpoint, json } from "../../../../lib/server/http";

export const POST = endpoint(async (request) => {
  const user = await login(await body(request));
  return startSession(
    request,
    json({ profile: publicProfile(user) }),
    user._id,
  );
});
