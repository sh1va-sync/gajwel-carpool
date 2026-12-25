import "server-only";
import {
  MongoClient,
  MongoParseError,
  MongoServerError,
  MongoServerSelectionError,
  type Db,
} from "mongodb";
import type { Currency, Recurrence, Stop, TripStatus } from "../types";

export interface UserDocument {
  _id: string;
  name: string;
  email: string;
  phone: string;
  passwordHash: string;
  notifications: boolean;
  createdAt: Date;
}

export interface SessionDocument {
  _id: string;
  userId: string;
  expiresAt: Date;
}

export interface BookingDocument {
  id: string;
  passengerId: string;
  pickup: number;
  dropoff: number;
  seats: number;
  note: string;
  status: TripStatus;
  createdAt: Date;
  updatedAt: Date;
  events: { status: TripStatus; actorId: string; at: Date }[];
}

export interface RideDocument {
  _id: string;
  driverId: string;
  from: string;
  to: string;
  date: string;
  stops: Stop[];
  vehicle: string;
  model: string;
  color: string;
  plate: string;
  phone: string;
  note: string;
  capacity: number;
  availableSeats: number;
  priceCents: number;
  currency?: Currency;
  seriesId?: string;
  recurrence?: Recurrence;
  cancelledAt?: Date;
  createdAt: Date;
  bookings: BookingDocument[];
}

export interface MessageDocument {
  _id: string;
  rideId: string;
  bookingId: string;
  senderId: string;
  body: string;
  createdAt: Date;
}
export interface ReviewDocument {
  _id: string;
  rideId: string;
  bookingId: string;
  authorId: string;
  targetId: string;
  targetRole: "driver" | "passenger";
  rating: number;
  comment: string;
  createdAt: Date;
}
export interface NotificationDocument {
  _id: string;
  userId: string;
  kind: "booking" | "message" | "review";
  title: string;
  body: string;
  url: string;
  createdAt: Date;
  readAt?: Date;
}
export interface PushDocument {
  _id: string;
  userId: string;
  endpoint: string;
  keys: { p256dh: string; auth: string };
  createdAt: Date;
}
interface PushConfigDocument {
  _id: string;
  publicKey: string;
  privateKey: string;
}

interface ThrottleDocument {
  _id: string;
  count: number;
  expiresAt: Date;
}

export class DatabaseUnavailable extends Error {}

const cache = globalThis as typeof globalThis & {
  wayfareMongo?: {
    uri: string;
    name: string;
    schema: number;
    promise: Promise<Db>;
  };
};

function databaseErrorMessage(error: unknown) {
  const fallback = "Could not connect to MongoDB. Check the connection configuration.";
  if (process.env.NODE_ENV !== "development") return fallback;

  if (error instanceof MongoParseError) {
    return "The MongoDB connection string is invalid. Check MONGODB_URI in .env.local.";
  }
  if (error instanceof MongoServerError && error.code === 18) {
    return "MongoDB authentication failed. Check the database username and password.";
  }
  if (error instanceof MongoServerError && error.code === 13) {
    return "MongoDB denied access. Check that your database user has read and write permissions.";
  }
  if (error instanceof MongoServerSelectionError) {
    const servers = error.reason?.servers.values() ?? [];
    for (const server of servers) {
      const cause = server.error?.cause;
      if (cause && "code" in cause && typeof cause.code === "string" &&
          /^(ERR_SSL_|ERR_TLS_)/.test(cause.code)) {
        return "MongoDB TLS connection failed. Check that your Atlas cluster is running and your current IP address is permitted in Network Access.";
      }
    }
    return "MongoDB is unreachable. Check that your cluster or local database is running and your network allows the connection.";
  }
  if (error instanceof Error && "syscall" in error &&
      (error.syscall === "querySrv" || error.syscall === "queryTxt")) {
    return "MongoDB's DNS lookup failed. Check your network connection and Atlas connection string.";
  }
  return fallback;
}

async function connect(uri: string, name: string) {
  let client: MongoClient | undefined;
  try {
    client = new MongoClient(uri, {
      serverSelectionTimeoutMS: 8000,
      maxPoolSize: 10,
      writeConcern: { w: "majority" },
    });
    await client.connect();
    const db = client.db(name);
    await Promise.all([
      db.collection("users").createIndex({ email: 1 }, { unique: true }),
      db
        .collection("sessions")
        .createIndex({ expiresAt: 1 }, { expireAfterSeconds: 0 }),
      db
        .collection("auth_throttles")
        .createIndex({ expiresAt: 1 }, { expireAfterSeconds: 0 }),
      db.collection("rides").createIndex({ date: 1 }),
      db.collection("rides").createIndex({ driverId: 1, date: 1 }),
      db.collection("rides").createIndex({ "bookings.passengerId": 1 }),
      db.collection("rides").createIndex({ seriesId: 1, date: 1 }),
      db
        .collection("messages")
        .createIndex({ rideId: 1, bookingId: 1, createdAt: -1 }),
      db
        .collection("reviews")
        .createIndex({ targetId: 1, targetRole: 1, createdAt: -1 }),
      db
        .collection("reviews")
        .createIndex({ bookingId: 1, authorId: 1 }, { unique: true }),
      db.collection("notifications").createIndex({ userId: 1, createdAt: -1 }),
      db.collection("push_subscriptions").createIndex({ userId: 1 }),
    ]);
    return db;
  } catch (error) {
    await client?.close().catch(() => undefined);
    const message = databaseErrorMessage(error);
    // Log a safe diagnostic without including database hosts or credentials.
    console.error("Wayfare MongoDB connection failed:", message);
    throw new DatabaseUnavailable(message);
  }
}

export async function collections() {
  const uri = process.env.MONGODB_URI;
  const name = process.env.MONGODB_DATABASE || "gajwel_carpool";
  if (!uri)
    throw new DatabaseUnavailable(
      "MongoDB is not configured. Add MONGODB_URI to .env.local and restart the server.",
    );
  if (
    !cache.wayfareMongo ||
    cache.wayfareMongo.uri !== uri ||
    cache.wayfareMongo.name !== name ||
    cache.wayfareMongo.schema !== 2
  ) {
    const promise = connect(uri, name);
    cache.wayfareMongo = { uri, name, schema: 2, promise };
    promise.catch(() => {
      if (cache.wayfareMongo?.promise === promise) delete cache.wayfareMongo;
    });
  }
  const db = await cache.wayfareMongo.promise;
  return {
    users: db.collection<UserDocument>("users"),
    sessions: db.collection<SessionDocument>("sessions"),
    rides: db.collection<RideDocument>("rides"),
    throttles: db.collection<ThrottleDocument>("auth_throttles"),
    messages: db.collection<MessageDocument>("messages"),
    reviews: db.collection<ReviewDocument>("reviews"),
    activity: db.collection<NotificationDocument>("notifications"),
    subscriptions: db.collection<PushDocument>("push_subscriptions"),
    pushConfig: db.collection<PushConfigDocument>("push_config"),
  };
}
