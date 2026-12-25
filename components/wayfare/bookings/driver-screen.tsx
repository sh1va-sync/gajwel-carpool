import {
  ArrowRight,
  CarFront,
  CheckCircle2,
  Info,
  Repeat,
  ShieldCheck
} from "lucide-react";
import { api } from "../../../lib/client-api";
import {
  today
} from "../../../lib/types";
import { currency, formatDate } from "../shared/model";
import { Badge, Button, Card, Heading, Notice, Segments } from "../shared/ui";

import { tripActions } from "../shared/screen-helpers";
import type { WayfareController } from "../use-wayfare-controller";

export function DriverScreen({
  published,
  driverTab,
  setDriverTab,
  incoming,
  go,
  busy,
  bookingAction,
  setToast,
  cancelTarget,
  setCancelTarget,
  mutate
}: Pick<WayfareController,
  "published" |
  "driverTab" |
  "setDriverTab" |
  "incoming" |
  "go" |
  "busy" |
  "bookingAction" |
  "setToast" |
  "cancelTarget" |
  "setCancelTarget" |
  "mutate"
>) {
  const offered = published.filter((r) =>
    driverTab === "Upcoming"
      ? r.date >= today() && !r.cancelled
      : r.date < today() || r.cancelled,
  );
  return (
    <>
      <Heading
       
        title="My rides"
        description="See the rides you offer and manage seat requests."
      />
      <Segments
        items={["Upcoming", "Past"]}
        value={driverTab}
        onChange={setDriverTab}
      />
      {offered.length ? (
        offered.map((r) => {
          const requests = incoming.filter((t) => t.ride.id === r.id);
          const pending = requests.filter((t) => t.status === "Pending");
          return (
            <Card key={r.id}>
              <div className="flex min-w-0 items-center justify-between gap-2">
                <div className="text-xs font-semibold text-zinc-600">
                  {formatDate(r.date)} / {r.stops[0].time}
                </div>
                <Badge
                  tone={
                    r.cancelled ? "red" : pending.length ? "amber" : "mint"
                  }
                >
                  {r.cancelled
                    ? "Cancelled"
                    : pending.length
                      ? `${pending.length} pending`
                      : "Published"}
                </Badge>
              </div>
              <h2>
                {r.from} → {r.to}
              </h2>
              {r.seriesId && (
                <small className="flex items-center gap-1.5 text-zinc-600">
                  <Repeat size={16} /> Recurring ride ·{" "}
                  {
                    published.filter(
                      (p) =>
                        p.seriesId === r.seriesId &&
                        !p.cancelled &&
                        p.date >= today(),
                    ).length
                  }{" "}
                  upcoming
                </small>
              )}
              <p>
                {r.cancelled ? "Cancelled" : `${r.seats} seats available`} ·{" "}
                {currency(r.price, r.currency)} per seat
              </p>
              {requests.map((t) => (
                <div className="grid min-w-0 content-start gap-4 border-t border-zinc-200 pt-3" key={t.id}>
                  <div>
                    <strong>{t.passengerName}</strong>
                    <small>
                      {t.seats} {t.seats === 1 ? "seat" : "seats"} ·{" "}
                      {t.ride.stops[t.pickup].name} to{" "}
                      {t.ride.stops[t.dropoff].name}
                    </small>
                  </div>
                  {tripActions(go, t)}
                  {t.status === "Pending" &&
                    r.date >= today() &&
                    !r.cancelled ? (
                    <Button onClick={() => go(`/review/${t.id}`)}>
                      Review request <ArrowRight size={16} />
                    </Button>
                  ) : (
                    <>
                      <Notice
                        icon={
                          t.status === "Approved" || t.status === "Completed"
                            ? CheckCircle2
                            : Info
                        }
                      >
                        Request {t.status.toLowerCase()}.
                      </Notice>
                      {t.status === "Approved" && r.date <= today() && (
                        <Button
                          disabled={busy}
                          variant="outline"
                          onClick={() =>
                            bookingAction(t, "complete", () =>
                              setToast("Trip completed"),
                            )
                          }
                        >
                          Mark completed
                        </Button>
                      )}
                    </>
                  )}
                </div>
              ))}
              {!requests.length && (
                <small className="border-t border-zinc-200 pt-3">No seat requests yet.</small>
              )}
              {r.date >= today() && !r.cancelled && (
                <>
                  {cancelTarget?.ride.id === r.id ? (
                    <div className="grid gap-3 border-l-2 border-red-700 bg-zinc-50 p-3">
                      <strong>
                        {cancelTarget.series
                          ? "Cancel all upcoming rides in this series?"
                          : "Cancel this ride?"}
                      </strong>
                      <p>Passengers with active requests will be notified.</p>
                      <div className="flex flex-wrap items-center gap-2 [&>input]:min-w-0 [&>input]:flex-1">
                        <Button
                          variant="outline"
                          onClick={() => setCancelTarget(null)}
                        >
                          Keep ride
                        </Button>
                        <Button
                          variant="danger"
                          disabled={busy}
                          onClick={() =>
                            void mutate(
                              () =>
                                api<{ count: number }>("rides", "PATCH", {
                                  rideId: r.id,
                                  series: cancelTarget.series,
                                }),
                              (result) => {
                                setCancelTarget(null);
                                setToast(`${result.count} ride(s) cancelled`);
                              },
                            )
                          }
                        >
                          Confirm cancellation
                        </Button>
                      </div>
                    </div>
                  ) : (
                    <div className="flex flex-wrap items-center gap-2 [&>input]:min-w-0 [&>input]:flex-1">
                      <Button
                        variant="outline"
                        onClick={() =>
                          setCancelTarget({ ride: r, series: false })
                        }
                      >
                        Cancel ride
                      </Button>
                      {r.seriesId && (
                        <Button
                          variant="outline"
                          onClick={() =>
                            setCancelTarget({ ride: r, series: true })
                          }
                        >
                          Cancel series
                        </Button>
                      )}
                    </div>
                  )}
                </>
              )}
            </Card>
          );
        })
      ) : (
        <Card className="justify-items-start gap-3 border-dashed py-6">
          <span className="grid size-10 shrink-0 place-items-center rounded-md bg-zinc-100 text-[#121b2b] [&>svg]:size-5">
            <CarFront />
          </span>
          <h2>
            {driverTab === "Upcoming" ? "No upcoming rides" : "No past rides"}
          </h2>
          <p>
            {driverTab === "Upcoming"
              ? "Offer a ride to get started."
              : "Your past rides will appear here."}
          </p>
          {driverTab === "Upcoming" && (
            <Button onClick={() => go("/offer")}>Offer a ride</Button>
          )}
        </Card>
      )}
      <Notice icon={ShieldCheck}>
        Your phone number stays private until you approve a passenger.
      </Notice>
    </>
  );
}
