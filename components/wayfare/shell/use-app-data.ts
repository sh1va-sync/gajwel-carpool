import {
  useCallback,
  useEffect,
  useRef,
  useState
} from "react";
import { api, RequestError } from "../../../lib/client-api";
import {
  type AppData
} from "../../../lib/types";
import { emptyData } from "../shared/model";

export type Mutate = <T>(operation: () => Promise<T>, success: (result: T) => void) => Promise<void>;

export function useAppData(pathname: string, screen: string) {
  const [data, setData] = useState<AppData>(emptyData);
  const { rides: availableRides, published, trips, incoming } = data;
  const activity = data.activity || [];
  const unread = activity.filter((item) => !item.read).length;

  const loggedIn = Boolean(data.profile);

  const [ready, setReady] = useState(false);
  const [loadError, setLoadError] = useState("");
  const [busy, setBusy] = useState(false);
  const [formError, setFormError] = useState("");

  const refreshVersion = useRef(0);
  const busyRef = useRef(false);

  const refresh = useCallback(async () => {
    const version = ++refreshVersion.current;
    try {
      const result = await api<AppData>("state");
      if (version !== refreshVersion.current) return;
      setData(result);
      setLoadError("");
    } catch (error) {
      if (version !== refreshVersion.current) return;
      setLoadError(
        error instanceof Error ? error.message : "Could not load your rides.",
      );
    } finally {
      if (version === refreshVersion.current) setReady(true);
    }
  }, []);
  useEffect(() => {
    void refresh();
  }, [pathname, refresh]);
  useEffect(() => {
    const onFocus = () => {
      void refresh();
    };
    window.addEventListener("focus", onFocus);
    return () => window.removeEventListener("focus", onFocus);
  }, [refresh]);

  useEffect(() => {
    if (!loggedIn || screen === "settings") return;
    const timer = window.setInterval(() => {
      if (document.visibilityState === "visible" && !busyRef.current)
        void refresh();
    }, 20_000);
    return () => window.clearInterval(timer);
  }, [loggedIn, screen, refresh]);

  useEffect(() => {
    setFormError("");
  }, [pathname]);

  async function mutate<T>(
    operation: () => Promise<T>,
    success: (result: T) => void,
  ) {
    if (busyRef.current) return;
    busyRef.current = true;
    setBusy(true);
    setFormError("");
    try {
      const result = await operation();
      await refresh();
      success(result);
    } catch (error) {
      const message =
        error instanceof Error
          ? error.message
          : "Something went wrong. Try again.";
      setFormError(message);
      window.scrollTo({
        top: 0,
        behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches
          ? "auto"
          : "smooth",
      });
      if (
        error instanceof RequestError &&
        (error.status === 401 || error.status === 409)
      )
        void refresh();
    } finally {
      busyRef.current = false;
      setBusy(false);
    }
  }

  return {
    data,
    setData,
    availableRides,
    published,
    trips,
    incoming,
    activity,
    unread,
    loggedIn,
    ready,
    loadError,
    busy,
    formError,
    refresh,
    mutate,
  };
}
