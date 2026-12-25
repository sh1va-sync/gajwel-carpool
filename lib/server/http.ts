import { NextRequest, NextResponse } from "next/server";
import { DatabaseUnavailable } from "./db";

export class ApiError extends Error {
  constructor(
    public status: number,
    message: string,
  ) {
    super(message);
  }
}

export function json(data: unknown, status = 200) {
  return NextResponse.json(data, {
    status,
    headers: { "Cache-Control": "no-store" },
  });
}

type Handler = (request: NextRequest) => Promise<NextResponse>;

export function requestOrigin(request: NextRequest) {
  const url = new URL(request.url);
  const host = request.headers.get("host") || url.host;
  // Next's internal URL can normalize a loopback host to localhost. The Host
  // header identifies the actual destination of a browser's request.
  return (
    process.env.WAYFARE_ORIGIN || new URL(`${url.protocol}//${host}`).origin
  );
}

export function endpoint(handler: Handler): Handler {
  return async (request) => {
    try {
      if (request.method !== "GET") {
        const origin = request.headers.get("origin");
        if (
          request.headers.get("sec-fetch-site") === "cross-site" ||
          (origin && origin !== requestOrigin(request))
        ) {
          throw new ApiError(403, "Request origin is not allowed.");
        }
      }
      return await handler(request);
    } catch (error) {
      if (error instanceof ApiError)
        return json({ error: error.message }, error.status);
      if (error instanceof DatabaseUnavailable)
        return json({ error: error.message }, 503);
      // Do not log connection strings, passwords, cookie values or user documents.
      console.error(
        "Wayfare API request failed",
        error instanceof Error ? error.name : "Unknown error",
      );
      return json(
        {
          error:
            "The server could not complete your request. Please try again.",
        },
        500,
      );
    }
  };
}

export async function body(
  request: NextRequest,
): Promise<Record<string, unknown>> {
  if (!request.headers.get("content-type")?.startsWith("application/json")) {
    throw new ApiError(415, "Send a JSON request body.");
  }
  if (Number(request.headers.get("content-length")) > 32_768) {
    throw new ApiError(413, "Request is too large.");
  }
  const text = await request.text();
  if (text.length > 32_768) throw new ApiError(413, "Request is too large.");
  try {
    const value: unknown = JSON.parse(text);
    if (!value || typeof value !== "object" || Array.isArray(value))
      throw new Error();
    return value as Record<string, unknown>;
  } catch {
    throw new ApiError(400, "Invalid JSON body.");
  }
}

export function text(
  value: unknown,
  label: string,
  max: number,
  required = true,
) {
  if (
    typeof value !== "string" ||
    value.length > max ||
    (required && !value.trim())
  ) {
    throw new ApiError(400, `Enter a valid ${label}.`);
  }
  return value.trim();
}

export function integer(
  value: unknown,
  label: string,
  min: number,
  max: number,
) {
  if (
    typeof value !== "number" ||
    !Number.isInteger(value) ||
    value < min ||
    value > max
  ) {
    throw new ApiError(400, `Enter a valid ${label}.`);
  }
  return value;
}

export function phone(value: unknown, required = false) {
  const number = text(value, "phone number", 32, required);
  if (
    number &&
    (!/^[+\d\s().-]+$/.test(number) ||
      number.replace(/\D/g, "").length < 7 ||
      number.replace(/\D/g, "").length > 15)
  ) {
    throw new ApiError(400, "Enter a valid phone number.");
  }
  const digits = number.replace(/\D/g, "");
  return !number.startsWith("+") && /^[6-9]\d{9}$/.test(digits)
    ? `+91${digits}`
    : number;
}
