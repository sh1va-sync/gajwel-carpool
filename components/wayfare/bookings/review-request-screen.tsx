import {
  Check,
  X
} from "lucide-react";
import {
  today
} from "../../../lib/types";
import { formatDate } from "../shared/model";
import { Badge, Button, Card, Heading, Notice, StopList } from "../shared/ui";

import { footer, missing, tripActions } from "../shared/screen-helpers";
import type { WayfareController } from "../use-wayfare-controller";

export function ReviewRequestScreen({
  incoming,
  parts,
  bookingAction,
  go,
  setToast,
  busy
}: Pick<WayfareController,
  "incoming" |
  "parts" |
  "bookingAction" |
  "go" |
  "setToast" |
  "busy"
>) {
  const selectedTrip = incoming.find((t) => t.id === parts[1]);
  if (!selectedTrip)
    return missing(go,
      "Request not found",
      "You can review requests for your own rides in My rides.",
    );
  const requestedRide = selectedTrip.ride;
  const remaining = requestedRide.seats;
  const canRespond =
    selectedTrip.status === "Pending" && requestedRide.date >= today();
  const respond = (approved: boolean) =>
    bookingAction(selectedTrip, approved ? "approve" : "reject", () => {
      go("/my-rides");
      setToast(approved ? "Request approved" : "Request rejected");
    });
  return (
    <>
      <Heading
        eyebrow="SEAT REQUEST"
        title="Review request"
        description="Check the stops and seat count before you respond."
      />
      <Card>
        <div className="flex min-w-0 items-center justify-between gap-2">
          <h2>{selectedTrip.passengerName}</h2>
          <Badge tone={selectedTrip.status === "Pending" ? "amber" : "mint"}>
            {selectedTrip.status}
          </Badge>
        </div>
        <p>
          {selectedTrip.seats} {selectedTrip.seats === 1 ? "seat" : "seats"}{" "}
          requested · {formatDate(requestedRide.date)}
        </p>
      </Card>
      <Card>
        <h2>Requested stops</h2>
        <StopList
          stops={requestedRide.stops}
          pickup={selectedTrip.pickup}
          dropoff={selectedTrip.dropoff}
        />
      </Card>
      <Card>
        <small>Note from {selectedTrip.passengerName.split(" ")[0]}</small>
        <p>{selectedTrip.note || "No note provided."}</p>
      </Card>
      {tripActions(go, selectedTrip)}
      {canRespond && remaining < selectedTrip.seats && (
        <Notice>
          There are not enough seats available for this request.
        </Notice>
      )}
      {canRespond &&
        footer(
          <div className="flex flex-wrap items-center gap-2 [&>input]:min-w-0 [&>input]:flex-1 w-full">
            <Button
              variant="danger"
              onClick={() => respond(false)}
              disabled={busy}
            >
              Reject <X size={16} />
            </Button>
            <Button
              onClick={() => respond(true)}
              disabled={busy || remaining < selectedTrip.seats}
            >
              Approve <Check size={16} />
            </Button>
          </div>,
        )}
    </>
  );
}
