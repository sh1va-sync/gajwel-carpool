import {
  CarFront,
  ShieldCheck,
  Star
} from "lucide-react";
import {
  today
} from "../../../lib/types";
import { DriverReviews } from "../activity/reviews";
import { currency, formatDate, minutes } from "../shared/model";
import { Button, Card, Heading, Notice, StopList } from "../shared/ui";

import { footer, missing } from "../shared/screen-helpers";
import type { WayfareController } from "../use-wayfare-controller";

export function RideScreen({
  ride,
  matchPickup,
  matchDropoff,
  startRequest,
  go
}: Pick<WayfareController,
  "ride" |
  "matchPickup" |
  "matchDropoff" |
  "startRequest" |
  "go"
>) {
  if (!ride)
    return missing(go,
      "Ride not found",
      "This ride may have expired or is unavailable.",
    );
  return (
    <>
      <Heading
        eyebrow={`${formatDate(ride.date)} ? ${minutes(ride.stops[matchPickup].time, ride.stops[matchDropoff].time)} min`}
        title={`${ride.stops[matchPickup].name} to ${ride.stops[matchDropoff].name}`}
        description={`${ride.stops[matchPickup].time} departure · ${ride.stops[matchDropoff].time} arrival · IST`}
      />
      <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)]">
        <Card>
          <h2>Stops and times</h2>
          <StopList
            stops={ride.stops}
            pickup={matchPickup}
            dropoff={matchDropoff}
          />
        </Card>
        <div className="grid min-w-0 content-start gap-4">
          <Card>
            <h2>Your driver</h2>
            <strong>{ride.driver}</strong>
            {ride.rating ? (
              <span className="inline-flex items-center gap-1 text-xs font-semibold text-zinc-700 [&>svg]:text-amber-700">
                <Star size={16} fill="currentColor" />
                {ride.rating.average.toFixed(1)} · {ride.rating.count} reviews
              </span>
            ) : (
              <small>No ratings yet</small>
            )}
            <p className="flex items-center gap-2 text-sm text-zinc-700">
              <CarFront size={17} /> {ride.car}
            </p>
            {ride.note && <p>{ride.note}</p>}
          </Card>
          <DriverReviews rideId={ride.id} />
          <Notice icon={ShieldCheck}>
            Your request needs driver approval before contact details are
            shared.
          </Notice>
        </div>
      </div>
      {footer(
        <>
          <div className="grid shrink-0 [&>strong]:text-base [&>strong]:tabular-nums">
            <strong>{currency(ride.price, ride.currency)} / seat</strong>
            <small>{ride.seats} seats left</small>
          </div>
          <Button
            onClick={startRequest}
            disabled={
              ride.cancelled ||
              !ride.seats ||
              ride.isOwn ||
              ride.date < today()
            }
          >
            {ride.isOwn
              ? "Your ride"
              : ride.date < today()
                ? "Ride expired"
                : !ride.seats
                  ? "Ride full"
                  : "Request seat"}
          </Button>
        </>,
      )}
    </>
  );
}
