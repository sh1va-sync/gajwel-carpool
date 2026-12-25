import { requireUser } from "../../../lib/server/auth";
import { body, endpoint, json, text } from "../../../lib/server/http";
import { createReview, driverReviews } from "../../../lib/server/reviews";

export const GET = endpoint(async (request) =>
  json(
    await driverReviews(
      text(new URL(request.url).searchParams.get("rideId"), "ride ID", 64),
    ),
  ),
);
export const POST = endpoint(async (request) =>
  json(
    { id: await createReview(await requireUser(request), await body(request)) },
    201,
  ),
);
