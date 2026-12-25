import { collections } from "./db";
import { ApiError } from "./http";

export async function bookingAccess(
  userId: string,
  rideId: string,
  bookingId: string,
) {
  const { rides } = await collections();
  const ride = await rides.findOne({ _id: rideId, "bookings.id": bookingId });
  const booking = ride?.bookings.find((item) => item.id === bookingId);
  if (!ride || !booking) throw new ApiError(404, "Booking not found.");
  if (ride.driverId !== userId && booking.passengerId !== userId)
    throw new ApiError(403, "You are not part of this booking.");
  return {
    ride,
    booking,
    otherId: ride.driverId === userId ? booking.passengerId : ride.driverId,
  };
}
