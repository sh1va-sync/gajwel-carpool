import type { Filter } from "mongodb";
import { randomUUID } from "node:crypto";
import {
  today,
  type TripStatus
} from "../types";
import { notify } from "./activity";
import {
  collections,
  type BookingDocument,
  type RideDocument,
  type UserDocument,
} from "./db";
import { ApiError, integer, text } from "./http";

export const activeStatuses: TripStatus[] = ["Pending", "Approved"];

export async function createBooking(
  user: UserDocument,
  input: Record<string, unknown>,
) {
  const rideId = text(input.rideId, "ride ID", 64);
  const { rides } = await collections();
  const ride = await rides.findOne({ _id: rideId });
  if (!ride) throw new ApiError(404, "Ride not found.");
  if (ride.cancelledAt)
    throw new ApiError(409, "This ride has been cancelled.");
  if (ride.driverId === user._id)
    throw new ApiError(403, "You cannot book a ride you are offering.");
  const pickup = integer(input.pickup, "pickup stop", 0, ride.stops.length - 2);
  const dropoff = integer(
    input.dropoff,
    "drop-off stop",
    pickup + 1,
    ride.stops.length - 1,
  );
  const seats = integer(input.seats, "seat count", 1, ride.capacity);
  const note = text(input.note ?? "", "booking note", 1000, false);
  const now = new Date();
  const booking: BookingDocument = {
    id: randomUUID(),
    passengerId: user._id,
    pickup,
    dropoff,
    seats,
    note,
    status: "Pending",
    createdAt: now,
    updatedAt: now,
    events: [{ status: "Pending", actorId: user._id, at: now }],
  };
  // A pending request does not reserve seats. Both the duplicate check and the
  // current availability check are part of the atomic write.
  const result = await rides.updateOne(
    {
      _id: rideId,
      driverId: { $ne: user._id },
      date: { $gte: today() },
      cancelledAt: { $exists: false },
      availableSeats: { $gte: seats },
      bookings: {
        $not: {
          $elemMatch: {
            passengerId: user._id,
            status: { $in: activeStatuses },
          },
        },
      },
    },
    { $push: { bookings: booking } },
  );
  if (!result.modifiedCount) {
    const latest = await rides.findOne({ _id: rideId });
    const existing = latest?.bookings.find(
      (b) => b.passengerId === user._id && activeStatuses.includes(b.status),
    );
    if (
      existing &&
      existing.pickup === pickup &&
      existing.dropoff === dropoff &&
      existing.seats === seats &&
      existing.note === note
    )
      return existing.id;
    if (existing)
      throw new ApiError(
        409,
        "You already have an active request for this ride.",
      );
    throw new ApiError(
      409,
      "The ride is no longer available for this request.",
    );
  }
  await notify(
    ride.driverId,
    `booking:${booking.id}:Pending`,
    "booking",
    "New seat request",
    `${user.name} requested a seat on your ride.`,
    `/review/${booking.id}`,
  );
  return booking.id;
}

export async function updateBooking(
  user: UserDocument,
  input: Record<string, unknown>,
) {
  const rideId = text(input.rideId, "ride ID", 64);
  const bookingId = text(input.bookingId, "booking ID", 64);
  const action = input.action;
  if (
    action !== "approve" &&
    action !== "reject" &&
    action !== "cancel" &&
    action !== "complete"
  )
    throw new ApiError(400, "Invalid booking action.");
  const { rides } = await collections();
  const ride = await rides.findOne({ _id: rideId, "bookings.id": bookingId });
  const booking = ride?.bookings.find((entry) => entry.id === bookingId);
  if (!ride || !booking) throw new ApiError(404, "Booking not found.");
  const passengerAction = action === "cancel";
  if (
    passengerAction
      ? booking.passengerId !== user._id
      : ride.driverId !== user._id
  )
    throw new ApiError(403, "You are not authorized to update this booking.");
  const nextStatus: TripStatus =
    action === "approve"
      ? "Approved"
      : action === "reject"
        ? "Rejected"
        : action === "cancel"
          ? "Cancelled"
          : "Completed";
  if (booking.status === nextStatus) return nextStatus;
  const allowed =
    action === "cancel"
      ? activeStatuses
      : action === "complete"
        ? ["Approved"]
        : ["Pending"];
  if (!allowed.includes(booking.status))
    throw new ApiError(
      409,
      `This booking is already ${booking.status.toLowerCase()}.`,
    );
  if (action === "complete" ? ride.date > today() : ride.date < today())
    throw new ApiError(
      409,
      "This booking cannot be changed for the selected date.",
    );
  const filter: Filter<RideDocument> = {
    _id: rideId,
    ...(passengerAction ? {} : { driverId: user._id }),
    date: action === "complete" ? { $lte: today() } : { $gte: today() },
    cancelledAt: { $exists: false },
    bookings: {
      $elemMatch: {
        id: bookingId,
        status: booking.status,
        ...(passengerAction ? { passengerId: user._id } : {}),
      },
    },
  };
  const change =
    action === "approve"
      ? -booking.seats
      : action === "cancel" && booking.status === "Approved"
        ? booking.seats
        : 0;
  if (action === "approve") filter.availableSeats = { $gte: booking.seats };
  const now = new Date();
  // Status, audit history and seat inventory live in the same document, so the
  // conditional update cannot approve two requests for the same seats.
  const result = await rides.updateOne(filter, {
    $set: { "bookings.$.status": nextStatus, "bookings.$.updatedAt": now },
    $push: {
      "bookings.$.events": { status: nextStatus, actorId: user._id, at: now },
    },
    $inc: { availableSeats: change },
  });
  if (!result.modifiedCount) {
    const latest = await rides.findOne({ _id: rideId });
    if (
      latest?.bookings.find((entry) => entry.id === bookingId)?.status ===
      nextStatus
    )
      return nextStatus;
    throw new ApiError(
      409,
      action === "approve"
        ? "Not enough seats remain or the request has already changed."
        : "The booking has changed. Refresh and try again.",
    );
  }
  const recipient = passengerAction ? ride.driverId : booking.passengerId;
  await notify(
    recipient,
    `booking:${booking.id}:${nextStatus}`,
    "booking",
    `Booking ${nextStatus.toLowerCase()}`,
    `${ride.from} to ${ride.to} · ${nextStatus}`,
    passengerAction
      ? "/my-rides"
      : nextStatus === "Completed"
        ? `/rate/${rideId}/${bookingId}`
        : "/trips",
  );
  return nextStatus;
}
