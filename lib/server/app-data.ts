import type { Filter } from "mongodb";
import {
  today,
  type AppData,
  type RatingSummary,
  type Ride,
  type Trip
} from "../types";
import { listActivity } from "./activity";
import { publicProfile } from "./auth";
import {
  collections,
  type BookingDocument,
  type RideDocument,
  type UserDocument,
} from "./db";

function publicRide(
  ride: RideDocument,
  names: Map<string, string>,
  viewerId?: string,
  privateContact = false,
  rating?: RatingSummary,
): Ride {
  const isOwn = ride.driverId === viewerId;
  return {
    id: ride._id,
    from: ride.from,
    to: ride.to,
    date: ride.date,
    driver: names.get(ride.driverId) || "Driver",
    car: `${ride.color} ${ride.model}`,
    seats: ride.availableSeats,
    price: ride.priceCents / 100,
    currency: ride.currency || "USD",
    seriesId: ride.seriesId,
    recurrence: ride.recurrence,
    cancelled: Boolean(ride.cancelledAt),
    rating,
    stops: ride.stops,
    note: ride.note,
    isOwn,
    ...(isOwn || privateContact
      ? { phone: ride.phone, plate: ride.plate }
      : {}),
  };
}

function bookingView(
  ride: RideDocument,
  booking: BookingDocument,
  names: Map<string, string>,
  viewerId: string,
  reviewed = false,
  rating?: RatingSummary,
): Trip {
  const privateContact =
    booking.passengerId === viewerId &&
    ["Approved", "Completed"].includes(booking.status);
  return {
    id: booking.id,
    ride: publicRide(ride, names, viewerId, privateContact, rating),
    passengerName: names.get(booking.passengerId) || "Passenger",
    pickup: booking.pickup,
    dropoff: booking.dropoff,
    seats: booking.seats,
    note: booking.note,
    status: booking.status,
    updatedAt: booking.updatedAt.toISOString(),
    reviewed,
  };
}

export async function appData(user: UserDocument | null): Promise<AppData> {
  const { rides, users, reviews } = await collections();
  const filter: Filter<RideDocument> = user
    ? {
      $or: [
        { date: { $gte: today() }, cancelledAt: { $exists: false } },
        { driverId: user._id },
        { "bookings.passengerId": user._id },
      ],
    }
    : { date: { $gte: today() }, cancelledAt: { $exists: false } };
  const documents = await rides
    .find(filter)
    .sort({ date: 1, createdAt: -1 })
    .toArray();
  const nameIds = new Set<string>();
  for (const ride of documents) {
    nameIds.add(ride.driverId);
    if (user && ride.driverId === user._id)
      for (const booking of ride.bookings) nameIds.add(booking.passengerId);
  }
  if (user) nameIds.add(user._id);
  const [summaries, personalReviews, activity, personalRating] =
    await Promise.all([
      reviews
        .aggregate<{ _id: string; average: number; count: number }>([
          { $match: { targetId: { $in: [...nameIds] }, targetRole: "driver" } },
          {
            $group: {
              _id: "$targetId",
              average: { $avg: "$rating" },
              count: { $sum: 1 },
            },
          },
        ])
        .toArray(),
      user
        ? reviews
          .find({ authorId: user._id }, { projection: { bookingId: 1 } })
          .toArray()
        : Promise.resolve([]),
      user ? listActivity(user._id) : Promise.resolve([]),
      user
        ? reviews
          .aggregate<RatingSummary>([
            { $match: { targetId: user._id } },
            {
              $group: {
                _id: null,
                average: { $avg: "$rating" },
                count: { $sum: 1 },
              },
            },
          ])
          .next()
        : Promise.resolve(null),
    ]);
  const ratings = new Map(
    summaries.map((row) => [
      row._id,
      { average: row.average, count: row.count },
    ]),
  );
  const reviewed = new Set(personalReviews.map((row) => row.bookingId));
  const names = new Map(
    (
      await users
        .find(
          { _id: { $in: [...nameIds] } },
          { projection: { _id: 1, name: 1 } },
        )
        .toArray()
    ).map((entry) => [entry._id, entry.name]),
  );
  const data: AppData = {
    profile: user ? publicProfile(user) : null,
    rides: [],
    published: [],
    trips: [],
    incoming: [],
    activity,
  };
  if (data.profile && personalRating)
    data.profile.rating = {
      average: personalRating.average,
      count: personalRating.count,
    };
  for (const ride of documents) {
    const rating = ratings.get(ride.driverId);
    const view = publicRide(ride, names, user?._id, false, rating);
    if (ride.date >= today() && !ride.cancelledAt) data.rides.push(view);
    if (!user) continue;
    if (ride.driverId === user._id) {
      data.published.push(view);
      data.incoming.push(
        ...ride.bookings.map((booking) =>
          bookingView(
            ride,
            booking,
            names,
            user._id,
            reviewed.has(booking.id),
            rating,
          ),
        ),
      );
    }
    for (const booking of ride.bookings) {
      if (booking.passengerId === user._id)
        data.trips.push(
          bookingView(
            ride,
            booking,
            names,
            user._id,
            reviewed.has(booking.id),
            rating,
          ),
        );
    }
  }
  data.trips.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
  data.incoming.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
  return data;
}
