import { requireUser } from "../../../lib/server/auth";
import { body, endpoint, json, text } from "../../../lib/server/http";
import { getConversation, sendMessage } from "../../../lib/server/messages";

export const GET = endpoint(async (request) => {
  const user = await requireUser(request);
  const params = new URL(request.url).searchParams;
  return json(
    await getConversation(
      user,
      text(params.get("rideId"), "ride ID", 64),
      text(params.get("bookingId"), "booking ID", 64),
    ),
  );
});
export const POST = endpoint(async (request) =>
  json(
    { id: await sendMessage(await requireUser(request), await body(request)) },
    201,
  ),
);
