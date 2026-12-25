"use client";

import { buttonClass, buttonVariants } from "../shared/styles";

import { Bell, BellRing } from "lucide-react";
import { useEffect, useState } from "react";
import { api } from "../../../lib/client-api";

function supportPush() {
  return (
    typeof window !== "undefined" &&
    "serviceWorker" in navigator &&
    "PushManager" in window &&
    "Notification" in window
  );
}

export async function disconnectPush() {
  if (!supportPush()) return;
  const registration = await navigator.serviceWorker.getRegistration("/");
  const subscription = await registration?.pushManager.getSubscription();
  if (!subscription) return;
  // Remove both the server mapping and browser subscription when signing out.
  await api("push", "DELETE", { endpoint: subscription.endpoint }).catch(
    () => undefined,
  );
  await subscription.unsubscribe().catch(() => undefined);
}

export function PushSettings({
  notifications = true,
}: {
  notifications?: boolean;
}) {
  const [enabled, setEnabled] = useState(false);
  const [supported, setSupported] = useState(true);
  const [pending, setPending] = useState(false);
  const [feedback, setFeedback] = useState("");
  useEffect(() => {
    setSupported(supportPush());
    if (supportPush())
      void navigator.serviceWorker
        .getRegistration("/")
        .then(async (registration) => {
          const subscription =
            await registration?.pushManager.getSubscription();
          if (subscription)
            setEnabled(
              (
                await api<{ subscribed: boolean }>("push", "PATCH", {
                  endpoint: subscription.endpoint,
                })
              ).subscribed,
            );
        })
        .catch(() => undefined);
  }, []);
  async function toggle() {
    setPending(true);
    setFeedback("");
    try {
      if (enabled) {
        await disconnectPush();
        setEnabled(false);
        setFeedback("Push notifications disabled for this device.");
        return;
      }
      const permission = await Notification.requestPermission();
      if (permission !== "granted") {
        setFeedback(
          "Allow notifications in your browser settings to enable push.",
        );
        return;
      }
      const { publicKey } = await api<{ publicKey: string }>("push");
      await navigator.serviceWorker.register("/sw.js");
      const registration = await navigator.serviceWorker.ready;
      let subscription = await registration.pushManager.getSubscription();
      if (!subscription) {
        const padded = publicKey
          .replace(/-/g, "+")
          .replace(/_/g, "/")
          .padEnd(Math.ceil(publicKey.length / 4) * 4, "=");
        subscription = await registration.pushManager.subscribe({
          userVisibleOnly: true,
          applicationServerKey: Uint8Array.from(atob(padded), (char) =>
            char.charCodeAt(0),
          ),
        });
      }
      await api("push", "POST", subscription.toJSON());
      setEnabled(true);
      setFeedback("Push notifications enabled on this device.");
    } catch (err) {
      setFeedback(
        err instanceof Error
          ? err.message
          : "Could not update push notifications.",
      );
    } finally {
      setPending(false);
    }
  }
  return (
    <div className="grid gap-3">
      <div className="flex min-w-0 items-center justify-between gap-2">
        <div>
          <h2>Device push notifications</h2>
          <small>
            Get booking and message updates even when Gajwel-MindSpace carpool is closed.
          </small>
        </div>
        {enabled ? <BellRing size={22} /> : <Bell size={22} />}
      </div>
      <button
        type="button"
        className={`${buttonClass} ${buttonVariants.outline}`}
        disabled={!supported || pending}
        onClick={() => void toggle()}
      >
        {pending
          ? "Please wait…"
          : enabled
            ? "Disable on this device"
            : "Enable push notifications"}
      </button>
      {!notifications && (
        <small>
          Turn on Ride updates and save your settings to receive push alerts.
        </small>
      )}
      {!supported && (
        <small>
          This browser does not support web push. Try a supported browser or
          install the app on your home screen.
        </small>
      )}
      {feedback && <small role="status">{feedback}</small>}
    </div>
  );
}
