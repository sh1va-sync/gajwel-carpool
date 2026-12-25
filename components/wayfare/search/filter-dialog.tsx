"use client";

import { useEffect, useRef, type ReactNode } from "react";

export function FilterDialog({
  open,
  onClose,
  children,
}: {
  open: boolean;
  onClose: () => void;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const motion = useRef<Animation | null>(null);

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    const reduced = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;
    const compact = window.matchMedia("(max-width: 599px)").matches;
    const offset = compact ? "translateY(28px)" : "translateY(10px) scale(.98)";
    const faded = compact ? 0.94 : 0.82;
    const alreadyOpen = dialog.open;
    const computed = alreadyOpen ? getComputedStyle(dialog) : null;
    const current = computed
      ? { opacity: Number(computed.opacity), transform: computed.transform }
      : { opacity: faded, transform: offset };
    if (motion.current) {
      motion.current.onfinish = null;
      motion.current.cancel();
    }

    if (open) {
      if (!dialog.open) dialog.showModal();
      if (reduced) return;
      motion.current = dialog.animate(
        [current, { opacity: 1, transform: "none" }],
        {
          duration: compact ? 220 : 200,
          easing: "cubic-bezier(.2,.75,.25,1)",
        },
      );
      return;
    }
    if (!dialog.open) return;
    if (reduced) {
      dialog.close();
      return;
    }
    const animation = dialog.animate(
      [current, { opacity: faded, transform: offset }],
      {
        duration: compact ? 170 : 160,
        easing: "cubic-bezier(.4,0,1,1)",
        fill: "forwards",
      },
    );
    motion.current = animation;
    animation.onfinish = () => {
      dialog.close();
      animation.cancel();
    };
  }, [open]);
  useEffect(
    () => () => {
      if (motion.current) {
        motion.current.onfinish = null;
        motion.current.cancel();
      }
    },
    [],
  );

  return (
    <dialog
      ref={ref}
      className="fixed inset-x-0 top-auto bottom-0 m-0 w-full max-w-none overflow-visible bg-transparent backdrop:bg-[#121b2b]/65 sm:inset-0 sm:m-auto sm:max-w-lg"
      aria-labelledby="filter-title"
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <section
        className="grid max-h-[min(85dvh,44rem)] grid-rows-[auto_minmax(0,1fr)_auto] overflow-hidden rounded-t-xl bg-zinc-100 shadow-xl sm:rounded-xl"
        onClick={(event) => event.stopPropagation()}
      >
        {children}
      </section>
    </dialog>
  );
}
