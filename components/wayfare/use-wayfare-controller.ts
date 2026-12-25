import { useCallback } from "react";
import { usePathname, useRouter } from "next/navigation";
import { api } from "../../lib/client-api";
import type { Profile } from "../../lib/types";
import { disconnectPush } from "./account/push-settings";
import { emptyData, emptyProfile, newDraft } from "./shared/model";
import { useAccountForm } from "./account/use-account-form";
import { useAppData } from "./shell/use-app-data";
import { useAppNavigation } from "./shell/use-app-navigation";
import { useGuidedTour } from "./onboarding/use-guided-tour";
import { useRideOffer } from "./offer/use-ride-offer";
import { useRideSearch } from "./search/use-ride-search";
import { useTripBooking } from "./bookings/use-trip-booking";

/** Compose the application state that must survive navigation between screens. */
export function useWayfareController(initialDate: string) {
  const pathname = usePathname();
  const router = useRouter();
  const parts = pathname.split("/").filter(Boolean);
  const screen = parts[0] || "find";
  const go = (href: string) => router.push(href);
  const app = useAppData(pathname, screen);
  const replace = useCallback((href: string) => router.replace(href), [router]);
  const tour = useGuidedTour({
    accountId: app.data.profile?.id,
    pathname,
    ready: app.ready && !app.loadError,
    replace,
  });
  const search = useRideSearch(app.availableRides, pathname, initialDate);
  const account = useAccountForm(screen, app.data.profile, go);
  const offer = useRideOffer(screen, app.data.profile?.phone, go, app.mutate, initialDate);
  const booking = useTripBooking({
    screen,
    parts,
    availableRides: app.availableRides,
    published: app.published,
    trips: app.trips,
    requestedSeats: search.requestedSeats,
    loggedIn: app.loggedIn,
    go,
    authenticate: account.authenticate,
    mutate: app.mutate,
  });
  const navigation = useAppNavigation(
    pathname, screen, parts, booking.ride, booking.matchPickup, booking.matchDropoff, go,
  );

  function submitAuth(signup: boolean) {
    void app.mutate(
      () => api<{ profile: Profile }>(`auth/${signup ? "signup" : "login"}`, "POST", {
        name: account.authName,
        email: account.authEmail,
        password: account.authPassword,
        phone: account.authPhone,
      }),
      ({ profile }) => {
        account.setProfile(profile);
        tour.afterSignIn(profile.id);
        offer.setDraft(newDraft(profile.phone));
        account.setAuthPassword("");
        account.setAuthName("");
        account.setAuthPhone("");
        go(account.authReturn);
        account.setAuthReturn("/");
      },
    );
  }

  function logout() {
    void app.mutate(
      async () => {
        await disconnectPush().catch(() => undefined);
        return api("auth/logout", "POST", {});
      },
      () => {
        app.setData(emptyData);
        tour.afterSignIn(undefined);
        account.setProfile(emptyProfile);
        offer.setDraft(newDraft());
        offer.publishKey.current = "";
        account.setAuthReturn("/");
        booking.setInputRide("");
        go("/welcome");
      },
    );
  }

  return {
    pathname, parts, screen, go,
    ...app, ...search, ...account, ...offer, ...booking, ...navigation,
    submitAuth, logout, tour,
  };
}

export type WayfareController = ReturnType<typeof useWayfareController>;
