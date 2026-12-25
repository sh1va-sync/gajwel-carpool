import { createHash } from "node:crypto";
import { generateVAPIDKeys, sendNotification } from "web-push";
import { after } from "next/server";
import { collections, type NotificationDocument } from "./db";
import { ApiError, text } from "./http";

const hash = (value: string) =>
  createHash("sha256").update(value).digest("hex");

export async function vapidKeys() {
  const { pushConfig } = await collections();
  const existing = await pushConfig.findOne({ _id: "vapid" });
  if (existing) return existing;
  const generated = generateVAPIDKeys();
  const keys = await pushConfig.findOneAndUpdate(
    { _id: "vapid" },
    { $setOnInsert: generated },
    { upsert: true, returnDocument: "after" },
  );
  if (!keys)
    throw new ApiError(503, "Push notifications are temporarily unavailable.");
  return keys;
}

function pushEndpoint(value: unknown) {
  const endpoint = text(value, "push endpoint", 2048);
  let url: URL;
  try {
    url = new URL(endpoint);
  } catch {
    throw new ApiError(400, "Invalid push endpoint.");
  }
  const host = url.hostname.toLowerCase();
  const allowed =
    [
      "fcm.googleapis.com",
      "android.googleapis.com",
      "updates.push.services.mozilla.com",
      "push.services.mozilla.com",
      "web.push.apple.com",
      "wns.windows.com",
    ].includes(host) ||
    host.endsWith(".push.apple.com") ||
    host.endsWith(".notify.windows.com");
  if (
    !allowed ||
    url.protocol !== "https:" ||
    url.username ||
    url.password ||
    (url.port && url.port !== "443")
  )
    throw new ApiError(400, "Unsupported browser push service.");
  return endpoint;
}

export async function saveSubscription(
  userId: string,
  input: Record<string, unknown>,
) {
  const endpoint = pushEndpoint(input.endpoint);
  if (!input.keys || typeof input.keys !== "object")
    throw new ApiError(400, "Invalid subscription keys.");
  const keys = input.keys as Record<string, unknown>;
  const p256dh = text(keys.p256dh, "subscription key", 120);
  const auth = text(keys.auth, "subscription secret", 40);
  if (
    !/^[A-Za-z0-9_-]+$/.test(p256dh) ||
    !/^[A-Za-z0-9_-]+$/.test(auth) ||
    Buffer.from(p256dh, "base64url").length !== 65 ||
    Buffer.from(auth, "base64url").length !== 16
  )
    throw new ApiError(400, "Invalid subscription keys.");
  const { subscriptions } = await collections();
  await subscriptions.updateOne(
    { _id: hash(endpoint) },
    {
      $set: { userId, endpoint, keys: { p256dh, auth }, createdAt: new Date() },
    },
    { upsert: true },
  );
}

export async function removeSubscription(userId: string, endpoint: unknown) {
  const { subscriptions } = await collections();
  await subscriptions.deleteOne({
    _id: hash(text(endpoint, "push endpoint", 2048)),
    userId,
  });
}

export async function hasSubscription(userId: string, endpoint: string) {
  const { subscriptions } = await collections();
  return Boolean(
    await subscriptions.findOne(
      { _id: hash(endpoint), userId },
      { projection: { _id: 1 } },
    ),
  );
}

async function deliver(notification: NotificationDocument) {
  const { subscriptions, users } = await collections();
  const user = await users.findOne(
    { _id: notification.userId },
    { projection: { notifications: 1 } },
  );
  if (!user?.notifications) return;
  const endpoints = await subscriptions
    .find({ userId: notification.userId })
    .toArray();
  if (!endpoints.length) return;
  const keys = await vapidKeys();
  const title = "Wayfare • New update";
  const body = "Open Wayfare to view the update.";
  await Promise.allSettled(
    endpoints.map(async (subscription) => {
      try {
      await sendNotification(
          { endpoint: subscription.endpoint, keys: subscription.keys },
          JSON.stringify({
            title,
            body,
            url: notification.url,
            id: notification._id,
          }),
          {
            vapidDetails: {
              subject:
                process.env.WAYFARE_VAPID_SUBJECT ||
                "mailto:admin@wayfare.local",
              publicKey: keys.publicKey,
              privateKey: keys.privateKey,
            },
            TTL: 3600,
            timeout: 5000,
          },
        );
      } catch (error) {
        const status = (error as { statusCode?: number }).statusCode;
        if (status === 404 || status === 410)
          await subscriptions.deleteOne({
            _id: subscription._id,
            userId: notification.userId,
          });
      }
    }),
  );
}

export async function notify(
  userId: string,
  eventId: string,
  kind: NotificationDocument["kind"],
  title: string,
  body: string,
  url: string,
) {
  // Notification failure must never roll back a committed booking or message.
  try {
    const { activity } = await collections();
    const notification: NotificationDocument = {
      _id: hash(`${userId}:${eventId}`),
      userId,
      kind,
      title,
      body,
      url,
      createdAt: new Date(),
    };
    const result = await activity.updateOne(
      { _id: notification._id },
      { $setOnInsert: notification },
      { upsert: true },
    );
    if (result.upsertedCount)
      after(async () => {
        await deliver(notification).catch(() => undefined);
      });
  } catch {
    console.error("Wayfare could not create an activity notification");
  }
}

export async function listActivity(userId: string) {
  const { activity } = await collections();
  return (
    await activity.find({ userId }).sort({ createdAt: -1 }).limit(100).toArray()
  ).map((a) => ({
    id: a._id,
    kind: a.kind,
    title: a.title,
    body: a.body,
    url: a.url,
    createdAt: a.createdAt.toISOString(),
    read: Boolean(a.readAt),
  }));
}
