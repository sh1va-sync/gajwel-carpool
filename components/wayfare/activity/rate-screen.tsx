import { ReviewForm } from "./reviews";

import { missing } from "../shared/screen-helpers";
import type { WayfareController } from "../use-wayfare-controller";

export function RateScreen({ parts, trips, incoming, refresh, setToast, setTripTab, go }: Pick<WayfareController, "parts" | "trips" | "incoming" | "refresh" | "setToast" | "setTripTab" | "go">) {
  const selected = [...trips, ...incoming].find(
    (t) => t.id === parts[2] && t.ride.id === parts[1],
  );
  if (!selected)
    return missing(go,
      "Trip not found",
      "Reviews are only available to trip participants.",
    );
  return (
    <ReviewForm
      key={selected.id}
      trip={selected}
      other={
        selected.ride.isOwn
          ? selected.passengerName
          : selected.ride.driver
      }
      onComplete={() => {
        void refresh();
        setToast("Review submitted");
        if (!selected.ride.isOwn) setTripTab("Completed");
        go(selected.ride.isOwn ? "/my-rides" : "/trips");
      }}
    />
  );
}
