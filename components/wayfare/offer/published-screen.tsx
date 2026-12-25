import {
  Check
} from "lucide-react";
import { Button } from "../shared/ui";

import type { WayfareController } from "../use-wayfare-controller";

export function PublishedScreen({ publishedCount, go }: Pick<WayfareController, "publishedCount" | "go">) {
  return (
    <>
      <div className="grid justify-items-start gap-3 rounded-lg bg-[#121b2b] p-5 text-white sm:p-8 [&_p]:text-zinc-300">
        <span className="grid size-12 place-items-center rounded-md bg-amber-400 text-[#121b2b]">
          <Check />
        </span>
        <div className="text-xs font-semibold text-zinc-600">RIDE PUBLISHED</div>
        <h1>You're on the road.</h1>
        <p>
          {publishedCount > 1
            ? `${publishedCount} recurring rides are live and ready for seat requests.`
            : "Your ride is live and ready for seat requests."}
        </p>
      </div>
      <Button onClick={() => go("/my-rides")}>View my rides</Button>
      <Button variant="outline" onClick={() => go("/")}>
        Back to search
      </Button>
    </>
  );
}
