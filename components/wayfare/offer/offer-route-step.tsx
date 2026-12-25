import { controlClass } from "../shared/styles";
import {
  ArrowDown,
  ArrowUp,
  GripVertical,
  MapPin,
  Plus,
  X
} from "lucide-react";
import { Badge, Button, Card, Field, Heading } from "../shared/ui";

import type { WayfareController } from "../use-wayfare-controller";

export function RouteStep({ draft, updateDraft, stopListRef, moveStop, setDraft, showStop, newStop, setNewStop, addStop, setShowStop }: Pick<WayfareController, "draft" | "updateDraft" | "stopListRef" | "moveStop" | "setDraft" | "showStop" | "newStop" | "setNewStop" | "addStop" | "setShowStop">) {
  return (
    <>
      <Heading
        title="Plan your route"
        description="Add your start, destination, and any pickup stops along the way."
      />
      <div id="tour-offer-route" className="grid gap-4 sm:gap-6">
        <Field label="Start">
          <div className="relative min-w-0 [&>svg]:pointer-events-none [&>svg]:absolute [&>svg]:top-3.5 [&>svg]:left-3 [&>svg]:size-5 [&>svg]:text-zinc-500 [&>input]:pl-10">
            <MapPin />
            <input
              className={controlClass}
              list="ride-locations"
              maxLength={160}
              value={draft.from}
              placeholder="Start location"
              onChange={(e) => updateDraft("from", e.target.value)}
              required
            />
          </div>
        </Field>
        <Field label="Destination">
          <div className="relative min-w-0 [&>svg]:pointer-events-none [&>svg]:absolute [&>svg]:top-3.5 [&>svg]:left-3 [&>svg]:size-5 [&>svg]:text-zinc-500 [&>input]:pl-10">
            <MapPin />
            <input
              className={controlClass}
              list="ride-locations"
              maxLength={160}
              value={draft.to}
              placeholder="Destination"
              onChange={(e) => updateDraft("to", e.target.value)}
              required
            />
          </div>
        </Field>
      </div>
      <Card>
        <div className="flex min-w-0 items-center justify-between gap-2">
          <h2>Stops along the way</h2>
          <Badge>{draft.stops.length} stops</Badge>
        </div>
        <div className="grid gap-2 empty:hidden" ref={stopListRef}>
          {draft.stops.map((name, i) => {
            const stopKey = `${name}:${draft.stops.slice(0, i).filter((stop) => stop === name).length}`;
            return (
              <div
                className="flex min-w-0 items-center justify-between gap-2 rounded-md border border-zinc-300 px-2 py-1 [&>span]:min-w-0 [&>span]:flex-1 [&>span]:break-words [&>svg]:shrink-0 [&>button]:grid [&>button]:size-10 [&>button]:shrink-0 [&>button]:place-items-center [&>button:hover]:bg-zinc-100"
                key={stopKey}
                data-stop-key={stopKey}
              >
                <GripVertical size={15} />
                <span>{name}</span>
                <button
                  aria-label={`Move ${name} up`}
                  disabled={i === 0}
                  onClick={() => moveStop(i, -1)}
                >
                  <ArrowUp size={17} />
                </button>
                <button
                  aria-label={`Move ${name} down`}
                  disabled={i === draft.stops.length - 1}
                  onClick={() => moveStop(i, 1)}
                >
                  <ArrowDown size={17} />
                </button>
                <button
                  aria-label={`Remove ${name}`}
                  onClick={() =>
                    setDraft((old) => ({
                      ...old,
                      stops: old.stops.filter((_, j) => j !== i),
                      times: old.times.filter((_, j) => j !== i + 1),
                    }))
                  }
                >
                  <X size={15} />
                </button>
              </div>
            );
          })}
        </div>
        {showStop ? (
          <div className="flex flex-wrap items-center gap-2 [&>input]:min-w-0 [&>input]:flex-1">
            <input
              className={controlClass}
              aria-label="New stop"
              placeholder="Enter stop"
              value={newStop}
              onChange={(e) => setNewStop(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && addStop()}
            />
            <Button onClick={addStop}>Add</Button>
          </div>
        ) : (
          <Button variant="outline" onClick={() => setShowStop(true)}>
            Add stop <Plus size={17} />
          </Button>
        )}
        <small>Use the arrow buttons to reorder stops.</small>
      </Card>
    </>
  );
}
