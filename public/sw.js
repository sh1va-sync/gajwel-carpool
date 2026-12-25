self.addEventListener("push", (event) => {
  let payload = {};
  try {
    payload = event.data ? event.data.json() : {};
  } catch {}
  const url =
    typeof payload.url === "string" && /^\/(?!\/)/.test(payload.url)
      ? payload.url
      : "/alerts";
  event.waitUntil(
    self.registration.showNotification(payload.title || "Gajwel-MindSpace carpool", {
      body: payload.body || "You have a new ride update.",
      icon: "/icon-192.png",
      badge: "/icon-192.png",
      tag: typeof payload.id === "string" ? payload.id : undefined,
      data: { url },
    }),
  );
});
self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const url = new URL(
    event.notification.data?.url || "/alerts",
    self.location.origin,
  );
  if (url.origin !== self.location.origin) return;
  event.waitUntil(
    self.clients
      .matchAll({ type: "window", includeUncontrolled: true })
      .then(async (clients) => {
        const client = clients.find(
          (item) => new URL(item.url).origin === url.origin,
        );
        if (client) {
          await client.navigate(url.href);
          await client.focus();
        } else await self.clients.openWindow(url.href);
      }),
  );
});
