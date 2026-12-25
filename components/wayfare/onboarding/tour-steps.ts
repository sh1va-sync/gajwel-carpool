export const tourSteps = [
  {
    path: "/",
    target: "tour-search-route",
    title: "Start with your route",
    text: "Enter where you want to get in and out. Then choose your date and seats, and tap Search rides.",
  },
  {
    path: "/",
    target: "ride-results-heading",
    title: "Pick a ride and request a seat",
    text: "Open a ride to check stops, times, and price. Use Request seat to send your pickup and seat count to the driver.",
  },
  {
    path: "/trips",
    target: "tour-trip-status",
    title: "Check your booking",
    text: "Pending requests are waiting for the driver. When a trip moves to Approved, your seat is confirmed.",
  },
  {
    path: "/offer",
    target: "tour-offer-route",
    title: "Share a ride you’re driving",
    text: "Add your route and pickup stops here. Continue to set your schedule, vehicle, seats, and price before publishing.",
  },
  {
    path: "/alerts",
    target: "tour-alerts",
    title: "See what’s changed",
    text: "Alerts shows booking responses and other updates. Open an alert to go to the relevant trip or request.",
  },
  {
    path: "/profile",
    target: "tour-my-rides",
    title: "Manage your offered rides",
    text: "Open My rides to review passenger requests. Messages and Settings are also available from your profile.",
  },
] as const;
