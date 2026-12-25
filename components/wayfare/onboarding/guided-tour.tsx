import { useLayoutEffect, useRef, useState } from "react";
import { Button } from "../shared/ui";
import { tourSteps } from "./tour-steps";

type Bounds = { top: number; left: number; width: number; height: number };
type Layout = { top: number; left: number; spotlight?: Bounds };

const margin = 12;
const highlightPadding = 5;

export function GuidedTour({
  index,
  pathname,
  move,
  finish,
}: {
  index: number;
  pathname: string;
  move: (direction: -1 | 1) => void;
  finish: () => void;
}) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const cardRef = useRef<HTMLDivElement>(null);
  const titleRef = useRef<HTMLHeadingElement>(null);
  const [layout, setLayout] = useState<Layout>();
  const step = tourSteps[index];
  const opening = pathname !== step.path;

  useLayoutEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    const previousFocus = document.activeElement;
    const page = document.documentElement;
    const previousOverflow = page.style.overflow;
    page.style.overflow = "hidden";
    dialog.showModal();

    return () => {
      dialog.close();
      page.style.overflow = previousOverflow;
      if (previousFocus instanceof HTMLElement && previousFocus.isConnected && previousFocus !== document.body) {
        previousFocus.focus({ preventScroll: true });
      } else {
        document.getElementById("main-content")?.focus({ preventScroll: true });
      }
    };
  }, []);

  useLayoutEffect(() => {
    const card = cardRef.current;
    if (!card) return;
    const target = opening ? null : document.getElementById(step.target);
    const main = document.getElementById("main-content");
    const viewport = window.visualViewport;

    function position() {
      if (!card) return;
      const viewportTop = viewport?.offsetTop ?? 0;
      const viewportLeft = viewport?.offsetLeft ?? 0;
      const viewportBottom = viewportTop + (viewport?.height ?? window.innerHeight);
      const viewportRight = viewportLeft + (viewport?.width ?? window.innerWidth);
      const { width, height } = card.getBoundingClientRect();
      const rect = target?.getBoundingClientRect();
      if (!rect?.width || !rect.height || rect.bottom < viewportTop || rect.top > viewportBottom) {
        setLayout({
          left: viewportLeft + (viewportRight - viewportLeft - width) / 2,
          top: Math.max(viewportTop + margin, viewportBottom - height - Math.max(margin, 24)),
        });
        return;
      }

      const top = Math.max(viewportTop + 2, rect.top - highlightPadding);
      const bottom = Math.min(viewportBottom - 2, rect.bottom + highlightPadding);
      const left = Math.max(viewportLeft + 2, rect.left - highlightPadding);
      const right = Math.min(viewportRight - 2, rect.right + highlightPadding);
      const below = bottom + margin;
      const above = top - margin - height;
      const minTop = viewportTop + margin;
      const maxTop = Math.max(minTop, viewportBottom - height - margin);
      const preferBelow = below <= maxTop || (above < minTop && viewportBottom - bottom >= top - viewportTop);

      setLayout({
        top: Math.min(maxTop, Math.max(minTop, preferBelow ? below : above)),
        left: Math.max(viewportLeft + margin, Math.min(left, viewportRight - width - margin)),
        spotlight: { top, left, height: bottom - top, width: right - left },
      });
    }

    const targetRect = target?.getBoundingClientRect();
    if (targetRect && (targetRect.top < margin || targetRect.bottom > window.innerHeight - margin)) {
      target?.scrollIntoView({ block: "center", inline: "nearest", behavior: "instant" });
    }
    position();
    titleRef.current?.focus({ preventScroll: true });

    let tracking = true;
    const frame = window.requestAnimationFrame(() => {
      position();
      for (const animation of main?.getAnimations() ?? []) {
        void animation.finished.then(() => { if (tracking) position(); }, () => undefined);
      }
    });
    const observer = new ResizeObserver(position);
    observer.observe(card);
    if (target) observer.observe(target);
    if (main) observer.observe(main);
    window.addEventListener("resize", position);
    window.addEventListener("scroll", position);
    viewport?.addEventListener("resize", position);
    viewport?.addEventListener("scroll", position);
    return () => {
      tracking = false;
      window.cancelAnimationFrame(frame);
      observer.disconnect();
      window.removeEventListener("resize", position);
      window.removeEventListener("scroll", position);
      viewport?.removeEventListener("resize", position);
      viewport?.removeEventListener("scroll", position);
    };
  }, [opening, step.target]);

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="tour-title"
      aria-describedby="tour-step-count tour-description"
      className="fixed inset-0 m-0 h-dvh max-h-none w-screen max-w-none overflow-hidden overscroll-none bg-transparent backdrop:bg-transparent"
      onCancel={(event) => {
        event.preventDefault();
        finish();
      }}
    >
      {layout?.spotlight ? (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute rounded-lg border-2 border-amber-400 shadow-[0_0_0_200vmax_rgba(18,27,43,0.62)]"
          style={layout.spotlight}
        />
      ) : (
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 bg-[#121b2b]/60" />
      )}
      <div
        ref={cardRef}
        className="absolute grid w-[min(22rem,calc(100%-1.5rem))] max-h-[calc(100dvh-1.5rem)] gap-2 overflow-auto overscroll-contain rounded-lg border border-zinc-300 border-t-4 border-t-amber-400 bg-white px-3.5 py-3 text-zinc-950 shadow-xl"
        style={layout ? { top: layout.top, left: layout.left } : { bottom: margin, left: margin }}
      >
        <div className="flex items-center justify-between gap-2">
          <span id="tour-step-count" className="text-xs font-semibold text-zinc-600">Step {index + 1} of {tourSteps.length}</span>
          <button type="button" onClick={finish} className="min-h-11 rounded-sm px-2 text-sm font-semibold text-zinc-700 hover:bg-zinc-100">
            Skip
          </button>
        </div>
        <h2 id="tour-title" ref={titleRef} tabIndex={-1} className="text-base leading-tight font-bold">{step.title}</h2>
        <p id="tour-description" className="text-sm leading-relaxed text-zinc-700">
          {opening ? "Opening this screen…" : step.text}
        </p>
        <div className="mt-1 flex items-center justify-end gap-2 [&>button]:min-h-11!">
          {index > 0 && <Button variant="outline" disabled={opening} onClick={() => move(-1)}>Back</Button>}
          <Button disabled={opening} onClick={() => move(1)}>
            {index === tourSteps.length - 1 ? "Done" : "Next"}
          </Button>
        </div>
      </div>
    </dialog>
  );
}
