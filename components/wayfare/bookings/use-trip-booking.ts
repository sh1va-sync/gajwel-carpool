import {
  useEffect,
  useState
} from "react";
import { api } from "../../../lib/client-api";
import {
  type Ride,
  type Trip,
  type TripStatus
} from "../../../lib/types";

import type { Mutate } from "../shell/use-app-data";

interface BookingOptions {
  screen: string;
  parts: string[];
  availableRides: Ride[];
  published: Ride[];
  trips: Trip[];
  requestedSeats: number;
  loggedIn: boolean;
  go: (href: string) => void;
  authenticate: (destination: string, signup?: boolean) => void;
  mutate: Mutate;
}

export function useTripBooking({
  screen, parts, availableRides, published, trips, requestedSeats,
  loggedIn, go, authenticate, mutate,
}: BookingOptions) {
  const [tripTab, setTripTab] = useState<TripStatus>("Pending");
  const [driverTab, setDriverTab] = useState("Upcoming");
  const [pickup, setPickup] = useState(0);
  const [dropoff, setDropoff] = useState(1);
  const [seats, setSeats] = useState(1);
  const [note, setNote] = useState("");
  const [inputRide, setInputRide] = useState("");

  const [cancelTarget, setCancelTarget] = useState<{
    ride: Ride;
    series: boolean;
  } | null>(null);

  const ride =
    availableRides.find((r) => r.id === parts[1]) ||
    published.find((r) => r.id === parts[1]);
  const currentTrip = trips.find((t) => t.id === parts[1]);
  const routePickup = Number(parts[2]);
  const routeDropoff = Number(parts[3]);
  const validSegment =
    !!ride &&
    Number.isInteger(routePickup) &&
    Number.isInteger(routeDropoff) &&
    routePickup >= 0 &&
    routeDropoff > routePickup &&
    routeDropoff < ride.stops.length;
  const matchPickup = validSegment ? routePickup : 0;
  const matchDropoff = validSegment
    ? routeDropoff
    : (ride?.stops.length || 2) - 1;
  const segmentKey = `${ride?.id || ""}:${matchPickup}:${matchDropoff}`;
  useEffect(() => {
    if (screen === "request" && ride && inputRide !== segmentKey) {
      setPickup(matchPickup);
      setDropoff(matchDropoff);
      setSeats(Math.max(1, Math.min(requestedSeats, ride.seats)));
      setNote("");
      setInputRide(segmentKey);
    }
  }, [
    screen,
    ride,
    inputRide,
    segmentKey,
    matchPickup,
    matchDropoff,
    requestedSeats,
  ]);

  const startRequest = () => {
    if (!ride) return;
    const destination = `/request/${ride.id}/${matchPickup}/${matchDropoff}`;
    if (!loggedIn) {
      authenticate(destination);
      return;
    }
    go(destination);
  };
  const sendRequest = () => {
    if (!ride) return;
    void mutate(
      () =>
        api<{ id: string }>("bookings", "POST", {
          rideId: ride.id,
          pickup,
          dropoff,
          seats,
          note,
        }),
      (result) => {
        setTripTab("Pending");
        go(`/sent/${result.id}`);
      },
    );
  };

  const bookingAction = (
    trip: Trip,
    action: "approve" | "reject" | "cancel" | "complete",
    after: () => void,
  ) => {
    void mutate(
      () =>
        api("bookings", "PATCH", {
          rideId: trip.ride.id,
          bookingId: trip.id,
          action,
        }),
      after,
    );
  };

  return {
    tripTab,
    setTripTab,
    driverTab,
    setDriverTab,
    pickup,
    setPickup,
    dropoff,
    setDropoff,
    seats,
    setSeats,
    note,
    setNote,
    inputRide,
    setInputRide,
    cancelTarget,
    setCancelTarget,
    ride,
    currentTrip,
    matchPickup,
    matchDropoff,
    segmentKey,
    startRequest,
    sendRequest,
    bookingAction,
  };
}
