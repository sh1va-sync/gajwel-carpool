import {
  CheckCircle2,
  Circle,
  X
} from "lucide-react";
import { FilterDialog } from "./filter-dialog";
import { Button, Card } from "../shared/ui";

import type { WayfareController } from "../use-wayfare-controller";

const filterOptionClass =
  "flex min-h-11 items-center gap-2 rounded-md border border-zinc-300 px-3 py-2 text-left text-sm font-semibold hover:border-zinc-600 aria-pressed:border-[#121b2b] aria-pressed:bg-[#121b2b] aria-pressed:text-white";

export function SearchFilters({ filters, setFilters, filterTime, setFilterTime, filterPrice, setFilterPrice, searchResults }: Pick<WayfareController, "filters" | "setFilters" | "filterTime" | "setFilterTime" | "filterPrice" | "setFilterPrice" | "searchResults">) {
  return (
    <FilterDialog open={filters} onClose={() => setFilters(false)}>
      <div className="flex items-center flex-row-reverse justify-between gap-3 border-b border-zinc-300 px-4 py-3 text-lg">
        <button
          className="grid size-11 place-items-center rounded-md hover:bg-zinc-200"
          aria-label="Close filters"
          onClick={() => setFilters(false)}
        >
          <X size={20} />
        </button>
        <strong id="filter-title">Filters</strong>
      </div>
      <div className="grid min-h-0 content-start gap-3 overflow-y-auto px-4 py-4">
        <Card>
          <h2>Departure time</h2>
          <small>Local time at pickup</small>
          {["Any time", "Morning", "Afternoon", "Evening"].map((v) => (
            <button
              key={v}
              className={filterOptionClass}
              aria-pressed={filterTime === v}
              onClick={() => setFilterTime(v)}
            >
              {filterTime === v ? (
                <CheckCircle2 size={16} />
              ) : (
                <Circle size={16} />
              )}{" "}
              {v}
            </button>
          ))}
        </Card>
        <Card>
          <h2>Maximum price</h2>
          <small>Per passenger</small>
          {["Any price", "₹100 or less", "₹250 or less", "₹500 or less"].map(
            (v) => (
              <button
                key={v}
                className={filterOptionClass}
                aria-pressed={filterPrice === v}
                onClick={() => setFilterPrice(v)}
              >
                {filterPrice === v ? (
                  <CheckCircle2 size={16} />
                ) : (
                  <Circle size={16} />
                )}{" "}
                {v}
              </button>
            ),
          )}
        </Card>
      </div>
      <div className="flex flex-wrap gap-2 border-t border-zinc-300 px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] [&>button]:flex-1">
        <Button
          variant="outline"
          onClick={() => {
            setFilterTime("Any time");
            setFilterPrice("Any price");
          }}
        >
          Reset
        </Button>
        <Button onClick={() => setFilters(false)}>
          Show {searchResults.length}{" "}
          {searchResults.length === 1 ? "ride" : "rides"}
        </Button>
      </div>
    </FilterDialog>
  );
}
