import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState
} from "react";
import {
  type Ride
} from "../../../lib/types";

export function useAppNavigation(pathname: string, screen: string, parts: string[], ride: Ride | undefined, matchPickup: number, matchDropoff: number, go: (href: string) => void) {
  const [toast, setToast] = useState("");

  const contentRef = useRef<HTMLElement>(null);

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);

  useLayoutEffect(() => {
    const content = contentRef.current;
    if (
      !content ||
      content.querySelector("[data-sticky-action]") ||
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    )
      return;
    const animation = content.animate(
      [
        { opacity: 0.65, transform: "translateY(6px)" },
        { opacity: 1, transform: "none" },
      ],
      { duration: 180, easing: "cubic-bezier(.2,.75,.25,1)" },
    );
    return () => animation.cancel();
  }, [pathname]);

  useEffect(() => {
    if (!toast) return;
    const id = window.setTimeout(() => setToast(""), 3000);
    return () => window.clearTimeout(id);
  }, [toast]);

  const back = () => {
    if (screen === "request" && ride)
      go(`/ride/${ride.id}/${matchPickup}/${matchDropoff}`);
    else if (screen === "offer" && parts[1])
      go(
        parts[1] === "schedule"
          ? "/offer"
          : parts[1] === "vehicle"
            ? "/offer/schedule"
            : parts[1] === "details"
              ? "/offer/vehicle"
              : "/offer/details",
      );
    else if (screen === "review") go("/my-rides");
    else if (screen === "messages" && parts[1]) go("/messages");
    else if (screen === "messages" || screen === "rate") go("/profile");
    else if (screen === "settings" || screen === "my-rides") go("/profile");
    else if (screen === "verify") go("/login");
    else go("/");
  };

  const rootScreens = ["find", "trips", "alerts", "profile", "my-rides", "help"];
  const isRoot = rootScreens.includes(screen);
  const title: Record<string, string> = {
    find: "Find",
    help: "Help",
    trips: "My trips",
    offer: "Offer a ride",
    ride: "Ride details",
    request: "Request seat",
    sent: "Request sent",
    published: "Ride published",
    "my-rides": "My rides",
    review: "Seat request",
    alerts: "Alerts",
    messages: "Messages",
    rate: "Rate trip",
    profile: "Profile",
    settings: "Settings",
    login: "Log in",
    verify: "Verify phone",
    signup: "Sign up",
    welcome: "Welcome",
  };
  const navActive = (href: string) =>
    href === "/"
      ? ["find", "ride", "request", "sent"].includes(screen)
      : href === "/profile"
        ? [
          "profile",
          "my-rides",
          "review",
          "settings",
          "messages",
          "rate",
        ].includes(screen)
        : href === "/offer"
          ? ["offer", "published"].includes(screen)
          : pathname.startsWith(href);

  return {
    toast,
    setToast,
    contentRef,
    back,
    isRoot,
    title,
    navActive,
  };
}
