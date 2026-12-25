import { createHash } from "node:crypto";
import { notify } from "./activity";
import { collections, type UserDocument } from "./db";
import { ApiError, text } from "./http";

import { bookingAccess } from "./booking-access";
const hash = (value: string) => createHash("sha256").update(value).digest("hex");

export async function getConversation(
  user: UserDocument,
  rideId: string,
  bookingId: string,
) {
  const { ride, booking, otherId } = await bookingAccess(
    user._id,
    rideId,
    bookingId,
  );
  const { messages, users } = await collections();
  const [documents, other] = await Promise.all([
    messages
      .find({ rideId, bookingId })
      .sort({ createdAt: -1, _id: -1 })
      .limit(100)
      .toArray(),
    users.findOne({ _id: otherId }, { projection: { name: 1 } }),
  ]);
  return {
    title: other?.name || "Gajwel-MindSpace carpool member",
    canSend:
      !ride.cancelledAt && ["Pending", "Approved"].includes(booking.status),
    messages: documents
      .reverse()
      .map((message) => ({
        id: message._id,
        body: message.body,
        isMine: message.senderId === user._id,
        author:
          message.senderId === user._id
            ? user.name
            : other?.name || "Gajwel-MindSpace carpool member",
        createdAt: message.createdAt.toISOString(),
      })),
  };
}

export async function sendMessage(
  user: UserDocument,
  input: Record<string, unknown>,
) {
  const rideId = text(input.rideId, "ride ID", 64);
  const bookingId = text(input.bookingId, "booking ID", 64);
  const clientId = text(input.clientId, "message ID", 64);
  const content = text(input.message, "message", 1000);
  const { ride, booking, otherId } = await bookingAccess(
    user._id,
    rideId,
    bookingId,
  );
  if (ride.cancelledAt || !["Pending", "Approved"].includes(booking.status))
    throw new ApiError(409, "This conversation is read-only.");
  const { messages } = await collections();
  const id = hash(`${user._id}:${rideId}:${bookingId}:${clientId}`);
  const result = await messages.updateOne(
    { _id: id },
    {
      $setOnInsert: {
        rideId,
        bookingId,
        senderId: user._id,
        body: content,
        createdAt: new Date(),
      },
    },
    { upsert: true },
  );
  if (result.upsertedCount)
    await notify(
      otherId,
      `message:${id}`,
      "message",
      "New message",
      `${user.name} sent you a message.`,
      `/messages/${rideId}/${bookingId}`,
    );
  return id;
}
