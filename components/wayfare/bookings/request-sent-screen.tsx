import {
  Check
} from "lucide-react";
import { formatDate } from "../shared/model";
import { Badge, Button, Card } from "../shared/ui";

import { missing } from "../shared/screen-helpers";
import type { WayfareController } from "../use-wayfare-controller";

export function RequestSentScreen({
  currentTrip,
  setTripTab,
  go
}: Pick<WayfareController,
  "currentTrip" |
  "setTripTab" |
  "go"
>) {
  if (!currentTrip)
    return missing(go,
      "Request not found",
      "Your booking is available in My trips.",
    );
  return (
    <>
      <div className="grid justify-items-start gap-3 rounded-lg bg-[#121b2b] p-5 text-white sm:p-8 [&_p]:text-zinc-300">
        <span className="grid size-12 place-items-center rounded-md bg-amber-400 text-[#121b2b]">
          <Check size={24} />
        </span>
        <div className="text-xs font-semibold text-zinc-600">REQUEST SENT</div>
        <h1>You're on the list.</h1>
        <p>
          {currentTrip?.ride.driver || "Your driver"} will review your
          request. We'll let you know when they respond.
        </p>
      </div>
      {currentTrip && (
        <Card>
          <div className="flex min-w-0 items-center justify-between gap-2">
            <h2>Your request</h2>
            <Badge tone="amber">Pending</Badge>
          </div>
          <small>
            {formatDate(currentTrip.ride.date)} · {currentTrip.ride.from} →{" "}
            {currentTrip.ride.to}
          </small>
          <p>
            <small>Get in</small>
            <strong>
              {currentTrip.ride.stops[currentTrip.pickup].name} ·{" "}
              {currentTrip.ride.stops[currentTrip.pickup].time}
            </strong>
          </p>
          <p>
            <small>Get out</small>
            <strong>
              {currentTrip.ride.stops[currentTrip.dropoff].name} ·{" "}
              {currentTrip.ride.stops[currentTrip.dropoff].time}
            </strong>
          </p>
        </Card>
      )}
      <div className="grid min-w-0 content-start gap-4">
        <Button
          onClick={() => {
            setTripTab("Pending");
            go("/trips");
          }}
        >
          View my trip
        </Button>
        <Button variant="outline" onClick={() => go("/")}>
          Back to search
        </Button>
      </div>
    </>
  );
}
