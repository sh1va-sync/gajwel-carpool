import {
  Bell,
  ChevronRight,
  MessageCircle,
  Star
} from "lucide-react";
import { api } from "../../../lib/client-api";
import { formatTimestamp } from "../shared/format-timestamp";
import { Button, Card, Heading } from "../shared/ui";

import type { WayfareController } from "../use-wayfare-controller";

export function AlertsScreen({ activity, unread, busy, mutate, refresh, go }: Pick<WayfareController, "activity" | "unread" | "busy" | "mutate" | "refresh" | "go">) {
  return (
    <>
      <div id="tour-alerts">
        <Heading
          eyebrow="YOUR ACTIVITY"
          title="Alerts"
          description="Stay up to date with bookings, messages and reviews."
        />
      </div>
      <div className="flex flex-wrap items-center gap-2 [&>input]:min-w-0 [&>input]:flex-1">
        <Button variant="outline" onClick={() => go("/messages")}>
          <MessageCircle size={17} /> Messages
        </Button>
        <Button
          variant="outline"
          disabled={!unread || busy}
          onClick={() =>
            void mutate(
              () => api("notifications", "PATCH", { id: "all" }),
              () => undefined,
            )
          }
        >
          Mark all read
        </Button>
      </div>
      {activity.length ? (
        activity.map((item) => (
          <Card key={item.id} className={item.read ? "" : "border-l-4 border-l-amber-500"}>
            <div className="flex items-start gap-3 [&>div]:min-w-0 [&>div]:flex-1 [&_a]:font-semibold [&_a]:underline">
              <span className="grid size-10 shrink-0 place-items-center rounded-md bg-zinc-100 text-[#121b2b] [&>svg]:size-5">
                {item.kind === "message" ? (
                  <MessageCircle size={18} />
                ) : item.kind === "review" ? (
                  <Star size={18} />
                ) : (
                  <Bell size={18} />
                )}
              </span>
              <div>
                <strong>{item.title}</strong>
                <p>{item.body}</p>
                <small>{formatTimestamp(item.createdAt)}</small>
                <button
                  className="min-h-11 text-sm font-semibold text-zinc-800 underline decoration-zinc-400 underline-offset-4 hover:decoration-current"
                  onClick={() => {
                    if (!item.read)
                      void api("notifications", "PATCH", { id: item.id })
                        .then(refresh)
                        .catch(() => undefined);
                    go(item.url);
                  }}
                >
                  View update <ChevronRight size={14} />
                </button>
              </div>
              {!item.read && (
                <span className="mt-1 size-2.5 shrink-0 rounded-full bg-amber-600" aria-label="Unread" />
              )}
            </div>
          </Card>
        ))
      ) : (
        <Card className="justify-items-start gap-3 border-dashed py-6">
          <span className="grid size-10 shrink-0 place-items-center rounded-md bg-zinc-100 text-[#121b2b] [&>svg]:size-5">
            <Bell />
          </span>
          <h2>You're all caught up</h2>
          <p>Ride requests, messages and reviews will appear here.</p>
        </Card>
      )}
      <Button variant="outline" onClick={() => go("/settings")}>
        Notification settings
      </Button>
    </>
  );
}
