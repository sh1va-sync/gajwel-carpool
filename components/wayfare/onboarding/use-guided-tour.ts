import { useCallback, useEffect, useRef, useState } from "react";
import { tourSteps } from "./tour-steps";

const storageKey = (accountId: string) => `wayfare:guided-tour:v1:${accountId}`;

type Tour = { index: number; returnTo: string; accountId: string };

export function useGuidedTour({
  accountId,
  pathname,
  ready,
  replace,
}: {
  accountId?: string;
  pathname: string;
  ready: boolean;
  replace: (href: string) => void;
}) {
  const [pendingAccount, setPendingAccount] = useState<string>();
  const [tour, setTour] = useState<Tour>();
  const dismissed = useRef(new Set<string>());

  const start = useCallback(() => {
    if (!accountId) return;
    setTour({ index: 0, returnTo: pathname, accountId });
    if (pathname !== "/") replace("/");
  }, [accountId, pathname, replace]);

  useEffect(() => {
    if (!pendingAccount || pendingAccount !== accountId || !ready || tour) return;
    // Let sign-in return users to any booking or draft they were working on.
    if (pathname !== "/" && pathname !== "/profile") return;

    setPendingAccount(undefined);
    if (dismissed.current.has(pendingAccount)) return;
    try {
      if (window.localStorage.getItem(storageKey(pendingAccount))) return;
    } catch {
      // Continue with in-memory dismissal when browser storage is unavailable.
    }
    start();
  }, [accountId, pathname, pendingAccount, ready, start, tour]);

  const active = tour?.accountId === accountId ? tour : undefined;

  function finish() {
    if (!active) return;
    dismissed.current.add(active.accountId);
    try {
      window.localStorage.setItem(storageKey(active.accountId), "done");
    } catch {
      // The current session still remembers dismissal.
    }
    setPendingAccount(undefined);
    setTour(undefined);
    if (pathname !== active.returnTo || tourSteps[active.index].path !== active.returnTo) {
      replace(active.returnTo);
    }
  }

  function move(direction: -1 | 1) {
    if (!active || pathname !== tourSteps[active.index].path) return;
    const next = active.index + direction;
    if (next < 0) return;
    if (next >= tourSteps.length) {
      finish();
      return;
    }
    setTour({ ...active, index: next });
    if (pathname !== tourSteps[next].path) replace(tourSteps[next].path);
  }

  return { active, start, finish, move, afterSignIn: setPendingAccount };
}
