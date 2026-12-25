import assert from "node:assert/strict";
import { chromium } from "playwright";

const base = process.env.WAYFARE_TEST_URL || "http://127.0.0.1:3000";
const date = new Intl.DateTimeFormat("en-CA", {
  timeZone: "Asia/Kolkata",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
}).format(new Date());

// Use fixed API responses. Never write to the database used by the dev server.
const ride = {
  id: "test-ride",
  from: "Gajwel",
  to: "Hyderabad",
  date,
  driver: "Test Driver",
  car: "Blue hatchback",
  seats: 2,
  price: 100,
  currency: "INR",
  note: "Hydration test",
  isOwn: false,
  stops: [
    { name: "Gajwel", city: "Gajwel", time: "07:30" },
    { name: "Hyderabad", city: "Hyderabad", time: "08:20" },
  ],
};
const ownRide = { ...ride, id: "test-offer", driver: "Test Member", isOwn: true };
const trip = {
  id: "test-booking",
  ride,
  passengerName: "Test Member",
  pickup: 0,
  dropoff: 1,
  seats: 1,
  note: "Test request",
  status: "Pending",
  updatedAt: new Date().toISOString(),
};
const guestData = {
  profile: null,
  rides: [ride],
  trips: [],
  published: [],
  incoming: [],
  activity: [],
};
const memberData = {
  ...guestData,
  profile: {
    id: "test-member",
    name: "Test Member",
    email: "member@example.test",
    phone: "+919876543210",
    notifications: true,
  },
  trips: [
    trip,
    { ...trip, id: "test-approved", status: "Approved", ride: { ...ride, phone: "+919876543210", plate: "TS01AB1234" } },
    { ...trip, id: "test-completed", status: "Completed" },
    { ...trip, id: "test-cancelled", status: "Cancelled" },
  ],
  published: [ownRide],
  incoming: [{ ...trip, id: "test-incoming", ride: ownRide, passengerName: "Test Passenger" }],
  activity: [{ id: "test-alert", kind: "booking", title: "Test update", body: "Booking pending", url: "/trips", createdAt: trip.updatedAt, read: false }],
};

const publicRoutes = [
  ["/", "Find a seat."],
  ["/help", "How to use the app"],
  ["/welcome", "Built for the shared road."],
  ["/login", "Welcome back"],
  ["/signup", "Create your account"],
  ["/verify", "Welcome back"],
  ["/ride/test-ride/0/1", "Gajwel to Hyderabad"],
  ["/does-not-exist", "Page not found"],
];
const memberRoutes = [
  ["/trips", "My trips"],
  ["/offer", "Plan your route"],
  ["/offer/schedule", "Set your schedule"],
  ["/offer/vehicle", "Add your vehicle"],
  ["/offer/details", "Set the details"],
  ["/offer/review", "Review your ride"],
  ["/published", "You're on the road."],
  ["/my-rides", "My rides"],
  ["/review/test-incoming", "Review request"],
  ["/profile", "Profile"],
  ["/settings", "Settings"],
  ["/alerts", "Alerts"],
  ["/messages", "Messages"],
  ["/messages/test-ride/test-booking", "Test Driver"],
  ["/rate/test-ride/test-completed", "Rate your trip"],
  ["/request/test-ride/0/1", "Send a seat request"],
  ["/sent/test-booking", "You're on the list."],
];

function simulateChromeAutofill() {
  let id = 0;
  function injectAttributes() {
    const html = document.documentElement;
    if (html && !html.hasAttribute("__gcrremoteframetoken")) {
      html.setAttribute("__gcrremoteframetoken", "hydration-test-frame");
    }
    for (const element of document.querySelectorAll("form, form input, form select, form textarea")) {
      if (!element.hasAttribute("__gcruniqueid")) {
        element.setAttribute("__gcruniqueid", String(++id));
      }
    }
  }
  new MutationObserver(injectAttributes).observe(document, { childList: true, subtree: true });
  injectAttributes();
}

async function testRoutes(browser, { data, routes, inject, label }) {
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, serviceWorkers: "block" });
  if (inject) await context.addInitScript(simulateChromeAutofill);
  const errors = [];
  try {
    await context.route("**/api/**", async (route) => {
      const pathname = new URL(route.request().url()).pathname;
      const fixtures = {
        "/api/state": data,
        "/api/reviews": [],
        "/api/messages": { title: "Test Driver", messages: [], canSend: true },
        "/api/push": { subscribed: false },
      };
      if (route.request().method() !== "GET" || !(pathname in fixtures)) {
        return route.fulfill({ status: 400, json: { error: "Unexpected test request" } });
      }
      return route.fulfill({ json: fixtures[pathname] });
    });
    const page = await context.newPage();
    let currentPath = "";
    page.on("pageerror", (error) => errors.push(`${currentPath}: ${error.message}`));
    page.on("console", (message) => {
      if (["warning", "error"].includes(message.type()) && /hydrat|didn't match|cannot be a descendant|cannot be a child|validateDOMNesting/i.test(message.text())) {
        errors.push(`${currentPath}: ${message.text()}`);
      }
    });

    for (const [pathname, heading] of routes) {
      currentPath = pathname;
      const response = await page.goto(`${base}${pathname}`, { waitUntil: "domcontentloaded" });
      assert.ok(response?.ok(), `Failed to open ${pathname}`);
      await page.getByRole("heading", { name: heading, exact: true }).waitFor();
      if (pathname === "/") {
        await page.locator("section[aria-labelledby=ride-results-heading][aria-busy=false]").waitFor();
        if (inject) assert.ok(await page.locator("[__gcruniqueid]").count() >= 5);
      }
      if (inject) {
        assert.equal(await page.locator("html").getAttribute("__gcrremoteframetoken"), "hydration-test-frame");
      }
      assert.deepEqual(errors, [], `${label} encountered a hydration or runtime error`);
    }

    if (data.profile) {
      currentPath = "/ → /trips (navigation)";
      await page.goto(base);
      await page.locator("section[aria-labelledby=ride-results-heading][aria-busy=false]").waitFor();
      await page.getByRole("link", { name: "My Trips", exact: true }).filter({ visible: true }).click();
      await page.waitForURL("**/trips");
      await page.getByRole("heading", { name: "My trips", exact: true }).waitFor();
      for (const status of ["Approved", "Completed", "Cancelled", "Pending"]) {
        await page.getByRole("button", { name: status, exact: true }).click();
        await page.getByRole("heading", { name: "Booking timeline", exact: true }).waitFor();
      }
      assert.deepEqual(errors, [], `${label} encountered an error during navigation`);
    }

    if (inject) {
      currentPath = "/ (different browser calendar date)";
      // Simulate the day changing between the server render and hydration.
      await page.clock.setFixedTime(new Date(Date.now() + 86_400_000));
      await page.goto(base);
      await page.locator("section[aria-labelledby=ride-results-heading][aria-busy=false]").waitFor();
      assert.equal(await page.locator('input[type="date"]').inputValue(), date);
      assert.deepEqual(errors, [], `${label} encountered a date-dependent hydration error`);
    }
    console.log(`PASS: ${label}, ${routes.length} direct routes${data.profile ? ", My Trips navigation and tabs" : ""}.`);
  } finally {
    await context.close();
  }
}

async function testRideDiscovery(browser) {
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, serviceWorkers: "block" });
  const nextDate = new Date(Date.parse(date) + 86_400_000).toISOString().slice(0, 10);
  const intermediateRide = {
    ...ride,
    id: "intermediate-ride",
    stops: [
      { ...ride.stops[0], time: "11:40" },
      { name: "Medchal", city: "Medchal", time: "12:10" },
      { name: "Kompally", city: "Kompally", time: "12:30" },
      { ...ride.stops[1], time: "13:00" },
    ],
  };
  const rides = [
    { ...ride, id: "future-ride", date: nextDate },
    intermediateRide,
    { ...ride, id: "full-ride", seats: 0 },
    { ...ride, id: "cancelled-ride", cancelled: true },
    { ...ride, id: "past-ride", date: "2000-01-01" },
    ownRide,
  ];
  try {
    await context.route("**/api/**", (route) => {
      const path = new URL(route.request().url()).pathname;
      if (path === "/api/state") return route.fulfill({ json: { ...memberData, rides } });
      if (path === "/api/reviews") return route.fulfill({ json: [] });
      return route.fulfill({ status: 400, json: { error: "Unexpected test request" } });
    });
    const page = await context.newPage();
    const available = page.getByRole("region", { name: "Available rides", exact: true });
    const matches = page.getByRole("region", { name: "Matching rides", exact: true });
    const from = page.getByLabel("From", { exact: true });
    const to = page.getByLabel("To", { exact: true });
    const search = page.getByRole("button", { name: "Search rides", exact: true });
    const showAll = page.getByRole("button", { name: "Show all rides", exact: true });

    await page.goto(base);
    await available.getByText("2 rides", { exact: true }).waitFor();
    const browseLinks = await available.getByRole("link").evaluateAll((links) =>
      links.map((link) => link.getAttribute("href")),
    );
    assert.deepEqual(browseLinks, ["/ride/intermediate-ride/0/3", "/ride/future-ride/0/1"]);

    await from.fill("Kompally");
    await to.fill("Medchal");
    assert.equal(await available.getByRole("link").count(), 2, "Typing should not apply the search");
    await search.click();
    await matches.getByRole("heading", { name: "No matching rides", exact: true }).waitFor();

    await showAll.click();
    await available.getByText("2 rides", { exact: true }).waitFor();
    await page.locator('input[type="date"]').fill(nextDate);
    await search.click();
    await matches.getByText("1 ride", { exact: true }).waitFor();
    assert.equal(await matches.getByRole("link").getAttribute("href"), "/ride/future-ride/0/1");

    await showAll.click();
    await from.fill("Medchal");
    await to.fill("Kompally");
    await page.locator("main select").selectOption("2");
    await search.click();
    const result = matches.getByRole("link", { name: /Medchal → Kompally/ });
    await result.waitFor();
    assert.equal(await result.getAttribute("href"), "/ride/intermediate-ride/1/2");

    await page.getByRole("button", { name: "Filters", exact: true }).click();
    const filters = page.getByRole("dialog", { name: "Filters" });
    await filters.getByRole("button", { name: "Afternoon", exact: true }).click();
    await filters.getByRole("button", { name: "Show 1 ride", exact: true }).click();
    await result.click();
    await page.getByRole("heading", { name: "Medchal to Kompally" }).waitFor();
    await page.getByRole("button", { name: "Request seat", exact: true }).click();
    await page.waitForURL(base + "/request/intermediate-ride/1/2");
    await page.getByRole("button", { name: /Medchal/, pressed: true }).waitFor();
    await page.getByRole("button", { name: /Kompally/, pressed: true }).waitFor();
    await page.getByText("₹200", { exact: true }).waitFor();
    console.log("PASS: Browse upcoming rides, search by date and ordered stops, and carry the matched segment into booking.");
  } finally {
    await context.close();
  }
}

async function testGuidedTour(browser, width) {
  const context = await browser.newContext({
    viewport: { width, height: 844 },
    isMobile: width < 640,
    reducedMotion: "reduce",
    serviceWorkers: "block",
  });
  let signedIn = false;
  try {
    await context.route("**/api/**", async (route) => {
      const request = route.request();
      const path = new URL(request.url()).pathname;
      if (path === "/api/state" && request.method() === "GET") {
        return route.fulfill({ json: signedIn ? memberData : guestData });
      }
      if (path === "/api/auth/login" && request.method() === "POST") {
        signedIn = true;
        return route.fulfill({ json: { profile: memberData.profile } });
      }
      if (path === "/api/auth/logout" && request.method() === "POST") {
        signedIn = false;
        return route.fulfill({ json: {} });
      }
      return route.fulfill({ status: 400, json: { error: "Unexpected test request" } });
    });

    const page = await context.newPage();
    const errors = [];
    page.on("pageerror", (error) => errors.push(error.message));
    const dialog = page.getByRole("dialog");
    const tourTitle = dialog.getByRole("heading");
    const next = dialog.getByRole("button", { name: "Next", exact: true });
    const startTitle = "Start with your route";

    const logIn = async () => {
      await page.goto(`${base}/profile`);
      await page.getByRole("button", { name: "Log in", exact: true }).click();
      await page.getByLabel("Email address").fill(memberData.profile.email);
      await page.getByLabel("Password").fill("test-password");
      await page.getByRole("button", { name: "Log in", exact: true }).click();
    };

    await page.goto(base);
    await page.getByRole("link", { name: "How to use", exact: true }).waitFor();
    assert.equal(await dialog.isVisible(), false, "Guests should not be shown the tour automatically");

    await logIn();
    await tourTitle.getByText(startTitle, { exact: true }).waitFor();
    await page.waitForURL(base + "/");
    await dialog.getByRole("button", { name: "Skip", exact: true }).click();
    await dialog.waitFor({ state: "hidden" });
    await page.waitForURL(base + "/profile");
    await page.getByRole("button", { name: "Log out", exact: true }).click();
    await page.waitForURL(base + "/welcome");

    await logIn();
    await page.waitForURL(base + "/profile");
    const restart = page.getByRole("button", { name: "Start guided tour", exact: true });
    await restart.waitFor();
    assert.equal(await dialog.isVisible(), false, "The same account should remember Skip");
    await restart.click();

    const tourScreens = [
      ["/", startTitle, "tour-search-route"],
      ["/", "Pick a ride and request a seat", "ride-results-heading"],
      ["/trips", "Check your booking", "tour-trip-status"],
      ["/offer", "Share a ride you’re driving", "tour-offer-route"],
      ["/alerts", "See what’s changed", "tour-alerts"],
      ["/profile", "Manage your offered rides", "tour-my-rides"],
    ];
    for (const [index, [path, title, targetId]] of tourScreens.entries()) {
      await page.waitForURL(base + path);
      await tourTitle.getByText(title, { exact: true }).waitFor();
      await page.waitForFunction((id) => {
        const target = document.getElementById(id)?.getBoundingClientRect();
        const highlight = document.querySelector("dialog[open] > div[aria-hidden=true]")?.getBoundingClientRect();
        const card = document.getElementById("tour-title")?.parentElement?.getBoundingClientRect();
        return target && highlight && card &&
          Math.abs(highlight.top - target.top) <= 6 && Math.abs(highlight.left - target.left) <= 6 &&
          Math.abs(highlight.width - target.width) <= 11 && Math.abs(highlight.height - target.height) <= 11 &&
          (card.top >= highlight.bottom || card.bottom <= highlight.top) &&
          card.left >= 0 && card.right <= window.innerWidth;
      }, targetId);

      if (index === 2) {
        await dialog.getByRole("button", { name: "Back", exact: true }).click();
        await page.waitForURL(base + "/");
        await tourTitle.getByText("Pick a ride and request a seat", { exact: true }).waitFor();
        await next.click();
        await page.waitForURL(base + path);
      }
      if (index === tourScreens.length - 1) {
        await dialog.getByRole("button", { name: "Done", exact: true }).click();
      } else {
        await next.click();
      }
    }
    await dialog.waitFor({ state: "hidden" });
    await page.waitForURL(base + "/profile");
    await restart.click();
    await tourTitle.getByText(startTitle, { exact: true }).waitFor();
    await page.keyboard.press("Escape");
    await dialog.waitFor({ state: "hidden" });
    await page.waitForURL(base + "/profile");
    assert.deepEqual(errors, []);
    console.log(`PASS: Guided tour at ${width}px, including sign-in, Skip, replay, Back, Done, and Escape.`);
  } finally {
    await context.close();
  }
}

const browser = await chromium.launch({
  ...(process.env.WAYFARE_BROWSER_CHANNEL ? { channel: process.env.WAYFARE_BROWSER_CHANNEL } : {}),
});
try {
  await testRideDiscovery(browser);
  for (const width of [320, 1440]) {
    await testGuidedTour(browser, width);
  }
  const allRoutes = [...publicRoutes, ...memberRoutes];
  const guestRoutes = [...publicRoutes, ["/profile", "Profile"], ["/trips", "Log in to continue"], ["/offer", "Log in to continue"], ["/alerts", "Log in to continue"]];
  for (const scenario of [
    { data: memberData, routes: allRoutes, inject: false, label: "Clean browser (signed in)" },
    { data: memberData, routes: allRoutes, inject: true, label: "Simulated iOS Chrome (signed in)" },
    { data: guestData, routes: guestRoutes, inject: true, label: "Simulated iOS Chrome (guest)" },
  ]) {
    try {
      await testRoutes(browser, scenario);
    } catch (error) {
      console.error(error);
      process.exitCode = 1;
    }
  }
} finally {
  await browser.close();
}

