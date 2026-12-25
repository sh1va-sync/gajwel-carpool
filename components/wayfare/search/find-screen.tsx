import {
  ArrowDownUp,
  Circle,
  MapPin,
  Plus,
  Route,
  Search,
  SlidersHorizontal
} from "lucide-react";
import {
  useRef,
  type FormEvent
} from "react";
import { Button, Card, Field, RideCard } from "../shared/ui";

import { controlClass } from "../shared/styles";
import type { WayfareController } from "../use-wayfare-controller";

export function FindScreen({
  refresh,
  applySearch,
  resetSearch,
  hasSearched,
  from,
  to,
  date,
  minimumDate,
  passengers,
  setFrom,
  setTo,
  setDate,
  setPassengers,
  setFilters,
  activeFilterCount,
  searchResults,
  go,
  loading = false
}: Pick<WayfareController,
  "refresh" |
  "applySearch" |
  "resetSearch" |
  "hasSearched" |
  "from" |
  "to" |
  "date" |
  "minimumDate" |
  "passengers" |
  "setFrom" |
  "setTo" |
  "setDate" |
  "setPassengers" |
  "setFilters" |
  "activeFilterCount" |
  "searchResults" |
  "go"
> & { loading?: boolean }) {
  const resultsHeading = useRef<HTMLHeadingElement>(null);

  function focusResults() {
    resultsHeading.current?.focus({ preventScroll: true });
    resultsHeading.current?.scrollIntoView({ block: "nearest" });
  }

  return (
    <div className="grid min-w-0 items-start gap-6 lg:grid-cols-[minmax(20rem,0.9fr)_minmax(0,1.2fr)]">
      <section className="min-w-0 overflow-hidden rounded-xl border border-zinc-300 bg-white">
        <div className="flex items-center justify-between gap-3 bg-[#121b2b] px-4 pt-4 pb-5 text-white sm:px-5 sm:pt-5">
          <div>
            <h1>Find a seat.</h1>
            <p className="mt-1 text-zinc-300">Search rides by route and date.</p>
          </div>
          <Route className="size-9 shrink-0 text-amber-400" strokeWidth={1.5} aria-hidden="true" />
        </div>
        {/* iOS Chrome's autofill adds attributes to forms and controls before hydration. */}
        <form
          className="grid gap-3 p-4 sm:p-5"
          suppressHydrationWarning
          onSubmit={(e: FormEvent) => {
            e.preventDefault();
            void refresh();
            applySearch();
            focusResults();
          }}
        >
          <div id="tour-search-route" className="relative rounded-md border border-zinc-400 bg-white [&>label+label]:border-t [&>label+label]:border-zinc-200">
            <label className="flex min-h-14 cursor-text items-center gap-2.5 px-3 pr-14 focus-within:bg-zinc-50">
              <span className="grid size-6 shrink-0 place-items-center text-[#121b2b]">
                <Circle size={13} />
              </span>
              <div className="min-w-0 flex-1">
                <small className="block text-xs font-semibold text-zinc-700">From</small>
                <input
                  className="block w-full min-w-0 bg-transparent text-base leading-snug placeholder:text-zinc-500"
                  suppressHydrationWarning
                  aria-label="From"
                  list="ride-locations"
                  maxLength={120}
                  value={from}
                  onChange={(e) => setFrom(e.target.value)}
                  placeholder="e.g. Gajwel"
                />
              </div>
            </label>
            <label className="flex min-h-14 cursor-text items-center gap-2.5 px-3 pr-14 focus-within:bg-zinc-50">
              <span className="grid size-6 shrink-0 place-items-center text-[#121b2b]">
                <MapPin size={18} />
              </span>
              <div className="min-w-0 flex-1">
                <small className="block text-xs font-semibold text-zinc-700">To</small>
                <input
                  className="block w-full min-w-0 bg-transparent text-base leading-snug placeholder:text-zinc-500"
                  suppressHydrationWarning
                  aria-label="To"
                  list="ride-locations"
                  maxLength={120}
                  value={to}
                  onChange={(e) => setTo(e.target.value)}
                  placeholder="e.g. Hyderabad"
                />
              </div>
            </label>
            <button
              type="button"
              className="absolute top-1/2 right-2 grid size-11 -translate-y-1/2 place-items-center rounded-md border border-zinc-300 bg-white text-[#121b2b] hover:bg-zinc-100"
              aria-label="Swap departure and destination"
              onClick={() => {
                setFrom(to);
                setTo(from);
              }}
            >
              <ArrowDownUp size={18} />
            </button>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Date">
              <input
                className={controlClass}
                suppressHydrationWarning
                type="date"
                min={minimumDate}
                value={date}
                onChange={(e) => setDate(e.target.value)}
                required
              />
            </Field>
            <Field label="Seats">
              <select
                className={controlClass}
                suppressHydrationWarning
                value={passengers}
                onChange={(e) => setPassengers(+e.target.value)}
              >
                {[1, 2, 3, 4, 5, 6].map((n) => (
                  <option value={n} key={n}>
                    {n} {n === 1 ? "passenger" : "passengers"}
                  </option>
                ))}
              </select>
            </Field>
          </div>
          <div className="flex flex-wrap gap-2 [&>button:first-child]:flex-1">
            <Button type="submit">
              <Search size={18} /> Search rides
            </Button>
            <Button variant="outline" onClick={() => setFilters(true)}>
              <SlidersHorizontal size={18} /> Filters
              {activeFilterCount > 0 ? ` (${activeFilterCount})` : ""}
            </Button>
          </div>
        </form>
      </section>
      <section className="grid min-w-0 content-start gap-3" aria-labelledby="ride-results-heading" aria-busy={loading}>
        <div className="flex min-h-11 items-center justify-between gap-2 border-b border-zinc-300">
          <div>
            <h2
              id="ride-results-heading"
              ref={resultsHeading}
              tabIndex={-1}
              className="scroll-mb-[calc(5rem+env(safe-area-inset-bottom))] text-base leading-snug font-bold lg:scroll-mb-4"
            >
              {hasSearched ? "Matching rides" : "Available rides"}
            </h2>
            <small role="status">
              {loading ? "Finding rides?" : `${searchResults.length} ${searchResults.length === 1 ? "ride" : "rides"}`}
            </small>
          </div>
          {(hasSearched || activeFilterCount > 0) && (
            <button
              type="button"
              className="min-h-11 rounded-md px-2 text-sm font-semibold text-zinc-800 underline underline-offset-4 hover:bg-zinc-200"
              onClick={() => {
                resetSearch();
                focusResults();
              }}
            >
              Show all rides
            </button>
          )}
        </div>
        {loading ? (
          <div className="grid gap-3 motion-safe:animate-pulse" aria-hidden="true">
            {[0, 1].map((n) => (
              <Card key={n}>
                <div className="flex items-center justify-between gap-2">
                  <span className="block h-3 w-28 max-w-[65%] rounded-sm bg-zinc-200" />
                  <span className="block h-3 w-14 max-w-[65%] rounded-sm bg-zinc-200" />
                </div>
                <span className="block h-3 w-24 max-w-[65%] rounded-sm bg-zinc-200" />
                <span className="block h-3 w-40 max-w-[65%] rounded-sm bg-zinc-200" />
                <div className="flex items-center justify-between gap-2 border-t border-zinc-200 pt-3">
                  <span className="block h-3 w-40 max-w-[65%] rounded-sm bg-zinc-200" />
                  <span className="block h-3 w-14 max-w-[65%] rounded-sm bg-zinc-200" />
                </div>
              </Card>
            ))}
          </div>
        ) : searchResults.length ? (
          searchResults.map((match) => (
            <RideCard key={match.ride.id} match={match} />
          ))
        ) : (
          <Card className="justify-items-start border-dashed py-6">
            <span className="grid size-10 place-items-center rounded-md bg-zinc-100 text-[#121b2b]">
              <Route size={28} />
            </span>
            <h2>{hasSearched ? "No matching rides" : "No available rides"}</h2>
            <p>
              {hasSearched || activeFilterCount > 0
                ? "Try a different date, route, or filter."
                : "New rides will appear here when drivers publish them."}
            </p>
            <div className="flex flex-wrap gap-2">
              <Button variant="soft" onClick={() => go("/offer")}>
                <Plus size={17} /> Offer a ride
              </Button>
            </div>
          </Card>
        )}
      </section>
    </div>
  );
}
