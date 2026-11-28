import { useEffect, useState } from "react";
import * as reviewsApi from "../../../../apis/reviews-api";
import { StarRating } from "../../../../shared/components/star-rating/star-rating";
import { APP_TIME_ZONE } from "../../../../shared/lib/time-zone";
import { Section, SectionHeading } from "../section/section";

function formatReviewDate(iso: string): string {
  return new Date(iso).toLocaleDateString(undefined, {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: APP_TIME_ZONE,
  });
}

// Renders nothing until at least one review is published, rather than an
// empty "no reviews yet" block on the home page.
export function Testimonials() {
  const [reviews, setReviews] = useState<reviewsApi.Review[]>([]);

  useEffect(() => {
    reviewsApi
      .listPublishedReviews()
      .then(setReviews)
      .catch(() => setReviews([]));
  }, []);

  if (reviews.length === 0) return null;

  const loopedReviews = [...reviews, ...reviews];

  return (
    <Section tone="light">
      <SectionHeading eyebrow="Testimonials" title="What our clients say." />

      <div className="group mt-12 overflow-hidden [mask-image:linear-gradient(to_right,transparent,black_5%,black_95%,transparent)]">
        <div className="animate-marquee flex w-max gap-6 group-hover:[animation-play-state:paused]">
          {loopedReviews.map((review, index) => (
            <blockquote
              key={`${review.id}-${index}`}
              aria-hidden={index >= reviews.length ? true : undefined}
              className="flex w-80 shrink-0 flex-col rounded-3xl bg-canvas p-7 text-sm text-ink-500"
            >
              <span aria-hidden="true" className="font-display text-4xl leading-none text-ink-900">
                &ldquo;
              </span>
              <StarRating value={review.rating} size="sm" />
              {review.comment ? <p className="mt-3 leading-relaxed">{review.comment}</p> : null}
              <div className="mt-auto pt-5">
                <footer className="flex items-center justify-between gap-2 border-t border-ink-200/70 pt-4">
                  <span className="font-medium text-foreground">{review.customer_name}</span>
                  <span className="text-xs text-muted">{formatReviewDate(review.created_at)}</span>
                </footer>
              </div>
            </blockquote>
          ))}
        </div>
      </div>
    </Section>
  );
}
