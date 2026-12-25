import { controlClass } from "../shared/styles";
import { Card, Counter, Field, Heading } from "../shared/ui";

import type { WayfareController } from "../use-wayfare-controller";

export function DetailsStep({ draft, updateDraft }: Pick<WayfareController, "draft" | "updateDraft">) {
  return (
    <>
      <Heading
       
        title="Set the details"
        description="Choose how many seats to share and what each seat costs."
      />
      <Card horizontal className="justify-between">
        <strong>Available seats</strong>
        <Counter
          value={draft.seats}
          onChange={(v) => updateDraft("seats", v)}
        />
      </Card>
      <Field label="Price per seat (₹)">
        <input
          className={controlClass}
          type="number"
          min="0"
          step="0.01"
          value={draft.price}
          onChange={(e) => updateDraft("price", e.target.value)}
        />
      </Field>
      <Field label="Contact number">
        <input
          className={controlClass}
          type="tel"
          placeholder="+91 98765 43210"
          value={draft.phone}
          onChange={(e) => updateDraft("phone", e.target.value)}
        />
        <small>Shared only after you approve a request.</small>
      </Field>
      <Field label="Ride notes · optional">
        <textarea
          className={controlClass}
          value={draft.note}
          onChange={(e) => updateDraft("note", e.target.value)}
        />
      </Field>
    </>
  );
}
