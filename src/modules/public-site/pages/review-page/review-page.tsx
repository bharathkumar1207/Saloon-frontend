import { useEffect, useState, type FormEvent } from "react";
import { useSearchParams } from "react-router-dom";
import * as reviewsApi from "../../../../apis/reviews-api";
import { ApiError } from "../../../../apis/api-client";
import { StarRating } from "../../../../shared/components/star-rating/star-rating";
import { isValidPhone, PHONE_ERROR_MESSAGE } from "../../../../shared/lib/phone";
import { BRAND_NAME, COMPANY_LINE } from "../../../../setup/site-config";
import { getGoogleReviewUrl } from "../../../../shared/lib/review-url";
import logo from "../../../../assets/logo-portal-light.png";

// Two ways in:
//  - /review?t=<token>: personal link sent with the bill on WhatsApp. We
//    already know who they are, so they only rate and comment. If they've
//    reviewed before, they see it first and can edit it.
//  - /review: QR code on the printed bill. They enter name, number, rating
//    and comment (an existing review for that number is updated, not added).
const inputClasses =
  "mt-1.5 h-12 w-full rounded-xl border border-ink-200 bg-white px-4 text-[0.95rem] text-ink-900 outline-none transition placeholder:text-ink-400 focus:border-ink-900 focus:ring-4 focus:ring-ink-900/5";

type Mode = "loading" | "summary" | "form" | "done";

function ReadOnlyStars({ value }: { value: number }) {
  return (
    <span className="flex gap-1 text-xl" aria-label={`${value} out of 5 stars`}>
      {[1, 2, 3, 4, 5].map((star) => (
        <span key={star} className={star <= value ? "text-ink-900" : "text-ink-200"}>
          ★
        </span>
      ))}
    </span>
  );
}

export function ReviewPage() {
  const [searchParams] = useSearchParams();
  const token = searchParams.get("t") ?? "";

  const [identity, setIdentity] = useState<reviewsApi.ReviewIdentity | null>(null);
  const [linkExpired, setLinkExpired] = useState(false);
  const [mode, setMode] = useState<Mode>(token ? "loading" : "form");

  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [rating, setRating] = useState(0);
  const [comment, setComment] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [wasUpdate, setWasUpdate] = useState(false);
  const [copied, setCopied] = useState(false);
  const googleReviewUrl = getGoogleReviewUrl();

  // Google only accepts reviews written on its own form, by the customer
  // signed in to Google - so copy their words and open the form for them.
  async function shareOnGoogle() {
    if (!googleReviewUrl) return;
    const text = comment.trim();
    if (text) {
      try {
        await navigator.clipboard.writeText(text);
        setCopied(true);
      } catch {
        // Clipboard blocked - they can still type it on Google.
      }
    }
    window.open(googleReviewUrl, "_blank", "noopener");
  }

  useEffect(() => {
    if (!token) return;
    reviewsApi
      .getReviewIdentity(token)
      .then((result) => {
        setIdentity(result);
        if (result.existing) {
          setRating(result.existing.rating);
          setComment(result.existing.comment ?? "");
          setMode("summary");
        } else {
          setMode("form");
        }
      })
      .catch(() => {
        // Expired link - fall back to the normal form.
        setLinkExpired(true);
        setMode("form");
      });
  }, [token]);

  const personal = Boolean(identity) && !linkExpired;

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setError(null);
    if (rating === 0) {
      setError("Please choose a star rating.");
      return;
    }
    const nameNeeded = !personal || Boolean(identity?.needsName);
    if (nameNeeded && !name.trim()) {
      setError("Please enter your name.");
      return;
    }
    if (!personal && !isValidPhone(phone)) {
      setError(PHONE_ERROR_MESSAGE);
      return;
    }

    setIsSubmitting(true);
    try {
      const saved = personal
        ? await reviewsApi.createReview({
            token,
            rating,
            comment: comment.trim() || undefined,
            name: identity?.needsName ? name.trim() : undefined,
          })
        : await reviewsApi.createReview({ name, phone, rating, comment: comment.trim() || undefined });
      setWasUpdate(saved.updated);
      setMode("done");
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Something went wrong. Please try again.");
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <div className="min-h-screen bg-canvas px-4 py-8 sm:py-14">
      <div className="mx-auto w-full max-w-md">
        <div className="flex flex-col items-center text-center">
          <img src={logo} alt={BRAND_NAME} className="h-24 w-auto sm:h-28" />
          <h1 className="mt-5 text-2xl font-semibold tracking-tight text-ink-900">How was your visit?</h1>
          {personal && identity?.displayName ? (
            <p className="mt-2 rounded-full bg-white px-4 py-1.5 text-sm text-ink-600 ring-1 ring-ink-200">
              Reviewing as <span className="font-semibold text-ink-900">{identity.displayName}</span>
            </p>
          ) : (
            <p className="mt-1.5 text-sm text-ink-500">Your feedback helps us get better.</p>
          )}
        </div>

        <div className="mt-6 rounded-3xl bg-white p-6 shadow-sm ring-1 ring-ink-100 sm:p-8">
          {mode === "loading" ? (
            <p className="text-center text-sm text-ink-500">Loading…</p>
          ) : mode === "done" ? (
            <div className="text-center">
              <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-status-good-bg text-status-good-fg">
                <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} className="h-6 w-6">
                  <path strokeLinecap="round" strokeLinejoin="round" d="m6 12.5 4 4 8-9" />
                </svg>
              </span>
              <p className="mt-4 font-medium text-ink-900">
                {wasUpdate ? "Your review has been updated. Thank you!" : "Thank you for your feedback!"}
              </p>
              <p className="mt-1 text-sm text-ink-500">Our team will check it shortly.</p>

              {googleReviewUrl ? (
                <div className="mt-6 rounded-2xl bg-canvas p-4 text-left">
                  <p className="text-sm font-medium text-ink-900">Share it on Google too?</p>
                  <p className="mt-1 text-xs leading-relaxed text-ink-500">
                    {comment.trim()
                      ? "We'll copy your review - on Google, pick your stars and paste it. It helps others find us."
                      : "Pick your stars on Google - it helps others find us."}
                  </p>
                  <button
                    type="button"
                    onClick={shareOnGoogle}
                    className="mt-3 flex h-11 w-full items-center justify-center rounded-xl bg-white px-4 text-sm font-semibold text-ink-900 ring-1 ring-ink-200 transition hover:ring-ink-900"
                  >
                    {copied ? "Copied - opening Google…" : comment.trim() ? "Copy review & open Google" : "Open Google reviews"}
                  </button>
                </div>
              ) : null}
            </div>
          ) : mode === "summary" && identity?.existing ? (
            <div>
              <p className="text-sm font-medium text-ink-900">You've already reviewed us</p>
              <div className="mt-4 rounded-2xl bg-canvas p-4">
                <ReadOnlyStars value={identity.existing.rating} />
                {identity.existing.comment ? (
                  <p className="mt-2 text-sm leading-relaxed text-ink-700">"{identity.existing.comment}"</p>
                ) : (
                  <p className="mt-2 text-sm text-ink-400">No comment added.</p>
                )}
              </div>
              <button
                type="button"
                onClick={() => setMode("form")}
                className="mt-5 flex h-12 w-full items-center justify-center rounded-xl bg-ink-900 px-4 text-sm font-semibold text-white transition hover:bg-ink-700"
              >
                Edit your review
              </button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="flex flex-col gap-4">
              {linkExpired ? (
                <p className="rounded-xl bg-status-warning-bg px-4 py-3 text-sm text-status-warning-fg">
                  This review link has expired - please add your name and number below.
                </p>
              ) : null}

              <div className="flex justify-center">
                <StarRating value={rating} onChange={setRating} />
              </div>

              {personal && identity?.needsName ? (
                <label className="text-sm font-medium text-ink-800">
                  Your name
                  <input
                    required
                    autoComplete="name"
                    value={name}
                    onChange={(event) => setName(event.target.value)}
                    className={inputClasses}
                  />
                </label>
              ) : null}

              {!personal ? (
                <div className="grid gap-3 sm:grid-cols-2">
                  <label className="text-sm font-medium text-ink-800">
                    Your name
                    <input
                      required
                      autoComplete="name"
                      value={name}
                      onChange={(event) => setName(event.target.value)}
                      className={inputClasses}
                    />
                  </label>
                  <label className="text-sm font-medium text-ink-800">
                    Mobile number
                    <input
                      required
                      type="tel"
                      inputMode="numeric"
                      autoComplete="tel"
                      placeholder="10-digit number"
                      value={phone}
                      onChange={(event) => setPhone(event.target.value)}
                      className={inputClasses}
                    />
                  </label>
                </div>
              ) : null}

              <label className="text-sm font-medium text-ink-800">
                Comments (optional)
                <textarea
                  rows={4}
                  placeholder="Tell us about your experience"
                  value={comment}
                  onChange={(event) => setComment(event.target.value)}
                  className="mt-1.5 w-full rounded-xl border border-ink-200 bg-white px-4 py-3 text-[0.95rem] text-ink-900 outline-none transition placeholder:text-ink-400 focus:border-ink-900 focus:ring-4 focus:ring-ink-900/5"
                />
              </label>

              {error ? <p className="text-center text-sm text-status-critical-fg">{error}</p> : null}

              <button
                type="submit"
                disabled={isSubmitting}
                className="flex h-12 w-full items-center justify-center rounded-xl bg-ink-900 px-4 text-sm font-semibold text-white transition hover:bg-ink-700 disabled:opacity-60"
              >
                {isSubmitting ? "Submitting…" : identity?.existing && personal ? "Update review" : "Submit review"}
              </button>
              {identity?.existing && personal ? (
                <button
                  type="button"
                  onClick={() => setMode("summary")}
                  className="text-sm font-medium text-ink-500 hover:text-ink-900"
                >
                  Cancel
                </button>
              ) : null}
            </form>
          )}
        </div>

        <p className="mt-6 text-center text-xs text-ink-400">
          {BRAND_NAME} - {COMPANY_LINE}
        </p>
      </div>
    </div>
  );
}
