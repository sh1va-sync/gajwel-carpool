import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { createECDH, randomBytes, randomUUID } from "node:crypto";
import { once } from "node:events";
import { createServer } from "node:net";
import { MongoClient } from "mongodb";

// A real MongoDB instance is required. This script exclusively creates and
// cleans up its own randomly named test database.
const uri = process.env.MONGODB_TEST_URI;
if (!uri)
  throw new Error("Set MONGODB_TEST_URI to an isolated MongoDB instance.");
const database = `wayfare_test_${randomUUID().replaceAll("-", "")}`;
const probe = createServer();
probe.listen(0, "127.0.0.1");
await once(probe, "listening");
const port = probe.address().port;
await new Promise((resolve) => probe.close(resolve));
const base = `http://127.0.0.1:${port}`;
const password = `Testing-${randomUUID()}`;
const date = new Intl.DateTimeFormat("en-CA", {
  timeZone: "Asia/Kolkata",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
}).format(new Date());
const addDays = (start, days) =>
  new Date(Date.parse(start) + days * 86400000).toISOString().slice(0, 10);
let server;

async function start() {
  server = spawn(
    process.execPath,
    [
      "node_modules/next/dist/bin/next",
      "start",
      "--hostname",
      "127.0.0.1",
      "--port",
      String(port),
    ],
    {
      stdio: ["ignore", "pipe", "pipe"],
      env: {
        ...process.env,
        MONGODB_URI: uri,
        MONGODB_DATABASE: database,
        WAYFARE_SECURE_COOKIES: "false",
        WAYFARE_ORIGIN: "",
      },
    },
  );
  let output = "";
  server.stdout.on("data", (chunk) => {
    output += chunk;
  });
  server.stderr.on("data", (chunk) => {
    output += chunk;
  });
  const deadline = Date.now() + 45_000;
  while (Date.now() < deadline) {
    if (server.exitCode !== null || server.signalCode !== null)
      throw new Error("Next.js test server exited early.");
    try {
      const response = await fetch(`${base}/api/state`);
      if (response.ok) return;
    } catch {}
    await new Promise((resolve) => setTimeout(resolve, 500));
  }
  throw new Error(
    `Test server did not become ready. ${output.replaceAll(uri, "[redacted]").slice(-1500)}`,
  );
}

async function stop() {
  if (server && server.exitCode === null && server.signalCode === null) {
    const exited = once(server, "exit");
    server.kill();
    await exited;
  }
}

function client() {
  let cookie = "";
  return async (path, method = "GET", input, origin = base) => {
    const response = await fetch(`${base}/api/${path}`, {
      method,
      headers: {
        ...(cookie ? { Cookie: cookie } : {}),
        ...(method !== "GET"
          ? { Origin: origin, "Content-Type": "application/json" }
          : {}),
      },
      ...(input !== undefined ? { body: JSON.stringify(input) } : {}),
    });
    const session = response.headers
      .getSetCookie()
      .find((value) => value.startsWith("wayfare_session="));
    if (session) cookie = session.split(";")[0];
    return { status: response.status, body: await response.json(), session };
  };
}

async function expectStatus(request, status) {
  const response = await request;
  assert.equal(response.status, status, JSON.stringify(response.body));
  return response.body;
}

async function signup(browser, name) {
  const email = `${name.toLowerCase()}@example.test`;
  const response = await browser("auth/signup", "POST", {
    name,
    email,
    password,
    phone: "5551234567",
  });
  assert.equal(response.status, 201, JSON.stringify(response.body));
  assert.match(response.session, /HttpOnly/i);
  assert.match(response.session, /SameSite=lax/i);
  assert.ok(!("passwordHash" in response.body.profile));
  return email;
}

const guest = client();
const driver = client();
const first = client();
const second = client();

try {
  await start();
  await expectStatus(guest("rides", "POST", {}), 401);
  await expectStatus(guest("bookings", "POST", {}), 401);
  const driverEmail = await signup(driver, "Driver");
  const firstEmail = await signup(first, "PassengerOne");
  const secondEmail = await signup(second, "PassengerTwo");
  await expectStatus(
    guest("auth/signup", "POST", {
      name: "Duplicate",
      email: driverEmail,
      password,
    }),
    409,
  );
  await expectStatus(
    guest("auth/login", "POST", { email: driverEmail, password: "incorrect" }),
    401,
  );
  await expectStatus(
    driver(
      "profile",
      "PATCH",
      { name: "Driver Updated", phone: "5551234567", notifications: true },
      "https://example.test",
    ),
    403,
  );
  await expectStatus(
    driver("profile", "PATCH", {
      name: "Driver Updated",
      phone: "5551234567",
      notifications: false,
    }),
    200,
  );

  const rideInput = {
    from: "Gajwel",
    to: "Hyderabad",
    date,
    stops: [
      { name: "Gajwel", city: "Gajwel", time: "07:00" },
      { name: "Hyderabad", city: "Hyderabad", time: "08:00" },
    ],
    vehicle: "Sedan",
    model: "Test Car",
    color: "Blue",
    plate: "TEST-1234",
    phone: "5551234567",
    note: "",
    seats: 2,
    price: 8,
  };
  await expectStatus(driver("rides", "POST", { ...rideInput, seats: -1 }), 400);
  const { id: rideId } = await expectStatus(
    driver("rides", "POST", rideInput),
    201,
  );
  const bookingInput = {
    rideId,
    pickup: 0,
    dropoff: 1,
    seats: 2,
    note: "At the entrance",
  };
  await expectStatus(driver("bookings", "POST", bookingInput), 403);
  await expectStatus(
    first("bookings", "POST", { ...bookingInput, dropoff: 9 }),
    400,
  );
  const { id: firstId } = await expectStatus(
    first("bookings", "POST", bookingInput),
    201,
  );
  const duplicate = await expectStatus(
    first("bookings", "POST", bookingInput),
    201,
  );
  assert.equal(duplicate.id, firstId);
  const { id: secondId } = await expectStatus(
    second("bookings", "POST", bookingInput),
    201,
  );
  await expectStatus(
    first("bookings", "PATCH", {
      rideId,
      bookingId: secondId,
      action: "approve",
    }),
    403,
  );

  let publicData = await expectStatus(guest("state"), 200);
  assert.equal(publicData.rides[0].seats, 2);
  assert.equal(publicData.rides[0].driver, "Driver Updated");
  assert.ok(
    !("phone" in publicData.rides[0]) && !("plate" in publicData.rides[0]),
  );
  assert.equal(publicData.trips.length + publicData.incoming.length, 0);
  const pending = await expectStatus(first("state"), 200);
  assert.equal(pending.trips[0].status, "Pending");
  assert.ok(!("phone" in pending.trips[0].ride));
  const driverState = await expectStatus(driver("state"), 200);
  assert.equal(driverState.incoming.length, 2);
  assert.equal(driverState.trips.length, 0);
  assert.equal(publicData.rides[0].currency, "INR");
  assert.equal(
    driverState.activity.filter((item) => item.title === "New seat request")
      .length,
    2,
  );
  const chatPath = `messages?rideId=${rideId}&bookingId=${firstId}`;
  await expectStatus(second(chatPath), 403);
  const messageInput = {
    rideId,
    bookingId: firstId,
    clientId: randomUUID(),
    message: "Meet at the bus stop",
  };
  const message = await expectStatus(
    first("messages", "POST", messageInput),
    201,
  );
  assert.equal(
    (await expectStatus(first("messages", "POST", messageInput), 201)).id,
    message.id,
  );
  assert.equal((await expectStatus(driver(chatPath), 200)).messages.length, 1);
  assert.equal(
    (await expectStatus(driver(chatPath), 200)).messages[0].body,
    messageInput.message,
  );
  const activity = await expectStatus(driver("notifications"), 200);
  const messageAlert = activity.find((item) => item.kind === "message");
  assert.ok(messageAlert && !messageAlert.read);
  await expectStatus(
    driver("notifications", "PATCH", { id: messageAlert.id }),
    200,
  );
  assert.ok(
    (await expectStatus(driver("notifications"), 200)).find(
      (item) => item.id === messageAlert.id,
    ).read,
  );
  await expectStatus(
    first("reviews", "POST", {
      rideId,
      bookingId: firstId,
      rating: 5,
      comment: "Too early",
    }),
    409,
  );

  const decisions = await Promise.all([
    driver("bookings", "PATCH", {
      rideId,
      bookingId: firstId,
      action: "approve",
    }),
    driver("bookings", "PATCH", {
      rideId,
      bookingId: secondId,
      action: "approve",
    }),
  ]);
  assert.deepEqual(decisions.map((value) => value.status).sort(), [200, 409]);
  const firstWon = decisions[0].status === 200;
  const winner = firstWon ? first : second;
  const loser = firstWon ? second : first;
  const winnerId = firstWon ? firstId : secondId;
  const loserId = firstWon ? secondId : firstId;
  let state = await expectStatus(winner("state"), 200);
  assert.equal(state.trips[0].status, "Approved");
  assert.equal(state.trips[0].ride.phone, rideInput.phone);
  assert.equal(state.trips[0].ride.plate, rideInput.plate);
  assert.equal(
    (await expectStatus(loser("state"), 200)).trips[0].ride.phone,
    undefined,
  );
  publicData = await expectStatus(guest("state"), 200);
  assert.equal(publicData.rides[0].seats, 0);
  await expectStatus(
    driver("bookings", "PATCH", {
      rideId,
      bookingId: loserId,
      action: "reject",
    }),
    200,
  );
  assert.equal(
    (await expectStatus(loser("state"), 200)).trips[0].status,
    "Rejected",
  );
  await expectStatus(
    winner("bookings", "PATCH", {
      rideId,
      bookingId: winnerId,
      action: "cancel",
    }),
    200,
  );
  assert.equal((await expectStatus(guest("state"), 200)).rides[0].seats, 2);
  const { id: rebookedId } = await expectStatus(
    loser("bookings", "POST", bookingInput),
    201,
  );
  await expectStatus(
    driver("bookings", "PATCH", {
      rideId,
      bookingId: rebookedId,
      action: "approve",
    }),
    200,
  );

  // A restart verifies the sessions, user details, rides and booking decisions
  // are in MongoDB, rather than process or browser memory.
  await stop();
  await start();
  state = await expectStatus(loser("state"), 200);
  assert.equal(state.trips[0].status, "Approved");
  assert.equal(state.trips[0].ride.phone, rideInput.phone);
  await expectStatus(
    driver("bookings", "PATCH", {
      rideId,
      bookingId: rebookedId,
      action: "complete",
    }),
    200,
  );
  await expectStatus(
    loser("reviews", "POST", {
      rideId,
      bookingId: rebookedId,
      rating: 5,
      comment: "Excellent trip",
    }),
    201,
  );
  await expectStatus(
    loser("reviews", "POST", {
      rideId,
      bookingId: rebookedId,
      rating: 1,
      comment: "Duplicate",
    }),
    409,
  );
  await expectStatus(
    driver("reviews", "POST", {
      rideId,
      bookingId: rebookedId,
      rating: 4,
      comment: "On time",
    }),
    201,
  );
  assert.equal(
    (await expectStatus(guest(`reviews?rideId=${rideId}`), 200))[0].rating,
    5,
  );
  assert.equal(
    (await expectStatus(guest("state"), 200)).rides.find((r) => r.id === rideId)
      .rating.average,
    5,
  );
  assert.ok(
    (await expectStatus(loser("state"), 200)).trips.find(
      (t) => t.id === rebookedId,
    ).reviewed,
  );
  await expectStatus(
    loser("messages", "POST", {
      rideId,
      bookingId: rebookedId,
      clientId: randomUUID(),
      message: "After completion",
    }),
    409,
  );

  const recurrence = { days: [0, 1, 2, 3, 4, 5, 6], until: addDays(date, 2) };
  const seriesInput = {
    ...rideInput,
    recurrence,
    requestId: randomUUID(),
    price: 120,
    stops: [
      rideInput.stops[0],
      { name: "Medchal", city: "Medchal", time: "07:30" },
      rideInput.stops[1],
    ],
  };
  await expectStatus(
    driver("rides", "POST", {
      ...seriesInput,
      recurrence: { days: [], until: recurrence.until },
    }),
    400,
  );
  const series = await expectStatus(driver("rides", "POST", seriesInput), 201);
  assert.equal(series.count, 3);
  assert.equal(
    (await expectStatus(driver("rides", "POST", seriesInput), 201)).id,
    series.id,
  );
  let occurrences = (await expectStatus(driver("state"), 200)).published.filter(
    (r) => r.seriesId,
  );
  assert.equal(occurrences.length, 3);
  const firstOccurrence = occurrences.find((r) => r.id === series.id);
  const nextOccurrence = occurrences.find((r) => r.date === addDays(date, 1));
  const recurringBooking = await expectStatus(
    second("bookings", "POST", {
      rideId: nextOccurrence.id,
      pickup: 1,
      dropoff: 2,
      seats: 1,
    }),
    201,
  );
  await expectStatus(
    driver("bookings", "PATCH", {
      rideId: nextOccurrence.id,
      bookingId: recurringBooking.id,
      action: "approve",
    }),
    200,
  );
  occurrences = (await expectStatus(driver("state"), 200)).published.filter(
    (r) => r.seriesId,
  );
  assert.equal(occurrences.find((r) => r.id === nextOccurrence.id).seats, 1);
  assert.equal(occurrences.find((r) => r.id === firstOccurrence.id).seats, 2);
  await expectStatus(
    second("rides", "PATCH", { rideId: nextOccurrence.id, series: true }),
    404,
  );
  assert.equal(
    (
      await expectStatus(
        driver("rides", "PATCH", { rideId: firstOccurrence.id, series: false }),
        200,
      )
    ).count,
    1,
  );
  assert.equal(
    (
      await expectStatus(
        driver("rides", "PATCH", { rideId: nextOccurrence.id, series: true }),
        200,
      )
    ).count,
    2,
  );
  assert.equal(
    (await expectStatus(second("state"), 200)).trips.find(
      (t) => t.id === recurringBooking.id,
    ).status,
    "Cancelled",
  );
  assert.ok(
    !(await expectStatus(guest("state"), 200)).rides.some(
      (r) => r.seriesId === nextOccurrence.seriesId,
    ),
  );

  // Test subscription registration without sending any external test push.
  await expectStatus(guest("push"), 401);
  const vapid = await expectStatus(first("push"), 200);
  assert.ok(vapid.publicKey && !vapid.privateKey);
  assert.equal(
    (await expectStatus(second("push"), 200)).publicKey,
    vapid.publicKey,
  );
  const ecdh = createECDH("prime256v1");
  ecdh.generateKeys();
  const subscription = {
    endpoint: "https://fcm.googleapis.com/fcm/send/wayfare-isolated-test",
    keys: {
      p256dh: ecdh.getPublicKey().toString("base64url"),
      auth: randomBytes(16).toString("base64url"),
    },
  };
  await expectStatus(
    first("profile", "PATCH", {
      name: "PassengerOne",
      phone: "5551234567",
      notifications: false,
    }),
    200,
  );
  await expectStatus(
    first("push", "POST", {
      ...subscription,
      endpoint: "http://127.0.0.1:1234",
    }),
    400,
  );
  await expectStatus(first("push", "POST", subscription), 200);
  await expectStatus(
    first("push", "DELETE", { endpoint: subscription.endpoint }),
    200,
  );
  await expectStatus(first("auth/logout", "POST", {}), 200);
  await expectStatus(first("bookings", "POST", bookingInput), 401);
  await expectStatus(
    first("auth/login", "POST", { email: firstEmail, password }),
    200,
  );
  assert.equal(
    (await expectStatus(first("state"), 200)).profile.email,
    firstEmail,
  );
  assert.equal(
    (await expectStatus(second("state"), 200)).profile.email,
    secondEmail,
  );
  console.log(
    "PASS: authentication, atomic capacity, booking lifecycle, recurring rides, cancellation, participant messaging, reviews, notifications, push subscription, INR, and persistence after restart.",
  );
} finally {
  await stop();
  const mongo = new MongoClient(uri, { serverSelectionTimeoutMS: 5000 });
  try {
    // The unique name was generated by this script, never supplied by a caller.
    await mongo.db(database).dropDatabase();
  } finally {
    await mongo.close();
  }
}
