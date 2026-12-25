import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState
} from "react";
import { api } from "../../../lib/client-api";
import { createClientId } from "../../../lib/client-id";
import { city, newDraft, type Draft } from "../shared/model";

import type { Mutate } from "../shell/use-app-data";

export function useRideOffer(screen: string, phone: string | undefined, go: (href: string) => void, mutate: Mutate, initialDate: string) {
  const [draft, setDraft] = useState<Draft>(() => newDraft("", initialDate));
  const [publishedCount, setPublishedCount] = useState(1);
  const publishKey = useRef("");

  const [newStop, setNewStop] = useState("");
  const [showStop, setShowStop] = useState(false);

  const stopListRef = useRef<HTMLDivElement>(null);
  const stopPositions = useRef<Map<string, DOMRect> | null>(null);

  useEffect(() => {
    if (screen === "offer" && phone) {
      setDraft((old) =>
        old.phone ? old : { ...old, phone: phone },
      );
    }
  }, [screen, phone]);

  useLayoutEffect(() => {
    const first = stopPositions.current;
    stopPositions.current = null;
    if (
      !first ||
      !stopListRef.current ||
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    )
      return;
    const stops = [
      ...stopListRef.current.querySelectorAll<HTMLElement>("[data-stop-key]"),
    ];
    const last = stops.map((element) => ({
      element,
      rect: element.getBoundingClientRect(),
    }));
    last.forEach(({ element, rect }) => {
      const previous = first.get(element.dataset.stopKey || "");
      if (!previous) return;
      const delta = previous.top - rect.top;
      if (delta)
        element.animate(
          [{ transform: `translateY(${delta}px)` }, { transform: "none" }],
          { duration: 210, easing: "cubic-bezier(.2,.75,.25,1)" },
        );
    });
  }, [draft.stops]);

  const updateDraft = <K extends keyof Draft>(key: K, value: Draft[K]) =>
    setDraft((old) => ({ ...old, [key]: value }));

  const publish = () => {
    if (!publishKey.current) publishKey.current = createClientId();
    const names = [draft.from, ...draft.stops, draft.to];
    const payload = {
      requestId: publishKey.current,
      recurrence: draft.recurrence,
      from: city(draft.from),
      to: city(draft.to),
      date: draft.date,
      vehicle: draft.vehicle,
      model: draft.model,
      color: draft.color,
      plate: draft.plate,
      seats: draft.seats,
      price: Number(draft.price),
      phone: draft.phone,
      note: draft.note,
      stops: names.map((name, i) => ({
        name,
        city:
          i === 0
            ? city(draft.from)
            : i === names.length - 1
              ? city(draft.to)
              : "",
        time: draft.times[i] || draft.departure,
      })),
    };
    void mutate(
      () => api<{ id: string; count: number }>("rides", "POST", payload),
      (result) => {
        setPublishedCount(result.count);
        publishKey.current = "";
        setDraft(newDraft(phone || ""));
        go("/published");
      },
    );
  };

  const addStop = () => {
    if (!newStop.trim() || draft.stops.length >= 18) return;
    setDraft((old) => ({
      ...old,
      stops: [...old.stops, newStop.trim()],
      times: [
        ...old.times.slice(0, -1),
        old.times.at(-1) || old.departure,
        old.times.at(-1) || old.departure,
      ],
    }));
    setNewStop("");
    setShowStop(false);
  };
  const moveStop = (index: number, delta: number) => {
    if (
      stopListRef.current &&
      !window.matchMedia("(prefers-reduced-motion: reduce)").matches
    ) {
      const items = [
        ...stopListRef.current.querySelectorAll<HTMLElement>("[data-stop-key]"),
      ];
      stopPositions.current = new Map(
        items.map((element) => [
          element.dataset.stopKey || "",
          element.getBoundingClientRect(),
        ]),
      );
      items.forEach((element) =>
        element.getAnimations().forEach((animation) => animation.cancel()),
      );
    }
    const next = [...draft.stops];
    [next[index], next[index + delta]] = [next[index + delta], next[index]];
    updateDraft("stops", next);
  };

  return {
    draft,
    setDraft,
    publishedCount,
    publishKey,
    newStop,
    setNewStop,
    showStop,
    setShowStop,
    stopListRef,
    updateDraft,
    publish,
    addStop,
    moveStop,
  };
}
