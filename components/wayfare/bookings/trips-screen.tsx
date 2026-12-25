import {
  BriefcaseBusiness,
  CheckCircle2,
  Clock,
  Lock,
  Phone
} from "lucide-react";
import {
  today,
  type TripStatus
} from "../../../lib/types";
import { Button, Card, Heading, Notice, Segments } from "../shared/ui";

import { tripCard } from "../shared/screen-helpers";
import type { WayfareController } from "../use-wayfare-controller";

export function TripsScreen({
  trips,
  tripTab,
  setTripTab,
  busy,
  bookingAction,
  go
}: Pick<WayfareController,
  "trips" |
  "tripTab" |
  "setTripTab" |
  "busy" |
  "bookingAction" |
  "go"
>) {
  const shown = trips.filter(
    (t) =>
      t.status === tripTab ||
      (tripTab === "Cancelled" && t.status === "Rejected"),
  );
  return (
    <>
      <Heading
        eyebrow="PASSENGER"
        title="My trips"
        description="Track your bookings and upcoming journeys."
      />
      <div id="tour-trip-status">
        <Segments
          items={["Pending", "Approved", "Completed", "Cancelled"]}
          value={tripTab}
          onChange={(v) => setTripTab(v as TripStatus)}
        />
      </div>
      {shown.length ? (
        shown.map((t) => (
          <div className="grid min-w-0 content-start gap-4" key={t.id}>
            {tripCard(go, t)}
            {t.status === "Pending" ? (
              <Notice icon={Lock}>
                <strong>Driver number is private</strong>
                <small>Available after approval.</small>
              </Notice>
            ) : t.status === "Approved" && t.ride.phone ? (
              <Notice icon={Phone}>
                <a href={`tel:${t.ride.phone.replace(/[^\d+]/g, "")}`}>
                  Call {t.ride.driver.split(" ")[0]} · {t.ride.phone}
                </a>
                <small>
                  {t.ride.plate
                    ? `License plate: ${t.ride.plate}`
                    : "Confirm your pickup with the driver."}
                </small>
              </Notice>
            ) : null}
            <Card>
              <h2>Booking timeline</h2>
              <div className="flex items-start gap-2 [&>svg]:shrink-0">
                <CheckCircle2 />
                <div>
                  <strong>Request sent</strong>
                  <small>{t.seats} seat requested.</small>
                </div>
              </div>
              <div className="flex items-start gap-2 [&>svg]:shrink-0">
                <Clock />
                <div>
                  <strong>
                    {t.status === "Pending"
                      ? "Awaiting driver approval"
                      : t.status === "Approved"
                        ? "Your seat is confirmed"
                        : t.status}
                  </strong>
                  <small>
                    {t.status === "Pending"
                      ? `You'll get an alert when ${t.ride.driver.split(" ")[0]} responds.`
                      : "Your booking has been updated."}
                  </small>
                </div>
              </div>
              {(t.status === "Pending" || t.status === "Approved") &&
                t.ride.date >= today() && (
                  <Button
                    variant="outline"
                    disabled={busy}
                    onClick={() =>
                      bookingAction(t, "cancel", () =>
                        setTripTab("Cancelled"),
                      )
                    }
                  >
                    Cancel trip
                  </Button>
                )}
            </Card>
          </div>
        ))
      ) : (
        <Card className="justify-items-start gap-3 border-dashed py-6">
          <span className="grid size-10 shrink-0 place-items-center rounded-md bg-zinc-100 text-[#121b2b] [&>svg]:size-5">
            <BriefcaseBusiness />
          </span>
          <h2>No {tripTab.toLowerCase()} trips</h2>
          <p>Your journeys will appear here.</p>
          <Button onClick={() => go("/")}>Find a ride</Button>
        </Card>
      )}
    </>
  );
}
