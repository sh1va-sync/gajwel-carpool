import {
  useEffect,
  useMemo,
  useState,
  useSyncExternalStore,
} from "react";
import { matchRide, type RideMatch } from "../../../lib/matching";
import {
  today,
  type Ride
} from "../../../lib/types";
import { city } from "../shared/model";

type SearchQuery = { from: string; to: string; date: string; seats: number };

function subscribeToDateChange(onChange: () => void) {
  // A long-lived session can cross midnight in India without navigating.
  const timer = window.setInterval(onChange, 60_000);
  window.addEventListener("focus", onChange);
  return () => {
    window.clearInterval(timer);
    window.removeEventListener("focus", onChange);
  };
}

export function useRideSearch(availableRides: Ride[], pathname: string, initialDate: string) {
  const minimumDate = useSyncExternalStore(subscribeToDateChange, today, () => initialDate);
  const locations = useMemo(
    () =>
      [
        ...new Set([
          "Gajwel",
          "Hyderabad",
          "Medchal",
          "Siddipet",
          "Secunderabad",
          ...availableRides.flatMap((ride) => [
            ride.from,
            ride.to,
            ...ride.stops.map((stop) => stop.name),
          ]),
        ]),
      ].slice(0, 200),
    [availableRides],
  );

  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [date, setDate] = useState(initialDate);
  const [passengers, setPassengers] = useState(1);
  const [query, setQuery] = useState<SearchQuery | null>(null);
  const [filterTime, setFilterTime] = useState("Any time");
  const [filterPrice, setFilterPrice] = useState("Any price");
  const [filters, setFilters] = useState(false);

  useEffect(() => {
    setFilters(false);
  }, [pathname]);

  function applySearch() {
    setQuery({ from: city(from), to: city(to), date, seats: passengers });
  }

  function resetSearch() {
    setFrom("");
    setTo("");
    setDate(minimumDate);
    setPassengers(1);
    setFilterTime("Any time");
    setFilterPrice("Any price");
    setQuery(null);
  }

  const requestedSeats = query?.seats ?? 1;
  const searchResults = useMemo(
    () =>
      availableRides
        .filter(
          (r) =>
            r.date >= minimumDate &&
            (!query || r.date === query.date) &&
            !r.isOwn &&
            !r.cancelled &&
            r.seats >= requestedSeats &&
            (filterPrice === "Any price" ||
              (r.currency !== "USD" &&
                r.price <= Number(filterPrice.match(/\d+/)?.[0]))),
        )
        .map((r) => matchRide(r, query?.from ?? "", query?.to ?? ""))
        .filter((match): match is RideMatch => !!match)
        .filter((match) => {
          const hour = Number(match.ride.stops[match.pickup].time.slice(0, 2));
          return (
            filterTime === "Any time" ||
            (filterTime === "Morning" && hour < 12) ||
            (filterTime === "Afternoon" && hour >= 12 && hour < 17) ||
            (filterTime === "Evening" && hour >= 17)
          );
        })
        .sort(
          (a, b) =>
            b.score - a.score ||
            a.ride.date.localeCompare(b.ride.date) ||
            a.ride.stops[a.pickup].time.localeCompare(
              b.ride.stops[b.pickup].time,
            ) ||
            a.ride.price - b.ride.price,
        ),
    [availableRides, query, minimumDate, requestedSeats, filterTime, filterPrice],
  );

  const activeFilterCount =
    Number(filterTime !== "Any time") + Number(filterPrice !== "Any price");

  return {
    locations,
    from,
    setFrom,
    to,
    setTo,
    date,
    setDate,
    minimumDate,
    passengers,
    setPassengers,
    applySearch,
    resetSearch,
    hasSearched: query !== null,
    requestedSeats,
    filterTime,
    setFilterTime,
    filterPrice,
    setFilterPrice,
    filters,
    setFilters,
    searchResults,
    activeFilterCount,
  };
}
