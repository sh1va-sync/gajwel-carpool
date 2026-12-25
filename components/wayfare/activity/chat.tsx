"use client";

import { controlClass } from "../shared/styles";

import { Send } from "lucide-react";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { api } from "../../../lib/client-api";
import { createClientId } from "../../../lib/client-id";
import type { Conversation } from "../../../lib/types";

import { formatTimestamp } from "../shared/format-timestamp";

export function Chat({
  rideId,
  bookingId,
}: {
  rideId: string;
  bookingId: string;
}) {
  const [conversation, setConversation] = useState<Conversation | null>(null);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [sending, setSending] = useState(false);
  const requestId = useRef("");
  const latest = useRef(0);
  const logRef = useRef<HTMLDivElement>(null);
  const atBottom = useRef(true);
  const path = `messages?rideId=${encodeURIComponent(rideId)}&bookingId=${encodeURIComponent(bookingId)}`;

  async function refresh() {
    const version = ++latest.current;
    try {
      const result = await api<Conversation>(path);
      if (version === latest.current) {
        setConversation(result);
        setError("");
      }
    } catch (err) {
      if (version === latest.current)
        setError(
          err instanceof Error ? err.message : "Could not load messages.",
        );
    }
  }

  useEffect(() => {
    setConversation(null);
    setMessage("");
    atBottom.current = true;
    requestId.current = "";
    void refresh();
    const interval = window.setInterval(() => {
      if (document.visibilityState === "visible") void refresh();
    }, 4000);
    return () => {
      latest.current++;
      window.clearInterval(interval);
    };
  }, [path]);
  const lastId = conversation?.messages.at(-1)?.id;
  useEffect(() => {
    const log = logRef.current;
    if (log && atBottom.current)
      log.scrollTo({
        top: log.scrollHeight,
        behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches
          ? "auto"
          : "smooth",
      });
  }, [lastId]);

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (sending || !message.trim() || !conversation?.canSend) return;
    setSending(true);
    setError("");
    atBottom.current = true;
    if (!requestId.current) requestId.current = createClientId();
    try {
      await api("messages", "POST", {
        rideId,
        bookingId,
        clientId: requestId.current,
        message,
      });
      setMessage("");
      requestId.current = "";
      await refresh();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Could not send the message.",
      );
    } finally {
      setSending(false);
    }
  }
  return (
    <>
      <div className="grid gap-2 py-1 text-pretty">
        <div className="text-xs font-semibold text-zinc-600">RIDE CONVERSATION</div>
        <h1>{conversation?.title || "Messages"}</h1>
        <p>Coordinate your pickup and journey.</p>
      </div>
      {error && (
        <div className="form-error" role="alert">
          {error}{" "}
          <button className="min-h-11 text-sm font-semibold text-zinc-800 underline decoration-zinc-400 underline-offset-4 hover:decoration-current" onClick={() => void refresh()}>
            Retry
          </button>
        </div>
      )}
      {!conversation ? (
        <div className="grid min-w-0 content-start gap-3 rounded-lg border border-zinc-300 bg-white p-4 sm:p-5 justify-items-start border-dashed py-6">
          <p>{error ? "Conversation unavailable." : "Loading messages…"}</p>
        </div>
      ) : (
        <>
          <div
            ref={logRef}
            className="grid max-h-[55dvh] min-h-40 content-start gap-3 overflow-y-auto rounded-lg border border-zinc-300 bg-white p-3"
            onScroll={() => {
              const log = logRef.current;
              if (log)
                atBottom.current =
                  log.scrollHeight - log.clientHeight - log.scrollTop < 70;
            }}
            role="log"
            aria-label="Conversation messages"
            aria-live="polite"
          >
            {!conversation.messages.length && (
              <p className="py-8 text-center text-sm text-zinc-600">
                Start the conversation with a pickup detail or a quick hello.
              </p>
            )}
            {conversation.messages.map((entry) => (
              <div
                key={entry.id}
                className={`grid w-fit max-w-[88%] gap-0.5 break-words rounded-lg px-3 py-2 text-sm ${entry.isMine ? "ml-auto bg-[#121b2b] text-white [&>small]:text-zinc-300!" : "bg-zinc-100 text-zinc-900"}`}
              >
                <strong>{entry.isMine ? "You" : entry.author}</strong>
                <p>{entry.body}</p>
                <small>{formatTimestamp(entry.createdAt)}</small>
              </div>
            ))}
          </div>
          {conversation.canSend ? (
            <form className="flex min-w-0 gap-2" onSubmit={submit}>
              <input
                className={controlClass}
                aria-label="Message"
                placeholder="Write a message…"
                value={message}
                maxLength={1000}
                onChange={(event) => {
                  if (!sending) {
                    setMessage(event.target.value);
                    requestId.current = "";
                  }
                }}
                disabled={sending}
              />
              <button
                type="submit"
                className="grid size-12 shrink-0 place-items-center rounded-md bg-[#121b2b] text-white hover:bg-slate-700"
                aria-label="Send message"
                disabled={sending || !message.trim()}
              >
                <Send size={19} />
              </button>
            </form>
          ) : (
            <div className="flex min-w-0 items-start gap-3 rounded-md border border-zinc-300 border-l-4 border-l-amber-500 bg-white px-3 py-3 text-sm leading-relaxed text-zinc-800 [&>svg]:mt-0.5 [&>svg]:shrink-0 [&_a]:font-semibold [&_a]:underline">This conversation is read-only.</div>
          )}
        </>
      )}
    </>
  );
}
