import {
  Lock,
  MessageCircle,
  Star
} from "lucide-react";
import {
  type ReactNode
} from "react";
import {
  type Trip
} from "../../../lib/types";
import { chatUrl, currency, formatDate, reviewUrl } from "./model";
import { Badge, Button, Card, StopList } from "./ui";

type Navigate = (href: string) => void;
export const footer = (children: ReactNode) => (
  <div data-sticky-action className="sticky bottom-0 z-10 -mx-4 flex items-center gap-3 border-t border-zinc-300 bg-white px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] sm:static sm:mx-0 sm:rounded-md sm:border [&>button]:flex-1">{children}</div>
);

export const tripActions = (go: Navigate, trip: Trip) => (
  <div className="flex flex-wrap items-center gap-2 [&>input]:min-w-0 [&>input]:flex-1 pt-1">
    <Button variant="outline" onClick={() => go(chatUrl(trip))}>
      <MessageCircle size={17} /> Message
    </Button>
    {trip.status === "Completed" && (
      <Button variant="outline" onClick={() => go(reviewUrl(trip))}>
        <Star size={17} /> {trip.reviewed ? "Reviewed" : "Rate trip"}
      </Button>
    )}
  </div>
);

export const tripCard = (go: Navigate, trip: Trip) => (
  <Card key={trip.id}>
    <div className="flex min-w-0 items-center justify-between gap-2">
      <div className="text-xs font-semibold text-zinc-600">{formatDate(trip.ride.date)}</div>
      <Badge
        tone={
          trip.status === "Pending"
            ? "amber"
            : trip.status === "Cancelled" || trip.status === "Rejected"
              ? "red"
              : "mint"
        }
      >
        {trip.status}
      </Badge>
    </div>
    <h2>
      {trip.ride.from} → {trip.ride.to}
    </h2>
    <StopList
      stops={[trip.ride.stops[trip.pickup], trip.ride.stops[trip.dropoff]]}
      pickup={0}
      dropoff={1}
    />
    <div className="flex min-w-0 items-center justify-between gap-2 border-t border-zinc-200 pt-3">
      <div>
        <strong>{trip.ride.driver}</strong>
        <small>{trip.ride.car}</small>
      </div>
      <div className="shrink-0 text-right">
        <strong>
          {currency(trip.ride.price * trip.seats, trip.ride.currency)}
        </strong>
        <small>
          {trip.seats} {trip.seats === 1 ? "seat" : "seats"}
        </small>
      </div>
    </div>
    {tripActions(go, trip)}
  </Card>
);

export function missing(go: Navigate, title: string, description: string) {
  return (
    <Card className="justify-items-start gap-3 border-dashed py-6">
      <h2>{title}</h2>
      <p>{description}</p>
      <Button variant="outline" onClick={() => go("/")}>
        Back to search
      </Button>
    </Card>
  );
}

export function requireAccount(authenticate: (destination: string, signup?: boolean) => void, pathname: string) {
  return (
    <Card className="justify-items-start gap-3 border-dashed py-6">
      <span className="grid size-10 shrink-0 place-items-center rounded-md bg-zinc-100 text-[#121b2b] [&>svg]:size-5">
        <Lock />
      </span>
      <h2>Log in to continue</h2>
      <p>Use your Gajwel-MindSpace carpool account to manage rides and bookings.</p>
      <Button onClick={() => authenticate(pathname)}>Log in</Button>
      <Button variant="outline" onClick={() => authenticate(pathname, true)}>
        Create account
      </Button>
    </Card>
  );
}
