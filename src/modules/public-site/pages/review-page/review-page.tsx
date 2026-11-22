import { useState, type FormEvent } from "react";
import * as reviewsApi from "../../../../apis/reviews-api";
import { ApiError } from "../../../../apis/api-client";
import { StarRating } from "../../../../shared/components/star-rating/star-rating";
import { isValidPhone, PHONE_ERROR_MESSAGE } from "../../../../shared/lib/phone";
import logo from "../../../../assets/logo.png";

const inputClasses =
  "mt-1 w-full rounded-md border border-border bg-surface px-3 py-2 text-sm text-foreground outline-none focus:border-primary";

export function ReviewPage() {
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [rating, setRating] = useState(0);
  const [comment, setComment] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState(false);

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setError(null);
    if (rating === 0) {
      setError("Please choose a star rating.");
      return;
    }
    if (!isValidPhone(phone)) {
      setError(PHONE_ERROR_MESSAGE);
      return;
    }

    setIsSubmitting(true);
    try {
      await reviewsApi.createReview({ name, phone, rating, comment: comment.trim() || undefined });
      setSubmitted(true);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Something went wrong. Please try again.");
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4 py-10">
      <div className="w-full max-w-sm">
        <div className="flex flex-col items-center text-center">
          <img src={logo} alt="Vismaya" className="h-20 w-auto" />
          <h1 className="font-display mt-4 text-xl font-semibold text-foreground">
            How was your visit?
          </h1>
        </div>

        <div className="mt-8 rounded-lg border border-border bg-surface p-6">
          {submitted ? (
            <p className="text-center text-sm text-muted">
              Thank you for your feedback! Our team will review it shortly.
            </p>
          ) : (
            <form onSubmit={handleSubmit} className="flex flex-col gap-4">
              <div className="flex justify-center">
                <StarRating value={rating} onChange={setRating} />
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <input
                  required
                  placeholder="Your name"
                  value={name}
                  onChange={(event) => setName(event.target.value)}
                  className={inputClasses}
                />
                <input
                  required
                  type="tel"
                  inputMode="numeric"
                  placeholder="10-digit mobile number"
                  value={phone}
                  onChange={(event) => setPhone(event.target.value)}
                  className={inputClasses}
                />
              </div>

              <textarea
                rows={4}
                placeholder="Tell us about your experience (optional)"
                value={comment}
                onChange={(event) => setComment(event.target.value)}
                className={inputClasses}
              />

              {error ? <p className="text-center text-sm text-red-600">{error}</p> : null}

              <button
                type="submit"
                disabled={isSubmitting}
                className="btn-premium self-center bg-primary text-surface hover:bg-primary-600 disabled:opacity-60"
              >
                {isSubmitting ? "Submitting…" : "Submit Review"}
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
