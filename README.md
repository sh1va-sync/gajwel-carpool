# Gajwel-MindSpace carpool
codex resume 01a29d20-c274-7093-ad7e-fa246a4d2ffc
Mobile-first carpool web application built with Next.js, TypeScript and MongoDB.

## Code structure

| Path | Responsibility |
| --- | --- |
| `app/` | Next.js layouts, metadata, routes and API entry points |
| `app/styles/` | Base styles, application layout, ride forms, responsive rules, social features and interaction refinements, imported in cascade order |
| `components/wayfare/` | Feature-specific screens and client-side state |
| `components/wayfare/shell/` | Application navigation, screen selection and API state refresh |
| `components/wayfare/search/` | Ride discovery, matching filters and ride details |
| `components/wayfare/offer/` | Persistent ride draft, publication workflow and its five views |
| `components/wayfare/bookings/` | Seat requests, passenger trips and driver booking management |
| `components/wayfare/account/` | Authentication forms, profile, settings and Web Push preferences |
| `components/wayfare/activity/` | Conversations, alerts and trip ratings |
| `components/wayfare/shared/` | Shared interface components and display helpers |
| `lib/` | Shared data types, ride matching and the client API helper |
| `lib/server/` | Database connection, account sessions, ride publication, booking lifecycle, state projections, messages, reviews and notifications |
| `scripts/test-backend.mjs` | Live integration tests using an isolated MongoDB database |

The client entry point, `components/wayfare.tsx`, composes the application shell and screen content. `use-wayfare-controller.ts` coordinates feature hooks so an in-progress ride draft or seat request survives client-side navigation. API routes handle authentication and request/response translation, and delegate domain operations to the corresponding server modules.

See [Production readiness](PRODUCTION_READINESS.md) for the V1 release assessment.

## Run locally

1. Install dependencies with `npm install`.
2. Copy `.env.example` to `.env.local`, or edit the existing `.env.local`.
3. Set `MONGODB_URI` to your MongoDB connection string and keep `MONGODB_DATABASE=gajwel_carpool`.
4. Start the app with `npm run dev` and open [http://localhost:3000](http://localhost:3000).

### Open on a phone

Connect your phone and computer to the same Wi-Fi network. On Windows, run `ipconfig` and find the IPv4 address under the Wi-Fi adapter. Open `http://<Wi-Fi IPv4 address>:3000` on the phone. The development server listens on all interfaces and accepts its local network addresses. Next.js may print a virtual adapter address (such as WSL) in its startup output, so use the Wi-Fi address from `ipconfig`.

MongoDB collections and indexes are created automatically on the first successful connection. Use a MongoDB user with read/write permissions for the configured database. The app starts with an empty database; create an account to offer or request a ride.

If an Atlas connection fails during development, check that the cluster is active and that your computer's current public IP address is listed in the project's Database & Network Access settings. The app reports connection diagnostics in development mode without displaying database credentials. See the [Atlas connection troubleshooting guide](https://www.mongodb.com/docs/atlas/troubleshoot-connection/).

Accounts use email and password authentication, with passwords hashed on the server. Sessions are stored in MongoDB and their random credentials are placed in HTTP-only cookies. The app has no email or SMS delivery provider configured.

## Persistence

- `users`: account, password hash and profile details.
- `sessions`: server-side session records with expiry.
- `rides`: routes, vehicle details, remaining seats, booking subdocuments and booking status history.
- `auth_throttles`: expiring authentication attempt counters.
- `messages`: booking-specific conversations between drivers and passengers.
- `reviews`: ratings from completed booking participants, with one review per author and booking.
- `notifications`: per-user activity and read status.
- `push_subscriptions` and `push_config`: browser subscriptions and the stable server-side Web Push key pair.

Bookings are embedded in their ride documents so approvals, cancellation and seat inventory updates can be committed together atomically. Only the account owning a ride can approve or reject requests. Driver contact details are available to approved passengers.

## Commuter features

- Search matches an ordered pair of stops along each route, with common city aliases and typo tolerance.
- Drivers can publish rides on selected weekdays or every day for up to 90 days. Each date has its own seats and bookings. Drivers can cancel individual rides or remaining occurrences in a series.
- Messages are available to the driver and passenger of a booking. Conversations become read-only once the booking closes.
- Completed trips allow both participants to submit a rating and review. Driver ratings appear on ride cards and ride details.
- New rides use Indian rupees, dates use Indian Standard Time and valid domestic mobile numbers are prefixed with +91. Existing rides retain their original dollar currency.
- Settings supports opt-in Web Push on supported browsers. The server generates and keeps VAPID keys in MongoDB. Set `WAYFARE_VAPID_SUBJECT` to your public contact email or HTTPS URL for deployment. Enable notifications on localhost or HTTPS, and for iOS install the web app on the home screen. Alerts remain available in the app even without push permission.

## Verification

`npm run typecheck` and `npm run build` validate the project. To run the live integration test, set `MONGODB_TEST_URI` to a dedicated MongoDB instance, build the app, and run `npm run test:backend`. The test creates a random database and deletes that test database at the end. It exercises authentication, bookings, recurring publication and cancellation, participant-only messaging, reviews, notification records, push subscription registration, and database persistence.

Run `npx playwright install chromium` once to install the browser for the hydration regression test. With `npm run dev` running, execute `npm run test:hydration` in a second terminal. The test uses intercepted API responses and checks direct route loads, navigation, booking tabs, and simulated iOS Chrome autofill/document attributes without modifying database records. Set `WAYFARE_TEST_URL` if the development server uses a different URL, or set `WAYFARE_BROWSER_CHANNEL=chrome` to use an existing Chrome installation.
