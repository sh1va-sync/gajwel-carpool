import {
  ArrowRight
} from "lucide-react";
import { occurrenceDates } from "../../../lib/matching";
import {
  today
} from "../../../lib/types";
import { addDays } from "../shared/model";
import { DetailsStep } from "./offer-details-step";
import { ReviewStep } from "./offer-review-step";
import { RouteStep } from "./offer-route-step";
import { ScheduleStep } from "./offer-schedule-step";
import { VehicleStep } from "./offer-vehicle-step";
import { Button } from "../shared/ui";

import { footer } from "../shared/screen-helpers";
import type { WayfareController } from "../use-wayfare-controller";

export function OfferScreen({
  parts,
  draft,
  go,
  updateDraft,
  stopListRef,
  moveStop,
  setDraft,
  showStop,
  newStop,
  setNewStop,
  addStop,
  setShowStop,
  publish,
  busy
}: Pick<WayfareController,
  "parts" |
  "draft" |
  "go" |
  "updateDraft" |
  "stopListRef" |
  "moveStop" |
  "setDraft" |
  "showStop" |
  "newStop" |
  "setNewStop" |
  "addStop" |
  "setShowStop" |
  "publish" |
  "busy"
>) {
  const step =
    parts[1] === "schedule"
      ? 2
      : parts[1] === "vehicle"
        ? 3
        : parts[1] === "details"
          ? 4
          : parts[1] === "review"
            ? 5
            : 1;
  const next = () =>
    go(
      step === 1
        ? "/offer/schedule"
        : step === 2
          ? "/offer/vehicle"
          : step === 3
            ? "/offer/details"
            : "/offer/review",
    );
  return (
    <>
      <div className="grid gap-2 text-xs font-semibold text-zinc-600">
        <div className="flex min-w-0 items-center justify-between gap-2">
          <span>Step {step} of 5</span>
          <span>
            {
              ["Route", "Schedule", "Vehicle", "Seats and price", "Review"][
              step - 1
              ]
            }
          </span>
        </div>
        <div className="h-1.5 overflow-hidden rounded-full bg-zinc-300" role="progressbar" aria-label="Offer progress" aria-valuemin={0} aria-valuemax={5} aria-valuenow={step}>
          <div
            className="h-full origin-left bg-amber-500 motion-safe:transition-transform"
            style={{ transform: `scaleX(${step / 5})` }}
          />
        </div>
      </div>
      {step === 1 && (
        <RouteStep
          draft={draft}
          updateDraft={updateDraft}
          stopListRef={stopListRef}
          moveStop={moveStop}
          setDraft={setDraft}
          showStop={showStop}
          newStop={newStop}
          setNewStop={setNewStop}
          addStop={addStop}
          setShowStop={setShowStop}
        />
      )}
      {step === 2 && <ScheduleStep draft={draft} updateDraft={updateDraft} setDraft={setDraft} />}
      {step === 3 && <VehicleStep draft={draft} updateDraft={updateDraft} />}
      {step === 4 && <DetailsStep draft={draft} updateDraft={updateDraft} />}
      {step === 5 && <ReviewStep draft={draft} />}
      {footer(
        <Button
          onClick={step === 5 ? publish : next}
          disabled={
            busy ||
            (step === 1 && (!draft.from.trim() || !draft.to.trim())) ||
            (step === 2 &&
              (!draft.date ||
                draft.date < today() ||
                (draft.recurrence &&
                  (!draft.recurrence.days.length ||
                    !draft.recurrence.until ||
                    draft.recurrence.until < draft.date ||
                    draft.recurrence.until > addDays(draft.date, 89) ||
                    !occurrenceDates(draft.date, draft.recurrence).length)) ||
                draft.times.some(
                  (time, i) => i > 0 && time < draft.times[i - 1],
                ))) ||
            (step === 3 &&
              (!draft.model.trim() ||
                !draft.color.trim() ||
                !draft.plate.trim())) ||
            (step === 4 &&
              (!draft.phone.trim() ||
                draft.price === "" ||
                Number(draft.price) < 0))
          }
        >
          {step === 5
            ? draft.recurrence
              ? `Publish ${occurrenceDates(draft.date, draft.recurrence).length} rides`
              : "Publish ride"
            : step === 4
              ? "Review ride"
              : "Continue"}{" "}
          <ArrowRight size={17} />
        </Button>,
      )}
    </>
  );
}
