import { controlClass } from "../shared/styles";
import {
  CarFront
} from "lucide-react";
import { Field, Heading, Notice } from "../shared/ui";

import type { WayfareController } from "../use-wayfare-controller";

export function VehicleStep({ draft, updateDraft }: Pick<WayfareController, "draft" | "updateDraft">) {
  return (
    <>
      <Heading
       
        title="Add your vehicle"
        description="Help passengers recognize your car at the pickup point."
      />
      <Notice icon={CarFront}>
        <strong>
          {draft.color} {draft.model}
        </strong>
        <small>
          {draft.vehicle} · {draft.plate}
        </small>
      </Notice>
      <Field label="Vehicle type">
        <select
          className={controlClass}
          value={draft.vehicle}
          onChange={(e) => updateDraft("vehicle", e.target.value)}
        >
          {["Hatchback", "Sedan", "SUV", "Van", "Other"].map((v) => (
            <option key={v}>{v}</option>
          ))}
        </select>
      </Field>
      <div className="grid min-w-0 grid-cols-2 gap-3">
        <Field label="Make and model">
          <input
            className={controlClass}
            value={draft.model}
            onChange={(e) => updateDraft("model", e.target.value)}
          />
        </Field>
        <Field label="Color">
          <input
            className={controlClass}
            value={draft.color}
            onChange={(e) => updateDraft("color", e.target.value)}
          />
        </Field>
      </div>
      <Field label="License plate">
        <input
          className={controlClass}
          value={draft.plate}
          onChange={(e) => updateDraft("plate", e.target.value)}
        />
        <small>Only approved passengers can see your full plate.</small>
      </Field>
    </>
  );
}
