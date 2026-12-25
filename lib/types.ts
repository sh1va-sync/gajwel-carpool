export type Stop = { name: string; city: string; time: string };
export type Currency = "INR" | "USD";
export type Recurrence = { days: number[]; until: string };
export type RatingSummary = { average: number; count: number };
export type PublicReview = {
  id: string;
  author: string;
  rating: number;
  comment: string;
  createdAt: string;
};

export type Ride = {
  id: string;
  from: string;
  to: string;
  date: string;
  driver: string;
  car: string;
  seats: number;
  price: number;
  currency?: Currency;
  seriesId?: string;
  recurrence?: Recurrence;
  cancelled?: boolean;
  rating?: RatingSummary;
  stops: Stop[];
  note: string;
  isOwn: boolean;
  phone?: string;
  plate?: string;
};

export type TripStatus =
  "Pending" | "Approved" | "Rejected" | "Completed" | "Cancelled";

export type Trip = {
  id: string;
  ride: Ride;
  passengerName: string;
  pickup: number;
  dropoff: number;
  seats: number;
  note: string;
  status: TripStatus;
  updatedAt: string;
  reviewed?: boolean;
};

export type Profile = {
  id: string;
  name: string;
  email: string;
  phone: string;
  notifications: boolean;
  rating?: RatingSummary;
};

export type Activity = {
  id: string;
  kind: "booking" | "message" | "review";
  title: string;
  body: string;
  url: string;
  createdAt: string;
  read: boolean;
};
export type ChatMessage = {
  id: string;
  body: string;
  author: string;
  isMine: boolean;
  createdAt: string;
};
export type Conversation = {
  title: string;
  messages: ChatMessage[];
  canSend: boolean;
};

export type AppData = {
  profile: Profile | null;
  rides: Ride[];
  published: Ride[];
  trips: Trip[];
  incoming: Trip[];
  activity?: Activity[];
};

export const today = (now = new Date()) => {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Kolkata",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(now);
  const part = (type: string) =>
    parts.find((entry) => entry.type === type)?.value;
  return `${part("year")}-${part("month")}-${part("day")}`;
};
