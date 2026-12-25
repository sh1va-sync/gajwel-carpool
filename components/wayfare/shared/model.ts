import {
  Bell,
  BriefcaseBusiness,
  Plus,
  Search,
  UserRound
} from "lucide-react";
import {
  today,
  type AppData,
  type Currency,
  type Profile,
  type Recurrence,
  type Trip
} from "../../../lib/types";

export type Draft = {
  from: string;
  to: string;
  stops: string[];
  date: string;
  departure: string;
  times: string[];
  vehicle: string;
  model: string;
  color: string;
  plate: string;
  seats: number;
  price: string;
  phone: string;
  note: string;
  recurrence?: Recurrence;
};

export const emptyProfile: Profile = {
  id: "",
  name: "",
  email: "",
  phone: "",
  notifications: true,
};

export const newDraft = (phone = "", date = today()): Draft => ({
  from: "",
  to: "",
  stops: [],
  date,
  departure: "07:30",
  times: ["07:30", "08:20"],
  vehicle: "Hatchback",
  model: "",
  color: "",
  plate: "",
  seats: 2,
  price: "",
  phone,
  note: "",
});

export const emptyData: AppData = {
  profile: null,
  rides: [],
  published: [],
  trips: [],
  incoming: [],
  activity: [],
};

export const nav = [
  { href: "/", label: "Find", icon: Search },
  { href: "/trips", label: "My Trips", icon: BriefcaseBusiness },
  { href: "/offer", label: "Offer", icon: Plus },
  { href: "/alerts", label: "Alerts", icon: Bell },
  { href: "/profile", label: "Profile", icon: UserRound },
];

export const formatDate = (date: string) =>
  new Date(`${date}T12:00:00Z`).toLocaleDateString("en-IN", {
    timeZone: "Asia/Kolkata",
    weekday: "short",
    month: "short",
    day: "numeric",
  });

export const currency = (n: number, denomination: Currency = "INR") =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: denomination,
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  }).format(n);

export const city = (value: string) => value.trim();

export const addDays = (date: string, count: number) => {
  const day = new Date(`${date}T00:00:00Z`);
  if (Number.isNaN(day.getTime())) return "";
  day.setUTCDate(day.getUTCDate() + count);
  return day.toISOString().slice(0, 10);
};

export const chatUrl = (trip: Trip) => `/messages/${trip.ride.id}/${trip.id}`;

export const reviewUrl = (trip: Trip) => `/rate/${trip.ride.id}/${trip.id}`;

export const minutes = (a: string, b: string) => {
  const parse = (t: string) => Number(t.slice(0, 2)) * 60 + Number(t.slice(3));
  return Math.max(0, parse(b) - parse(a));
};
