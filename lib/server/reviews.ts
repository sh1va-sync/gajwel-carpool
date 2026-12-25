import { createHash } from "node:crypto";
import { notify } from "./activity";
import { collections, type ReviewDocument, type UserDocument } from "./db";
import { ApiError, integer, text } from "./http";

import { bookingAccess } from "./booking-access";
const hash = (value: string) => createHash("sha256").update(value).digest("hex");

export async function createReview(
  user: UserDocument,
  input: Record<string, unknown>,
) {
  const rideId = text(input.rideId, "ride ID", 64);
  const bookingId = text(input.bookingId, "booking ID", 64);
  const rating = integer(input.rating, "rating", 1, 5);
  const comment = text(input.comment ?? "", "review", 500, false);
  const { ride, booking, otherId } = await bookingAccess(
    user._id,
    rideId,
    bookingId,
  );
  if (booking.status !== "Completed")
    throw new ApiError(409, "Reviews are available after a completed trip.");
  const { reviews } = await collections();
  const id = hash(`${bookingId}:${user._id}`);
  const review: ReviewDocument = {
    _id: id,
    rideId,
    bookingId,
    authorId: user._id,
    targetId: otherId,
    targetRole: ride.driverId === user._id ? "passenger" : "driver",
    rating,
    comment,
    createdAt: new Date(),
  };
  const result = await reviews.updateOne(
    { _id: id },
    { $setOnInsert: review },
    { upsert: true },
  );
  if (!result.upsertedCount) {
    const existing = await reviews.findOne({ _id: id });
    if (existing?.rating !== rating || existing.comment !== comment)
      throw new ApiError(409, "You have already reviewed this trip.");
  } else
    await notify(
      otherId,
      `review:${id}`,
      "review",
      "New review",
      `${user.name} reviewed your completed trip.`,
      "/profile",
    );
  return id;
}

export async function driverReviews(rideId: string) {
  const { rides, reviews, users } = await collections();
  const ride = await rides.findOne(
    { _id: rideId },
    { projection: { driverId: 1 } },
  );
  if (!ride) throw new ApiError(404, "Ride not found.");
  const rows = await reviews
    .find({ targetId: ride.driverId, targetRole: "driver" })
    .sort({ createdAt: -1 })
    .limit(20)
    .toArray();
  const names = new Map(
    (
      await users
        .find(
          { _id: { $in: rows.map((r) => r.authorId) } },
          { projection: { name: 1 } },
        )
        .toArray()
    ).map((u) => [u._id, u.name]),
  );
  return rows.map((r) => ({
    id: r._id,
    author: names.get(r.authorId) || "Gajwel-MindSpace carpool member",
    rating: r.rating,
    comment: r.comment,
    createdAt: r.createdAt.toISOString(),
  }));
}
