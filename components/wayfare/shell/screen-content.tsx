import { AlertsScreen } from "../activity/alerts-screen";
import { MessagesScreen } from "../activity/messages-screen";
import { PublishedScreen } from "../offer/published-screen";
import { RateScreen } from "../activity/rate-screen";
import { Button, Card } from "../shared/ui";

import { AuthScreen } from "../account/auth-screen";
import { DriverScreen } from "../bookings/driver-screen";
import { FindScreen } from "../search/find-screen";
import { HelpScreen } from "./help-screen";
import { OfferScreen } from "../offer/offer-screen";
import { ProfileScreen } from "../account/profile-screen";
import { RequestScreen } from "../bookings/request-screen";
import { RequestSentScreen } from "../bookings/request-sent-screen";
import { ReviewRequestScreen } from "../bookings/review-request-screen";
import { RideScreen } from "../search/ride-screen";
import { requireAccount } from "../shared/screen-helpers";
import { SettingsScreen } from "../account/settings-screen";
import { TripsScreen } from "../bookings/trips-screen";
import type { WayfareController } from "../use-wayfare-controller";

export function ScreenContent({ controller }: { controller: WayfareController }) {
  const { ready, screen, loadError, refresh, loggedIn, go, authenticate, pathname } = controller;

  if (pathname === "/help") return <HelpScreen />;

  if (screen === "find" && (!ready || !loadError))
    return <FindScreen {...controller} loading={!ready} />;

  if (!ready)
    return (
      <>
        <div className="grid gap-2 py-1 text-pretty">
          <h1 role="status">
            Loading your {screen === "trips" ? "trips" : "Gajwel-MindSpace carpool details"}…
          </h1>
        </div>
        <Card  aria-hidden="true">
          <span className="block h-3 rounded-sm bg-zinc-200 w-28" />
          <span className="block h-3 rounded-sm bg-zinc-200 w-2/3" />
          <span className="block h-3 rounded-sm bg-zinc-200 w-24" />
        </Card>
      </>
    );
  if (loadError)
    return (
      <Card className="justify-items-start gap-3 border-dashed py-6">
        <h2>Unable to connect</h2>
        <p>{loadError}</p>
        <Button onClick={() => void refresh()}>Try again</Button>
      </Card>
    );
  if (
    !loggedIn &&
    [
      "request",
      "sent",
      "trips",
      "offer",
      "published",
      "my-rides",
      "review",
      "settings",
      "alerts",
      "messages",
      "rate",
    ].includes(screen)
  )
    return requireAccount(authenticate, pathname);
  switch (screen) {
    case "ride":
      return (
        <RideScreen
          ride={controller.ride}
          matchPickup={controller.matchPickup}
          matchDropoff={controller.matchDropoff}
          startRequest={controller.startRequest}
          go={controller.go}
        />
      );
    case "request":
      return (
        <RequestScreen
          ride={controller.ride}
          pickup={controller.pickup}
          setPickup={controller.setPickup}
          dropoff={controller.dropoff}
          setDropoff={controller.setDropoff}
          seats={controller.seats}
          setSeats={controller.setSeats}
          note={controller.note}
          setNote={controller.setNote}
          sendRequest={controller.sendRequest}
          busy={controller.busy}
          inputRide={controller.inputRide}
          segmentKey={controller.segmentKey}
          go={controller.go}
        />
      );
    case "sent":
      return (
        <RequestSentScreen
          currentTrip={controller.currentTrip}
          setTripTab={controller.setTripTab}
          go={controller.go}
        />
      );
    case "trips":
      return (
        <TripsScreen
          trips={controller.trips}
          tripTab={controller.tripTab}
          setTripTab={controller.setTripTab}
          busy={controller.busy}
          bookingAction={controller.bookingAction}
          go={controller.go}
        />
      );
    case "offer":
      return (
        <OfferScreen
          parts={controller.parts}
          draft={controller.draft}
          go={controller.go}
          updateDraft={controller.updateDraft}
          stopListRef={controller.stopListRef}
          moveStop={controller.moveStop}
          setDraft={controller.setDraft}
          showStop={controller.showStop}
          newStop={controller.newStop}
          setNewStop={controller.setNewStop}
          addStop={controller.addStop}
          setShowStop={controller.setShowStop}
          publish={controller.publish}
          busy={controller.busy}
        />
      );
    case "published":
      return <PublishedScreen publishedCount={controller.publishedCount} go={controller.go} />;
    case "my-rides":
      return (
        <DriverScreen
          published={controller.published}
          driverTab={controller.driverTab}
          setDriverTab={controller.setDriverTab}
          incoming={controller.incoming}
          go={controller.go}
          busy={controller.busy}
          bookingAction={controller.bookingAction}
          setToast={controller.setToast}
          cancelTarget={controller.cancelTarget}
          setCancelTarget={controller.setCancelTarget}
          mutate={controller.mutate}
        />
      );
    case "review":
      return (
        <ReviewRequestScreen
          incoming={controller.incoming}
          parts={controller.parts}
          bookingAction={controller.bookingAction}
          go={controller.go}
          setToast={controller.setToast}
          busy={controller.busy}
        />
      );
    case "profile":
      return (
        <ProfileScreen
          data={controller.data}
          loggedIn={controller.loggedIn}
          busy={controller.busy}
          logout={controller.logout}
          startTour={controller.tour.start}
          authenticate={controller.authenticate}
        />
      );
    case "settings":
      return (
        <SettingsScreen
          mutate={controller.mutate}
          profile={controller.profile}
          setToast={controller.setToast}
          go={controller.go}
          setProfile={controller.setProfile}
          busy={controller.busy}
        />
      );
    case "messages":
      return (
        <MessagesScreen
          parts={controller.parts}
          trips={controller.trips}
          incoming={controller.incoming}
          go={controller.go}
        />
      );
    case "rate":
      return (
        <RateScreen
          parts={controller.parts}
          trips={controller.trips}
          incoming={controller.incoming}
          refresh={controller.refresh}
          setToast={controller.setToast}
          setTripTab={controller.setTripTab}
          go={controller.go}
        />
      );
    case "alerts":
      return (
        <AlertsScreen
          activity={controller.activity}
          unread={controller.unread}
          busy={controller.busy}
          mutate={controller.mutate}
          refresh={controller.refresh}
          go={controller.go}
        />
      );
    case "welcome":
    case "login":
    case "signup":
    case "verify":
      return (
        <AuthScreen
          screen={controller.screen}
          go={controller.go}
          submitAuth={controller.submitAuth}
          authName={controller.authName}
          authEmail={controller.authEmail}
          authPassword={controller.authPassword}
          authPhone={controller.authPhone}
          setAuthPassword={controller.setAuthPassword}
          setAuthName={controller.setAuthName}
          setAuthPhone={controller.setAuthPhone}
          setAuthEmail={controller.setAuthEmail}
          busy={controller.busy}
        />
      );
    default:
      return (
        <Card className="justify-items-start gap-3 border-dashed py-6">
          <h1>Page not found</h1>
          <Button onClick={() => go("/")}>Back to search</Button>
        </Card>
      );
  }
}
