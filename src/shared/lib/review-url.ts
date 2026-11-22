import { websiteRoutes } from "../../setup/routes";

// Built from the current origin — the review page is part of this same
// frontend app, so wherever it's deployed is where the link should point.
// Same URL for every bill (unlisted, reached only via the QR on receipts;
// not linked anywhere in the public site's nav).
export function getReviewUrl(): string {
  return `${window.location.origin}${websiteRoutes.review}`;
}
