import { controlClass } from "../shared/styles";
import {
  today
} from "../../../lib/types";
import { currency, formatDate } from "../shared/model";
import { Button, Card, Counter, Heading, Notice } from "../shared/ui";

import { footer, missing } from "../shared/screen-helpers";
import type { WayfareController } from "../use-wayfare-controller";

const stopOptionsClass =
  "grid gap-2 [&>button]:flex [&>button]:min-h-12 [&>button]:items-center [&>button]:justify-between [&>button]:gap-2 [&>button]:rounded-md [&>button]:border [&>button]:border-zinc-300 [&>button]:px-3 [&>button]:py-2 [&>button]:text-left [&>button]:text-sm [&>button:hover]:border-zinc-700 [&>button[aria-pressed=true]]:border-[#121b2b] [&>button[aria-pressed=true]]:bg-[#121b2b] [&>button[aria-pressed=true]]:text-white";

export function RequestScreen({
  ride,
  pickup,
  setPickup,
  dropoff,
  setDropoff,
  seats,
  setSeats,
  note,
  setNote,
  sendRequest,
  busy,
  inputRide,
  segmentKey,
  go
}: Pick<WayfareController,
  "ride" |
  "pickup" |
  "setPickup" |
  "dropoff" |
  "setDropoff" |
  "seats" |
  "setSeats" |
  "note" |
  "setNote" |
  "sendRequest" |
  "busy" |
  "inputRide" |
  "segmentKey" |
  "go"
>) {
  if (!ride)
    return missing(go,
      "Ride not found",
      "This ride may have expired or is unavailable.",
    );
  if (ride.cancelled || ride.isOwn || !ride.seats || ride.date < today())
    return missing(go,
      "Ride unavailable",
      "This ride cannot accept a seat request.",
    );
  return (
    <>
      <Heading
        title="Send a seat request"
        description={`${formatDate(ride.date)} · ${ride.driver}`}
      />
      <div className="grid min-w-0 content-start gap-4">
        <Card>
          <h2>Your stops</h2>
          <small>Get in</small>
          <div className={stopOptionsClass}>
            {ride.stops.slice(0, -1).map((stop, i) => (
              <button
                key={i}
                aria-pressed={pickup === i}
                onClick={() => {
                  setPickup(i);
                  if (dropoff <= i) setDropoff(i + 1);
                }}
              >
                {stop.name}
                <small className="shrink-0 text-xs opacity-90">
                  {pickup === i ? "✓ " : ""}
                  {stop.time}
                </small>
              </button>
            ))}
          </div>
          <small>Get out</small>
          <div className={stopOptionsClass}>
            {ride.stops.map(
              (stop, i) =>
                i > pickup && (
                  <button
                    key={i}
                    aria-pressed={dropoff === i}
                    onClick={() => setDropoff(i)}
                  >
                    {stop.name}
                    <small className="shrink-0 text-xs opacity-90">
                      {dropoff === i ? "✓ " : ""}
                      {stop.time}
                    </small>
                  </button>
                ),
            )}
          </div>
        </Card>
        <Card horizontal className="justify-between">
          <div>
            <h2>Seats</h2>
            <small>{ride.seats} available</small>
          </div>
          <Counter value={seats} max={ride.seats} onChange={setSeats} />
        </Card>
        <Card>
          <h2>Note to driver</h2>
          <small>Optional · Make pickup easier.</small>
          <textarea
            className={controlClass}
            aria-label="Note to driver"
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="I'll be by the main entrance."
            rows={3}
          />
        </Card>
        <Notice>
          The driver needs to approve your request before you can call them.
        </Notice>
      </div>
      {footer(
        <div className="grid w-full gap-2">
          <div className="flex min-w-0 items-center justify-between gap-2 [&>strong]:text-base [&>strong]:tabular-nums">
            <small>Estimated total</small>
            <strong>{currency(ride.price * seats, ride.currency)}</strong>
          </div>
          <Button
            onClick={sendRequest}
            disabled={
              busy ||
              inputRide !== segmentKey ||
              pickup >= dropoff ||
              seats > ride.seats ||
              !ride.seats
            }
          >
            Send request
          </Button>
        </div>,
      )}
    </>
  );
}
