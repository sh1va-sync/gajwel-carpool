import type { Recurrence, Ride, Stop } from "./types";

export type RideMatch = {
  ride: Ride;
  pickup: number;
  dropoff: number;
  score: number;
};

const aliases: Record<string, string> = {
  hyd: "hyderabad",
  secbad: "secunderabad",
  secunderabad: "secunderabad",
  gachibowli: "gachibowli",
  హైదరాబాద్: "hyderabad",
  గజ్వేల్: "gajwel",
  సికింద్రాబాద్: "secunderabad",
  సిద్దిపేట: "siddipet",
  మేడ్చల్: "medchal",
};

function normalize(value: string) {
  return value
    .toLowerCase()
    .normalize("NFKC")
    .replace(/[^\p{L}\p{N}\p{M}]+/gu, " ")
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .map((word) => aliases[word] || word);
}

function editDistance(a: string, b: string) {
  let previous = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const current = [i];
    for (let j = 1; j <= b.length; j++)
      current[j] = Math.min(
        current[j - 1] + 1,
        previous[j] + 1,
        previous[j - 1] + Number(a[i - 1] !== b[j - 1]),
      );
    previous = current;
  }
  return previous[b.length];
}

function scoreLocation(stop: Stop, endpoint: string, query: string) {
  const terms = normalize(query.slice(0, 160)).filter(
    (word) => !["india", "telangana", "ts"].includes(word),
  );
  if (!terms.length) return 1;
  const words = normalize(`${stop.name} ${stop.city} ${endpoint}`);
  const exact = terms.join(" ");
  if (normalize(stop.name).join(" ") === exact) return 24;
  if (
    normalize(stop.city).join(" ") === exact ||
    normalize(endpoint).join(" ") === exact
  )
    return 20;
  let score = 0;
  for (const term of terms) {
    if (words.includes(term)) score += 5;
    else if (term.length >= 3 && words.some((word) => word.startsWith(term)))
      score += 3;
    else if (
      term.length >= 4 &&
      words.some(
        (word) => editDistance(term, word) <= (term.length >= 7 ? 2 : 1),
      )
    )
      score += 2;
    else return 0;
  }
  return score;
}

export function matchRide(
  ride: Ride,
  from: string,
  to: string,
): RideMatch | null {
  const stops = ride.stops;
  if (!from.trim() && !to.trim() && stops.length >= 2)
    return { ride, pickup: 0, dropoff: stops.length - 1, score: 0 };
  let best: RideMatch | null = null;
  for (let pickup = 0; pickup < stops.length - 1; pickup++) {
    const startScore = scoreLocation(
      stops[pickup],
      pickup === 0 ? ride.from : "",
      from,
    );
    if (!startScore) continue;
    for (let dropoff = pickup + 1; dropoff < stops.length; dropoff++) {
      const endScore = scoreLocation(
        stops[dropoff],
        dropoff === stops.length - 1 ? ride.to : "",
        to,
      );
      if (!endScore) continue;
      const score =
        startScore +
        endScore +
        (pickup === 0 && !from.trim() ? 1 : 0) +
        (dropoff === stops.length - 1 && !to.trim() ? 1 : 0);
      if (!best || score > best.score) best = { ride, pickup, dropoff, score };
    }
  }
  return best;
}

export function occurrenceDates(start: string, recurrence?: Recurrence) {
  if (!recurrence) return [start];
  const dates: string[] = [];
  const limit = new Date(`${recurrence.until}T00:00:00Z`).getTime();
  const cursor = new Date(`${start}T00:00:00Z`);
  while (cursor.getTime() <= limit && dates.length < 90) {
    if (recurrence.days.includes(cursor.getUTCDay()))
      dates.push(cursor.toISOString().slice(0, 10));
    cursor.setUTCDate(cursor.getUTCDate() + 1);
  }
  return dates;
}
