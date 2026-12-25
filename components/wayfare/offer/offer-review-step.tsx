import Link from "next/link";
import { occurrenceDates } from "../../../lib/matching";
import { currency, formatDate } from "../shared/model";
import { Card, Heading, StopList } from "../shared/ui";

import type { WayfareController } from "../use-wayfare-controller";

export function ReviewStep({ draft }: Pick<WayfareController, "draft">) {
  const names = [draft.from, ...draft.stops, draft.to];
  return (
    <>
      <Heading
        eyebrow="FINAL REVIEW"
        title="Review your ride"
        description="Make sure everything looks right before you publish."
      />
      <Card>
        <div className="flex min-w-0 items-center justify-between gap-2">
          <h2>Your route</h2>
          <Link href="/offer">Edit</Link>
        </div>
        <StopList
          stops={names.map((name, i) => ({
            name,
            city: "",
            time: draft.times[i] || draft.departure,
          }))}
        />
        <small>
          {formatDate(draft.date)}
          {draft.recurrence
            ? ` · Repeats until ${formatDate(draft.recurrence.until)} · ${occurrenceDates(draft.date, draft.recurrence).length} rides`
            : " · One-time ride"}
        </small>
        {draft.recurrence && (
          <Link href="/offer/schedule" className="w-fit py-2 text-sm font-semibold text-zinc-800 underline underline-offset-4">
            Edit repeating schedule
          </Link>
        )}
      </Card>
      <Card>
        <div className="flex min-w-0 items-center justify-between gap-2">
          <h2>Your vehicle</h2>
          <Link href="/offer/vehicle">Edit</Link>
        </div>
        <strong>
          {draft.color} {draft.model}
        </strong>
        <p>
          {draft.vehicle} · {draft.plate}
        </p>
      </Card>
      <Card>
        <div className="flex min-w-0 items-center justify-between gap-2">
          <h2>Seats and price</h2>
          <Link href="/offer/details">Edit</Link>
        </div>
        <p>
          {draft.seats} available · {currency(Number(draft.price))} per
          seat
        </p>
        <small>{draft.note}</small>
      </Card>
    </>
  );
}
