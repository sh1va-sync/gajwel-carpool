import {
  Circle,
  Info,
  MapPin,
  Minus,
  Plus,
  Repeat,
  Route,
  Star
} from "lucide-react";
import Link from "next/link";
import {
  type ReactNode
} from "react";
import { type RideMatch } from "../../../lib/matching";
import {
  type Stop
} from "../../../lib/types";
import { buttonClass, buttonVariants, panelClass } from "./styles";
import { currency, formatDate, minutes } from "./model";

export function Logo() {
  return (
    <Link href="/" className="inline-flex min-w-0 items-center gap-2.5 text-white" aria-label="Gajwel-MindSpace carpool home">
      <span className="grid size-9 shrink-0 place-items-center rounded-md bg-amber-400 text-[#121b2b]">
        <Route size={21} />
      </span>
      <span className="grid leading-tight">
        <strong className="text-sm font-semibold">Gajwel-MindSpace</strong>
        <span className="text-xs text-zinc-300">Carpool</span>
      </span>
    </Link>
  );
}

export function Card({
  children,
  className = "",
  horizontal = false,
}: {
  children: ReactNode;
  className?: string;
  horizontal?: boolean;
}) {
  return <section className={`${panelClass} ${horizontal ? "flex items-center" : "grid content-start"} gap-3 ${className}`}>{children}</section>;
}

export function Button({
  children,
  onClick,
  variant = "primary",
  type = "button",
  disabled = false,
}: {
  children: ReactNode;
  onClick?: () => void;
  variant?: "primary" | "outline" | "soft" | "danger" | "teal";
  type?: "button" | "submit";
  disabled?: boolean;
}) {
  return (
    <button
      type={type}
      className={`${buttonClass} ${buttonVariants[variant]}`}
      onClick={onClick}
      disabled={disabled}
    >
      {children}
    </button>
  );
}

const badgeTones = {
  mint: "border-zinc-300 bg-zinc-100 text-zinc-800",
  amber: "border-amber-500 bg-white text-amber-900",
  red: "border-red-700 bg-white text-red-800",
};

export function Badge({
  children,
  tone = "mint",
}: {
  children: ReactNode;
  tone?: keyof typeof badgeTones;
}) {
  return <span className={`inline-flex w-fit shrink-0 items-center rounded-sm border px-1.5 py-0.5 text-xs font-semibold ${badgeTones[tone]}`}>{children}</span>;
}

export function Notice({
  children,
  icon: Icon = Info,
}: {
  children: ReactNode;
  icon?: typeof Info;
}) {
  return (
    <div className="flex min-w-0 items-start gap-3 rounded-md border border-zinc-300 border-l-4 border-l-amber-500 bg-white px-3 py-3 text-sm leading-relaxed text-zinc-800 [&>svg]:mt-0.5 [&>svg]:shrink-0 [&_a]:font-semibold [&_a]:underline">
      <Icon size={18} />
      <div>{children}</div>
    </div>
  );
}

export function Counter({
  value,
  min = 1,
  max = 6,
  onChange,
}: {
  value: number;
  min?: number;
  max?: number;
  onChange: (v: number) => void;
}) {
  return (
    <div className="flex shrink-0 items-center gap-2 rounded-md border border-zinc-300 bg-white p-0.5 [&>button]:grid [&>button]:size-11 [&>button]:place-items-center [&>button:hover]:bg-zinc-100 [&>strong]:min-w-6 [&>strong]:text-center">
      <button
        aria-label="Decrease seats"
        disabled={value <= min}
        onClick={() => onChange(value - 1)}
      >
        <Minus size={16} />
      </button>
      <strong aria-live="polite" aria-atomic="true">
        <span key={value} className="tabular-nums">
          {value}
        </span>
      </strong>
      <button
        aria-label="Increase seats"
        disabled={value >= max}
        onClick={() => onChange(value + 1)}
      >
        <Plus size={16} />
      </button>
    </div>
  );
}

export function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <label className="grid min-w-0 self-start gap-1.5">
      <span className="text-sm font-semibold">{label}</span>
      {children}
    </label>
  );
}

export function Heading({
  eyebrow,
  title,
  description,
}: {
  eyebrow?: string;
  title: string;
  description?: string;
}) {
  return (
    <div className="grid gap-2 py-1 text-pretty">
      {eyebrow && <div className="text-xs font-semibold text-zinc-600">{eyebrow}</div>}
      <h1>{title}</h1>
      {description && <p>{description}</p>}
    </div>
  );
}

export function Segments({
  items,
  value,
  onChange,
}: {
  items: string[];
  value: string;
  onChange: (v: string) => void;
}) {
  return (
    <div
      className="flex flex-wrap gap-1 rounded-md border border-zinc-300 bg-white p-1"
      role="group"
    >
      {items.map((item) => (
        <button
          key={item}
          className="min-h-11 flex-1 rounded-sm px-2 text-sm font-semibold whitespace-nowrap hover:bg-zinc-100 aria-pressed:bg-[#121b2b] aria-pressed:text-white"
          onClick={() => onChange(item)}
          aria-pressed={value === item}
        >
          {item}
        </button>
      ))}
    </div>
  );
}

export function StopList({
  stops,
  pickup,
  dropoff,
}: {
  stops: Stop[];
  pickup?: number;
  dropoff?: number;
}) {
  return (
    <div className="grid gap-1">
      {stops.map((stop, i) => (
        <div
          className={`grid grid-cols-[1.5rem_minmax(0,1fr)_auto] items-start gap-2 rounded-md px-2 py-2 text-sm ${i === pickup || i === dropoff ? "bg-zinc-100" : ""}`}
          key={`${stop.name}-${i}`}
        >
          <span className="grid size-6 place-items-center rounded-full bg-[#121b2b] text-amber-400">
            {i === stops.length - 1 ? (
              <MapPin size={15} />
            ) : (
              <Circle size={9} />
            )}
          </span>
          <div>
            <strong>{stop.name}</strong>
            <small>
              {i === pickup
                ? "GET IN"
                : i === dropoff
                  ? "GET OUT"
                  : `${stop.city} · ${i === 0 ? "Start" : i === stops.length - 1 ? "Destination" : `Stop ${i}`}`}
            </small>
          </div>
          <time>{stop.time}</time>
        </div>
      ))}
    </div>
  );
}

export function RideCard({ match }: { match: RideMatch }) {
  const { ride, pickup, dropoff } = match;
  const start = ride.stops[pickup];
  const end = ride.stops[dropoff];
  return (
    <Link
      href={`/ride/${ride.id}/${pickup}/${dropoff}`}
      className={`${panelClass} grid content-start gap-3 hover:border-zinc-700`}
    >
      <div className="flex min-w-0 items-start justify-between gap-2 [&_h2]:text-xl [&_h2]:tabular-nums [&_h2>span]:text-zinc-500">
        <div>
          <h2>
            {start.time} <span>→</span> {end.time}
          </h2>
          <small>
            {formatDate(ride.date)} · {minutes(start.time, end.time)} min
          </small>
        </div>
        <div className="grid shrink-0 text-right [&>strong]:text-xl [&>strong]:tabular-nums">
          <strong>{currency(ride.price, ride.currency)}</strong>
          <small>per seat</small>
        </div>
      </div>
      <div className="flex items-start gap-2 text-sm [&>svg]:mt-0.5 [&>svg]:shrink-0 [&>strong]:min-w-0">
        <MapPin size={15} />
        <strong>
          {start.name} → {end.name}
        </strong>
      </div>
      {(pickup > 0 || dropoff < ride.stops.length - 1) && (
        <small className="flex items-center gap-1.5 text-zinc-600">
          <MapPin size={14} /> Matches stops along the route
        </small>
      )}
      {ride.seriesId && (
        <small className="flex items-center gap-1.5 text-zinc-600">
          <Repeat size={14} /> Recurring ride
        </small>
      )}
      <div className="flex min-w-0 items-center justify-between gap-2 border-t border-zinc-200 pt-3">
        <div className="flex min-w-0 items-center gap-2.5">
          <span className="grid size-9 shrink-0 place-items-center rounded-md bg-zinc-200 text-xs font-bold text-zinc-800" aria-hidden="true">
            {ride.driver
              .trim()
              .split(/\s+/)
              .slice(0, 2)
              .map((word) => word[0])
              .join("")
              .toUpperCase() || "W"}
          </span>
          <div className="grid min-w-0 break-words text-sm">
            <strong>{ride.driver}</strong>
            <small>{ride.car}</small>
            {ride.rating && (
              <small className="inline-flex items-center gap-1 text-xs font-semibold text-zinc-700 [&>svg]:text-amber-700">
                <Star size={13} fill="currentColor" />{" "}
                {ride.rating.average.toFixed(1)} ({ride.rating.count})
              </small>
            )}
          </div>
        </div>
        <Badge>
          {ride.seats} {ride.seats === 1 ? "seat" : "seats"} left
        </Badge>
      </div>
    </Link>
  );
}
