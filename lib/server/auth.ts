import {
  createHash,
  randomBytes,
  randomUUID,
  scrypt,
  timingSafeEqual,
} from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { MongoServerError } from "mongodb";
import type { Profile } from "../types";
import { collections, type UserDocument } from "./db";
import { ApiError, phone, requestOrigin, text } from "./http";

const cookieName = "wayfare_session";
const sessionLifetime = 14 * 24 * 60 * 60;
const windowMs = 15 * 60 * 1000;
const hash = (value: string) =>
  createHash("sha256").update(value).digest("hex");

function derive(password: string, salt: string) {
  return new Promise<Buffer>((resolve, reject) => {
    scrypt(
      password,
      salt,
      64,
      { N: 32768, r: 8, p: 3, maxmem: 64 * 1024 * 1024 },
      (error, key) => {
        if (error) reject(error);
        else resolve(key);
      },
    );
  });
}

async function passwordHash(password: string) {
  const salt = randomBytes(16).toString("hex");
  const key = await derive(password, salt);
  return `scrypt-v1:${salt}:${key.toString("hex")}`;
}

async function verifyPassword(password: string, stored?: string) {
  const [version, salt, digest] = (stored || "").split(":");
  const valid =
    version === "scrypt-v1" &&
    /^[a-f0-9]{32}$/.test(salt || "") &&
    /^[a-f0-9]{128}$/.test(digest || "");
  const actual = await derive(
    password,
    valid ? salt : "00000000000000000000000000000000",
  );
  const expected = valid ? Buffer.from(digest, "hex") : Buffer.alloc(64);
  return timingSafeEqual(actual, expected) && valid;
}

function normalizeEmail(value: unknown) {
  const email = text(value, "email address", 254).toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))
    throw new ApiError(400, "Enter a valid email address.");
  return email;
}

function passwordInput(value: unknown, signup = false) {
  if (
    typeof value !== "string" ||
    value.length > 128 ||
    value.length < (signup ? 12 : 1)
  ) {
    throw new ApiError(
      400,
      signup
        ? "Use a password between 12 and 128 characters."
        : "Enter your password.",
    );
  }
  return value;
}

async function throttle(key: string, max: number) {
  const { throttles } = await collections();
  const slot = Math.floor(Date.now() / windowMs);
  const id = hash(`${key}:${slot}`);
  const result = await throttles.findOneAndUpdate(
    { _id: id },
    {
      $inc: { count: 1 },
      $setOnInsert: { expiresAt: new Date((slot + 2) * windowMs) },
    },
    { upsert: true, returnDocument: "after" },
  );
  if (!result || result.count > max)
    throw new ApiError(
      429,
      "Too many attempts. Please try again in a few minutes.",
    );
}

export function publicProfile(user: UserDocument): Profile {
  return {
    id: user._id,
    name: user.name,
    email: user.email,
    phone: user.phone,
    notifications: user.notifications,
  };
}

export async function signup(input: Record<string, unknown>) {
  const email = normalizeEmail(input.email);
  const name = text(input.name, "name", 100);
  const contact = phone(input.phone ?? "");
  const password = passwordInput(input.password, true);
  await throttle("signup", 60);
  await throttle(`signup:${email}`, 5);
  const { users } = await collections();
  const user: UserDocument = {
    _id: randomUUID(),
    name,
    email,
    phone: contact,
    passwordHash: await passwordHash(password),
    notifications: true,
    createdAt: new Date(),
  };
  try {
    await users.insertOne(user);
  } catch (error) {
    if (error instanceof MongoServerError && error.code === 11000)
      throw new ApiError(409, "An account with this email already exists.");
    throw error;
  }
  return user;
}

export async function login(input: Record<string, unknown>) {
  const email = normalizeEmail(input.email);
  const password = passwordInput(input.password);
  await throttle("login", 300);
  await throttle(`login:${email}`, 12);
  const { users } = await collections();
  const user = await users.findOne({ email });
  const matches = await verifyPassword(password, user?.passwordHash);
  if (!user || !matches)
    throw new ApiError(401, "Incorrect email or password.");
  return user;
}

function sessionId(request: NextRequest) {
  const token = request.cookies.get(cookieName)?.value;
  return token && /^[a-f0-9]{64}$/.test(token) ? hash(token) : null;
}

function cookieOptions(request: NextRequest) {
  const url = new URL(requestOrigin(request));
  const loopback = ["localhost", "127.0.0.1", "[::1]"].includes(url.hostname);
  return {
    httpOnly: true,
    sameSite: "lax" as const,
    secure:
      process.env.WAYFARE_SECURE_COOKIES === "true" ||
      url.protocol === "https:" ||
      (process.env.NODE_ENV === "production" && !loopback),
    path: "/",
  };
}

export async function startSession(
  request: NextRequest,
  response: NextResponse,
  userId: string,
) {
  const token = randomBytes(32).toString("hex");
  const { sessions } = await collections();
  await sessions.insertOne({
    _id: hash(token),
    userId,
    expiresAt: new Date(Date.now() + sessionLifetime * 1000),
  });
  const previous = sessionId(request);
  if (previous) await sessions.deleteOne({ _id: previous });
  response.cookies.set(cookieName, token, {
    ...cookieOptions(request),
    maxAge: sessionLifetime,
  });
  return response;
}

export async function endSession(request: NextRequest, response: NextResponse) {
  const id = sessionId(request);
  if (id) {
    const { sessions } = await collections();
    await sessions.deleteOne({ _id: id });
  }
  response.cookies.set(cookieName, "", {
    ...cookieOptions(request),
    maxAge: 0,
  });
  return response;
}

export async function currentUser(request: NextRequest) {
  const id = sessionId(request);
  if (!id) return null;
  const { sessions, users } = await collections();
  const session = await sessions.findOne({
    _id: id,
    expiresAt: { $gt: new Date() },
  });
  return session ? users.findOne({ _id: session.userId }) : null;
}

export async function requireUser(request: NextRequest) {
  const user = await currentUser(request);
  if (!user) throw new ApiError(401, "Log in to continue.");
  return user;
}
