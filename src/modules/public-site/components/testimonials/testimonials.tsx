import { useEffect, useState } from "react";
import * as reviewsApi from "../../../../apis/reviews-api";
import { StarRating } from "../../../../shared/components/star-rating/star-rating";

function formatReviewDate(iso: string): string {
  return new Date(iso).toLocaleDateString(undefined, {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

export function Testimonials() {
  const [reviews, setReviews] = useState<reviewsApi.Review[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    reviewsApi
      .listPublishedReviews()
      .then(setReviews)
      .catch(() => setReviews([]))
      .finally(() => setIsLoading(false));
  }, []);

  const loopedReviews = reviews.length > 0 ? [...reviews, ...reviews] : [];

  return (
    <section className="py-16">
      <div className="mx-auto max-w-6xl px-4">
        <p className="eyebrow text-center text-gold-600">Testimonials</p>
        <h2 className="font-display mt-2 text-center text-2xl font-semibold sm:text-3xl">
          What Our Clients Say
        </h2>

        {isLoading ? null : reviews.length === 0 ? (
          <p className="mt-2 text-center text-sm text-muted">
            No reviews yet — check back soon.
          </p>
        ) : (
          <div className="group mt-8 overflow-hidden [mask-image:linear-gradient(to_right,transparent,black_5%,black_95%,transparent)]">
            <div className="animate-marquee flex w-max gap-6 group-hover:[animation-play-state:paused]">
              {loopedReviews.map((review, index) => (
                <blockquote
                  key={`${review.id}-${index}`}
                  className="w-72 shrink-0 border border-border bg-surface p-6 text-sm text-muted"
                >
                  <StarRating value={review.rating} size="sm" />
                  {review.comment ? <p className="mt-2">&ldquo;{review.comment}&rdquo;</p> : null}
                  <footer className="mt-3 flex items-center justify-between gap-2">
                    <span className="font-medium text-foreground">{review.customer_name}</span>
                    <span className="text-xs text-muted">{formatReviewDate(review.created_at)}</span>
                  </footer>
                </blockquote>
              ))}
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
