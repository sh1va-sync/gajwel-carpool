# Wayfare V1 production readiness

Assessment date: December 24, 2026.

## Release decision

**Public V1: hold.** The app has the core features for a first carpool release. Open signup, account recovery, safety operations, abuse controls, privacy, and production deployment still need work.

**Invitation-only pilot: conditional.** Before inviting riders, gate the site and API to approved participants, verify drivers, designate a support and incident owner, and pass the staging checks below. This assessment covers the repository and local checks. No production origin or hosting configuration was supplied for verification.

## What is working

| Area | Evidence |
| --- | --- |
| Ride discovery | Upcoming ride browsing, explicit route search, ordered stop matching, date and seat filters, city aliases and typo tolerance |
| Onboarding | Guided first-login tour with replay, plus a guest-accessible help page |
| Publication | One-time and recurring rides, cancellation, independent inventory per occurrence |
| Booking | Server-side permission checks, conditional atomic seat updates, status history, duplicate active-request protection |
| Account sessions | Salted scrypt password hashes, hashed random session tokens, HTTP-only cookies, expiry and authentication throttles |
| Privacy of contact details | Ride projections expose driver's phone and plate to the driver and approved or completed passengers |
| Social | Participant-checked messages, one review per author and completed booking, in-app activity and opt-in browser push |
| Persistence | MongoDB indexes for important lookups, session and throttle expiry, and majority writes |

## Verification

| Check | Result |
| --- | --- |
| Optimized Next.js production build and TypeScript | Passed locally with Next.js 16.5.3 and Node.js 26.13.0. |
| Dependency vulnerability scan | `npm audit` reported zero known advisories for the dependency tree on December 24. |
| Local PWA assets | The manifest is linked from the home page. The manifest, service-worker script, and both app icons returned HTTP 200. |
| Backend integration suite | Passed against a fresh local MongoDB 7.0.24 instance. Covered authentication, concurrent seat approvals, recurring rides, cancellations, participant-only messaging, reviews, notifications, push registration, INR, and persistence across server restart. |
| Browser smoke test and hydration suite | Passed. The suite loaded 62 routes across guest and signed-in scenarios and verified ride discovery, intermediate-stop booking, and guided onboarding at phone and desktop widths. API responses were mocked, including for the iOS Chrome simulations. |

Staging still needs a real signup-to-trip smoke test, physical iOS and Android checks, real push delivery if enabled, a load check, and a backup restoration. Verify security headers and session cookies on the deployed HTTPS origin.

## Release blockers

| Priority | Finding | Required action |
| --- | --- | --- |
| P0 | **Open signup and guest access.** Signup is public, and `/api/state` lets guests retrieve upcoming ride listings. The repository has no invitation gate. | For a pilot, restrict the app and API to approved participants and check that the underlying server is reachable only through the gate. |
| P0 | **Unverified accounts and recovery.** `lib/server/auth.ts` accepts an email and optional phone without verifying ownership. There is no password-reset or account-recovery workflow. | Verify account ownership, provide a secure recovery flow for public signup, and establish a staffed recovery process for any pilot. |
| P0 | **Passenger and driver safety.** The product collects self-reported vehicle and contact information. There is no report, block, moderation, or incident-response workflow. | Establish verified pilot membership and an accessible support channel. Before public launch, implement reporting, blocking, moderation, driver eligibility checks appropriate to the service, and a process for urgent safety incidents. |
| P0 | **Abuse and availability.** Authentication throttles include shared application-wide counters. An abusive client can exhaust the common login or signup allowance. Ride publication, booking, messaging and state reads have no dedicated per-user or per-client rate limits. | Add shared rate limits by operation and caller, protect expensive endpoints, and enforce request-size limits at the deployment edge. Test burst traffic, spam, and denial-of-service scenarios. |
| P0 | **Deployment and recovery.** There is no checked-in production deployment configuration, operational health endpoint, monitoring/alerting integration or tested backup-restore procedure. | Configure HTTPS, the public origin, secure cookies, restricted MongoDB credentials, backups and a tested restore, health monitoring, logs, availability alerts and rollback. |
| P0 | **Privacy and operational obligations.** The repo has no visible privacy notice, data retention process, account deletion flow or service terms. | Define what personal data is collected, why, retention and deletion handling, and contact information for users. Obtain local review of privacy, transport and service obligations appropriate to the intended launch in Telangana. |
| P1 | **Unbounded application-state read.** `lib/server/app-data.ts` fetches every future ride and the signed-in user's complete ride/booking history on navigation and periodic refresh. An anonymous visitor can also trigger the public listing query. | Move ride discovery and paginated history to bounded server queries, select the needed fields, measure query latency and response size with representative data, then load-test the pilot's expected peak traffic. |
| P1 | **Date-only booking eligibility.** `lib/server/bookings.ts` uses the ride date for booking, cancellation and completion checks. Same-day requests can be accepted after pickup, and a driver can complete a ride before it starts. Past pending requests have no automatic expiration. | Enforce pickup and completion cutoffs in IST and define an expiry policy for unresolved requests. Verify these boundaries before public signup. |
| P1 | **Notification durability.** `lib/server/activity.ts` records notifications and attempts push delivery after requests. Failed deliveries and notification write failures have no persistent retry queue. | Track failed sends and provide retryable delivery for operationally important alerts. Test actual delivery on the supported browsers and installed iOS PWA. |
| P1 | **Browser security headers.** The local production response has no explicit CSP, anti-framing, content-type, or referrer policy headers. The hosting layer may supply them. | Set and verify appropriate headers on the deployed origin, including a CSP compatible with Next.js and the PWA. |
| P1 | **Automated UI coverage.** The committed suite covers API integration and browser hydration across the application's routes, including My Trips navigation and booking tabs. | Extend browser regression coverage to full signup/login, ride publication, booking approval, cancellation and history workflows. Run the browser and backend suites in CI. |
| P2 | **Missing-page HTTP status.** Unknown URLs show the app's page-not-found screen and return HTTP 200. | Return HTTP 404 for unknown routes before making the site publicly indexable. |

## Deployment configuration

- Set `MONGODB_URI` and `MONGODB_DATABASE` through the hosting platform's secret/configuration management. Use distinct databases and credentials for staging and production.
- Set `WAYFARE_ORIGIN` to the final HTTPS origin and `WAYFARE_SECURE_COOKIES=true`.
- Set `WAYFARE_VAPID_SUBJECT` to a real public contact email or HTTPS URL.
- Ensure the host uses a supported Node.js runtime compatible with the project's installed Next.js and MongoDB driver versions, and can persistently connect to MongoDB.
- Run a staging build, backend suite, realistic browser tests and a backup restore. Verify auth cookies, contact visibility, concurrent seat approvals, notification permissions and push delivery on that deployment.
- Launch the supervised pilot with an identified support owner and a documented response to cancellations, disputes and safety reports. Review reliability and support incidents before widening access.

## V1 scope

The existing search, offer, request, approval, trip history, alerts and messaging functionality is a reasonable product scope for a first carpool release. Live GPS tracking, payment processing and native mobile apps can be scoped separately if the product later needs them.

## References

- [Next.js self-hosting guidance](https://nextjs.org/docs/app/guides/self-hosting)
- [OWASP Authentication Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/Authentication_Cheat_Sheet.html)
- [OWASP REST Security Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/REST_Security_Cheat_Sheet.html)
- [MeitY Digital Personal Data Protection Rules and enforcement timeline](https://www.meity.gov.in/documents/act-and-policies/enforcement-timeline-for-the-dpdp-act-2025-gDOxUjMtQWa)
- [MoRTH Motor Vehicle Aggregator Guidelines, 2025](https://morth.nic.in/sites/default/files/circulars_document/MV-Aggregators-Guidelines-2025%20-%20English%20and%20Hindi.pdf)
