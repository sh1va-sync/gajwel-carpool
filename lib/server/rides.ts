import type { Filter } from "mongodb";
import { createHash, randomUUID } from "node:crypto";
import { occurrenceDates } from "../matching";
import {
  today,
  type Recurrence,
  type Stop
} from "../types";
import { notify } from "./activity";
import {
  collections,
  type RideDocument,
  type UserDocument
} from "./db";
import { ApiError, integer, phone, text } from "./http";

import { activeStatuses } from "./bookings";

function dateInput(value: unknown) {
  const date = text(value, "ride date", 10);
  if (
    !/^\d{4}-\d{2}-\d{2}$/.test(date) ||
    Number.isNaN(Date.parse(date)) ||
    new Date(date).toISOString().slice(0, 10) !== date ||
    date < today()
  ) {
    throw new ApiError(400, "Choose a valid date today or in the future.");
  }
  return date;
}

function stopInput(value: unknown): Stop[] {
  if (!Array.isArray(value) || value.length < 2 || value.length > 20)
    throw new ApiError(400, "Add between 2 and 20 route stops.");
  const stops = value.map((entry: unknown) => {
    if (!entry || typeof entry !== "object" || Array.isArray(entry))
      throw new ApiError(400, "Enter valid route stops.");
    const stop = entry as Record<string, unknown>;
    const time = text(stop.time, "stop time", 5);
    if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(time))
      throw new ApiError(400, "Enter a valid stop time.");
    return {
      name: text(stop.name, "stop name", 160),
      city: text(stop.city ?? "", "stop city", 120, false),
      time,
    };
  });
  if (
    stops.some((stop, index) => index > 0 && stop.time < stops[index - 1].time)
  ) {
    throw new ApiError(
      400,
      "Stop times must be in chronological order during the ride date.",
    );
  }
  return stops;
}

function recurrenceInput(value: unknown, date: string): Recurrence | undefined {
  if (value === undefined || value === null) return undefined;
  if (typeof value !== "object" || Array.isArray(value))
    throw new ApiError(400, "Choose a valid recurring schedule.");
  const input = value as Record<string, unknown>;
  if (!Array.isArray(input.days) || !input.days.length || input.days.length > 7)
    throw new ApiError(400, "Select at least one repeating day.");
  const days = [
    ...new Set(input.days.map((day) => integer(day, "weekday", 0, 6))),
  ].sort();
  const until = dateInput(input.until);
  if (until < date || (Date.parse(until) - Date.parse(date)) / 86400000 > 89)
    throw new ApiError(
      400,
      "Choose a recurring end date within 90 days of the start date.",
    );
  if (!occurrenceDates(date, { days, until }).length)
    throw new ApiError(400, "The schedule has no matching dates.");
  return { days, until };
}

const stableId = (value: string) =>
  createHash("sha256").update(value).digest("hex");

export async function createRide(
  user: UserDocument,
  input: Record<string, unknown>,
) {
  const from = text(input.from, "departure city", 120);
  const to = text(input.to, "destination city", 120);
  if (from.toLowerCase() === to.toLowerCase())
    throw new ApiError(
      400,
      "Choose different departure and destination locations.",
    );
  const price = input.price;
  if (
    typeof price !== "number" ||
    !Number.isFinite(price) ||
    price < 0 ||
    price > 10000 ||
    Math.abs(price * 100 - Math.round(price * 100)) > 0.000001
  ) {
    throw new ApiError(
      400,
      "Enter a valid price with up to two decimal places.",
    );
  }
  const capacity = integer(input.seats, "seat count", 1, 6);
  const date = dateInput(input.date);
  const recurrence = recurrenceInput(input.recurrence, date);
  const dates = occurrenceDates(date, recurrence);
  const requestId =
    input.requestId === undefined
      ? randomUUID()
      : text(input.requestId, "publish request ID", 80);
  const seriesId = stableId(`${user._id}:${requestId}`);
  const ride: RideDocument = {
    _id: stableId(`${seriesId}:${dates[0]}`),
    driverId: user._id,
    from,
    to,
    date: dates[0],
    stops: stopInput(input.stops),
    vehicle: text(input.vehicle, "vehicle type", 60),
    model: text(input.model, "vehicle make and model", 100),
    color: text(input.color, "vehicle color", 60),
    plate: text(input.plate, "license plate", 32),
    phone: phone(input.phone, true),
    note: text(input.note ?? "", "ride note", 1000, false),
    capacity,
    availableSeats: capacity,
    priceCents: Math.round(price * 100),
    currency: "INR",
    ...(recurrence ? { seriesId, recurrence } : {}),
    createdAt: new Date(),
    bookings: [],
  };
  const { rides } = await collections();
  // Each occurrence has independent bookings. Upserts use stable IDs so a
  // retried publication safely finishes a partially-created series.
  await rides.bulkWrite(
    dates.map((day) => {
      const occurrence = {
        ...ride,
        _id: stableId(`${seriesId}:${day}`),
        date: day,
      };
      return {
        updateOne: {
          filter: { _id: occurrence._id, driverId: user._id },
          update: { $setOnInsert: occurrence },
          upsert: true,
        },
      };
    }),
    { ordered: true },
  );
  return { id: ride._id, count: dates.length };
}

export async function cancelRide(
  user: UserDocument,
  input: Record<string, unknown>,
) {
  const rideId = text(input.rideId, "ride ID", 64);
  const { rides } = await collections();
  const ride = await rides.findOne({ _id: rideId, driverId: user._id });
  if (!ride) throw new ApiError(404, "Your ride was not found.");
  const series = input.series === true;
  if (series && !ride.seriesId)
    throw new ApiError(400, "This ride is not part of a recurring series.");
  const filter: Filter<RideDocument> = {
    driverId: user._id,
    date: { $gte: today() },
    cancelledAt: { $exists: false },
    ...(series ? { seriesId: ride.seriesId } : { _id: rideId }),
  };
  const occurrences = await rides
    .find(filter, { projection: { _id: 1 } })
    .toArray();
  let count = 0;
  for (const item of occurrences) {
    const now = new Date();
    const previous = await rides.findOneAndUpdate(
      { ...filter, _id: item._id },
      {
        $set: {
          cancelledAt: now,
          availableSeats: 0,
          "bookings.$[active].status": "Cancelled",
          "bookings.$[active].updatedAt": now,
        },
        $push: {
          "bookings.$[active].events": {
            status: "Cancelled",
            actorId: user._id,
            at: now,
          },
        },
      },
      {
        arrayFilters: [{ "active.status": { $in: activeStatuses } }],
        returnDocument: "before",
      },
    );
    if (!previous) continue;
    count++;
    await Promise.all(
      previous.bookings
        .filter((booking) => activeStatuses.includes(booking.status))
        .map((booking) =>
          notify(
            booking.passengerId,
            `ride-cancel:${previous._id}:${booking.id}`,
            "booking",
            "Ride cancelled",
            `${previous.from} to ${previous.to} has been cancelled by the driver.`,
            "/trips",
          ),
        ),
    );
  }
  return { count };
}
