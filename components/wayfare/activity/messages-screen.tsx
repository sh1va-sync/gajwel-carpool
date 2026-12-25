import {
  ChevronRight,
  MessageCircle
} from "lucide-react";
import Link from "next/link";
import { Chat } from "./chat";
import { chatUrl, formatDate } from "../shared/model";
import { Badge, Button, Card, Heading } from "../shared/ui";

import type { WayfareController } from "../use-wayfare-controller";

export function MessagesScreen({ parts, trips, incoming, go }: Pick<WayfareController, "parts" | "trips" | "incoming" | "go">) {
  if (parts[1] && parts[2])
    return (
      <Chat
        key={`${parts[1]}/${parts[2]}`}
        rideId={parts[1]}
        bookingId={parts[2]}
      />
    );
  return (
    <>
      <Heading
        title="Messages"
        description="Coordinate with drivers and passengers."
      />
      {trips.length + incoming.length ? (
        [
          ...trips.map((trip) => ({ trip, name: trip.ride.driver })),
          ...incoming.map((trip) => ({ trip, name: trip.passengerName })),
        ].map(({ trip, name }) => (
          <Link
            className="min-w-0 content-start gap-3 rounded-lg border border-zinc-300 bg-white p-4 sm:p-5 flex items-center justify-between hover:border-zinc-600"
            href={chatUrl(trip)}
            key={trip.id}
          >
            <div className="flex min-w-0 items-center justify-between gap-2">
              <span className="grid size-10 shrink-0 place-items-center rounded-md bg-zinc-100 text-[#121b2b] [&>svg]:size-5">
                <MessageCircle />
              </span>
              <div className="grid min-w-0 break-words">
                <strong>{name}</strong>
                <small>
                  {trip.ride.from} → {trip.ride.to} ·{" "}
                  {formatDate(trip.ride.date)}
                </small>
              </div>
              <ChevronRight size={18} />
            </div>
            <Badge>{trip.status}</Badge>
          </Link>
        ))
      ) : (
        <Card className="justify-items-start gap-3 border-dashed py-6">
          <span className="grid size-10 shrink-0 place-items-center rounded-md bg-zinc-100 text-[#121b2b] [&>svg]:size-5">
            <MessageCircle />
          </span>
          <h2>No messages yet</h2>
          <p>Request or offer a ride to start a conversation.</p>
          <Button onClick={() => go("/")}>Find rides</Button>
        </Card>
      )}
    </>
  );
}
