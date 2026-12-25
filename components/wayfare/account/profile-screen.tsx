import {
  BriefcaseBusiness,
  CarFront,
  ChevronRight,
  CircleHelp,
  MessageCircle,
  Settings,
  Star,
  UserRound
} from "lucide-react";
import Link from "next/link";
import { Button, Card, Heading } from "../shared/ui";

import type { WayfareController } from "../use-wayfare-controller";

export function ProfileScreen({
  data,
  loggedIn,
  busy,
  logout,
  authenticate,
  startTour,
}: Pick<WayfareController,
  "data" |
  "loggedIn" |
  "busy" |
  "logout" |
  "authenticate"
> & { startTour: () => void }) {
  return (
    <>
      <Heading
        eyebrow="YOUR ACCOUNT"
        title="Profile"
        description="Manage your account and ride preferences."
      />
      <Card horizontal>
        <span className="grid size-14 shrink-0 place-items-center rounded-md bg-[#121b2b] text-lg font-bold text-white">
          <UserRound size={28} />
        </span>
        <div>
          <h2>{data.profile?.name || "Guest"}</h2>
          <p>{data.profile?.email || "Log in to manage your journeys"}</p>
          {data.profile?.rating && (
            <small className="inline-flex items-center gap-1 text-xs font-semibold text-zinc-700 [&>svg]:text-amber-700">
              <Star size={14} fill="currentColor" />{" "}
              {data.profile.rating.average.toFixed(1)} ·{" "}
              {data.profile.rating.count} reviews
            </small>
          )}
        </div>
      </Card>
      <Card className="gap-0! p-0! [&>a]:flex [&>a]:min-h-14 [&>a]:items-center [&>a]:gap-3 [&>a]:border-b [&>a]:border-zinc-200 [&>a]:px-4 [&>a]:py-3 [&>a:last-child]:border-b-0 [&>a:hover]:bg-zinc-50 [&>a>svg]:shrink-0 [&>a>svg:last-child]:ml-auto">
        {loggedIn && (
          <>
            <Link href="/my-rides" id="tour-my-rides">
              <CarFront /> My rides <ChevronRight />
            </Link>
            <Link href="/messages">
              <MessageCircle /> Messages <ChevronRight />
            </Link>
            <Link href="/settings">
              <Settings /> Settings <ChevronRight />
            </Link>
            <Link href="/trips">
              <BriefcaseBusiness /> My trips <ChevronRight />
            </Link>
          </>
        )}
        <Link href="/help">
          <CircleHelp aria-hidden="true" /> How to use the app <ChevronRight aria-hidden="true" />
        </Link>
      </Card>
      {loggedIn ? (
        <>
          <Button variant="outline" onClick={startTour}>
            <CircleHelp size={18} aria-hidden="true" /> Start guided tour
          </Button>
          <Button variant="outline" disabled={busy} onClick={logout}>
            Log out
          </Button>
        </>
      ) : (
        <>
          <Button onClick={() => authenticate("/profile")}>Log in</Button>
          <Button
            variant="outline"
            onClick={() => authenticate("/profile", true)}
          >
            Create account
          </Button>
        </>
      )}
    </>
  );
}
