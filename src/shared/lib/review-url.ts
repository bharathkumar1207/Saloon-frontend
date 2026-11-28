import { websiteRoutes } from "../../setup/routes";

// Built from the current origin — the review page is part of this same
// frontend app, so wherever it's deployed is where the link should point.
// Same URL for every bill (unlisted, reached only via the QR on receipts;
// not linked anywhere in the public site's nav).
// Reviews are always collected on our own page first; Google is offered
// afterwards (see getGoogleReviewUrl).
export function getReviewUrl(): string {
  return `${window.location.origin}${websiteRoutes.review}`;
}

// Your Google Business Profile "write a review" link. When set, the review
// page's thank-you screen offers "Share it on Google too" to every customer
// (never only to happy ones - Google forbids that). Empty = button hidden.
export function getGoogleReviewUrl(): string | null {
  return (import.meta.env.VITE_GOOGLE_REVIEW_URL as string | undefined)?.trim() || null;
}
