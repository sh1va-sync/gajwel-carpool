import { controlClass } from "../shared/styles";
import {
  Clock,
  Repeat
} from "lucide-react";
import { occurrenceDates } from "../../../lib/matching";
import {
  today
} from "../../../lib/types";
import { addDays } from "../shared/model";
import { Button, Card, Field, Heading, Notice, Segments } from "../shared/ui";

import type { WayfareController } from "../use-wayfare-controller";

export function ScheduleStep({ draft, updateDraft, setDraft }: Pick<WayfareController, "draft" | "updateDraft" | "setDraft">) {
  const names = [draft.from, ...draft.stops, draft.to];
  return (
    <>
      <Heading
       
        title="Set your schedule"
        description="Pick a departure time and confirm the estimated arrival at each stop."
      />
      <div className="grid min-w-0 grid-cols-2 gap-3">
        <Field label="Date">
          <input
            className={controlClass}
            type="date"
            value={draft.date}
            min={today()}
            onChange={(e) => updateDraft("date", e.target.value)}
          />
        </Field>
        <Field label="Departure">
          <input
            className={controlClass}
            type="time"
            value={draft.departure}
            onChange={(e) =>
              setDraft((old) => ({
                ...old,
                departure: e.target.value,
                times: [e.target.value, ...old.times.slice(1)],
              }))
            }
          />
        </Field>
      </div>
      <Card>
        <h2>Stop times</h2>
        {names.map((n, i) => (
          <div className="flex min-w-0 items-center justify-between gap-2 flex-wrap border-b border-zinc-200 pb-2 [&_span]:flex [&_span]:min-w-0 [&_span]:items-center [&_span]:gap-1.5 [&_span]:break-words [&_input]:w-auto" key={i}>
            <span>
              <Clock size={15} />
              {n}
            </span>
            <input
              className={controlClass}
              aria-label={`${n} time`}
              type="time"
              value={draft.times[i] || draft.departure}
              onChange={(e) =>
                updateDraft(
                  "times",
                  names.map((_, j) =>
                    j === i
                      ? e.target.value
                      : draft.times[j] || draft.departure,
                  ),
                )
              }
            />
          </div>
        ))}
      </Card>
      <Notice>
        All departure and stop times are in Indian Standard Time (IST).
      </Notice>
      <Card>
        <div className="flex min-w-0 items-center justify-between gap-2">
          <h2>Recurring ride</h2>
          <Repeat size={20} />
        </div>
        <Segments
          items={["One time", "Repeats"]}
          value={draft.recurrence ? "Repeats" : "One time"}
          onChange={(value) =>
            updateDraft(
              "recurrence",
              value === "One time"
                ? undefined
                : {
                  days: [1, 2, 3, 4, 5],
                  until: addDays(draft.date || today(), 28),
                },
            )
          }
        />
        {draft.recurrence && (
          <>
            <small>Select the days you drive.</small>
            <div
              className="flex flex-wrap gap-1.5 [&>button]:min-h-11 [&>button]:rounded-md [&>button]:border [&>button]:border-zinc-300 [&>button]:px-2.5 [&>button]:text-sm [&>button]:font-semibold [&>button[aria-pressed=true]]:border-[#121b2b] [&>button[aria-pressed=true]]:bg-[#121b2b] [&>button[aria-pressed=true]]:text-white"
              role="group"
              aria-label="Repeating weekdays"
            >
              {[1, 2, 3, 4, 5, 6, 0].map((day) => (
                <button
                  key={day}
                  type="button"
                  aria-pressed={draft.recurrence!.days.includes(day)}
                  onClick={() => {
                    const recurrence = draft.recurrence!;
                    updateDraft("recurrence", {
                      ...recurrence,
                      days: recurrence.days.includes(day)
                        ? recurrence.days.filter((d) => d !== day)
                        : [...recurrence.days, day],
                    });
                  }}
                >
                  {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"][day]}
                </button>
              ))}
            </div>
            <div className="flex flex-wrap items-center gap-2 [&>input]:min-w-0 [&>input]:flex-1">
              <Button
                variant="outline"
                onClick={() =>
                  updateDraft("recurrence", {
                    ...draft.recurrence!,
                    days: [1, 2, 3, 4, 5],
                  })
                }
              >
                Weekdays
              </Button>
              <Button
                variant="outline"
                onClick={() =>
                  updateDraft("recurrence", {
                    ...draft.recurrence!,
                    days: [0, 1, 2, 3, 4, 5, 6],
                  })
                }
              >
                Every day
              </Button>
            </div>
            <Field label="Repeat until">
              <input
                className={controlClass}
                type="date"
                min={draft.date}
                max={addDays(draft.date, 89)}
                value={draft.recurrence.until}
                onChange={(e) =>
                  updateDraft("recurrence", {
                    ...draft.recurrence!,
                    until: e.target.value,
                  })
                }
              />
            </Field>
            <small>
              {occurrenceDates(draft.date, draft.recurrence).length}{" "}
              separate rides will be created. Each date has its own
              available seats and booking requests.
            </small>
          </>
        )}
      </Card>
    </>
  );
}
