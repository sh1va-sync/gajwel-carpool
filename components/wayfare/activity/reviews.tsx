"use client";

import { Star } from "lucide-react";
import { useEffect, useState, type FormEvent } from "react";
import { api } from "../../../lib/client-api";
import type { PublicReview, Trip } from "../../../lib/types";

import { formatTimestamp } from "../shared/format-timestamp";
import { buttonClass, buttonVariants, controlClass } from "../shared/styles";

export function ReviewForm({
  trip,
  other,
  onComplete,
}: {
  trip: Trip;
  other: string;
  onComplete: () => void;
}) {
  const [rating, setRating] = useState(0);
  const [comment, setComment] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  async function submit(event: FormEvent) {
    event.preventDefault();
    if (!rating || saving) return;
    setSaving(true);
    setError("");
    try {
      await api("reviews", "POST", {
        rideId: trip.ride.id,
        bookingId: trip.id,
        rating,
        comment,
      });
      onComplete();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save review.");
    } finally {
      setSaving(false);
    }
  }
  return (
    <>
      <div className="grid gap-2 py-1 text-pretty">
        <h1>Rate your trip</h1>
        <p>Share your experience with {other}.</p>
      </div>
      {trip.reviewed || trip.status !== "Completed" ? (
        <div className="grid min-w-0 content-start gap-3 rounded-lg border border-zinc-300 bg-white p-4 sm:p-5 justify-items-start border-dashed py-6">
          <h2>{trip.reviewed ? "Review submitted" : "Trip not completed"}</h2>
          <p>
            {trip.reviewed
              ? "Thank you for sharing your experience."
              : "You can leave a review after the trip is completed."}
          </p>
        </div>
      ) : (
        <form className="grid min-w-0 content-start gap-3 rounded-lg border border-zinc-300 bg-white p-4 sm:p-5 gap-4" onSubmit={submit}>
          <h2>How was your journey?</h2>
          <div
            className="flex flex-wrap gap-1 [&>button]:grid [&>button]:size-11 [&>button]:place-items-center [&>button]:rounded-md [&>button:hover]:bg-zinc-100"
            role="group"
            aria-label="Rate from one to five stars"
          >
            {[1, 2, 3, 4, 5].map((value) => (
              <button
                type="button"
                key={value}
                className={value <= rating ? "text-amber-700" : "text-zinc-500"}
                onClick={() => setRating(value)}
                aria-label={`${value} ${value === 1 ? "star" : "stars"}`}
                aria-pressed={rating === value}
              >
                <Star
                  size={30}
                  fill={value <= rating ? "currentColor" : "none"}
                />
              </button>
            ))}
          </div>
          <small>
            {rating
              ? ["", "Very poor", "Poor", "Good", "Very good", "Excellent"][
              rating
              ]
              : "Select a rating"}
          </small>
          <label className="grid min-w-0 self-start gap-1.5">
            <span>Review · optional</span>
            <textarea
              className={controlClass}
              rows={4}
              value={comment}
              maxLength={500}
              onChange={(e) => setComment(e.target.value)}
              placeholder="What was your experience?"
            />
          </label>
          {error && (
            <div className="form-error" role="alert">
              {error}
            </div>
          )}
          <button
            type="submit"
            className={`${buttonClass} ${buttonVariants.primary}`}
            disabled={!rating || saving}
          >
            {saving ? "Submitting…" : "Submit review"}
          </button>
        </form>
      )}
    </>
  );
}

export function DriverReviews({ rideId }: { rideId: string }) {
  const [reviews, setReviews] = useState<PublicReview[] | null>(null);
  useEffect(() => {
    let active = true;
    setReviews(null);
    void api<PublicReview[]>(`reviews?rideId=${encodeURIComponent(rideId)}`)
      .then((result) => {
        if (active) setReviews(result);
      })
      .catch(() => {
        if (active) setReviews([]);
      });
    return () => {
      active = false;
    };
  }, [rideId]);
  return (
    <section className="grid min-w-0 content-start gap-3 rounded-lg border border-zinc-300 bg-white p-4 sm:p-5">
      <h2>Driver reviews</h2>
      {reviews === null ? (
        <small>Loading reviews…</small>
      ) : !reviews.length ? (
        <small>No reviews yet.</small>
      ) : (
        reviews.map((review) => (
          <div className="grid gap-1 border-t border-zinc-200 pt-3" key={review.id}>
            <div className="flex min-w-0 items-center justify-between gap-2">
              <strong>{review.author}</strong>
              <span className="inline-flex items-center gap-1 text-xs font-semibold text-zinc-700 [&>svg]:text-amber-700">
                <Star size={15} fill="currentColor" />
                {review.rating}.0
              </span>
            </div>
            <p>{review.comment || "Completed trip"}</p>
            <small>{formatTimestamp(review.createdAt)}</small>
          </div>
        ))
      )}
    </section>
  );
}
