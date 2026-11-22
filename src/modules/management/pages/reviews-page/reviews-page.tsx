import { useEffect, useState } from "react";
import * as reviewsApi from "../../../../apis/reviews-api";
import { useAuth } from "../../auth/auth-context";
import { StarRating } from "../../../../shared/components/star-rating/star-rating";
import { TrashIcon, ReviewsIcon } from "../../../../shared/components/icons/icons";
import { formatDateTime } from "../../../../shared/lib/format-date";
import { useDebouncedValue } from "../../../../shared/lib/use-debounced-value";
import { StatCard } from "../../../../shared/components/stat-card/stat-card";
import { Pagination } from "../../../../shared/components/pagination/pagination";

const PAGE_SIZE = 20;

const inputClasses =
  "mt-1 w-full border border-border bg-surface px-3 py-2 text-sm text-foreground outline-none focus:border-primary";

export function ReviewsPage() {
  const { user } = useAuth();
  const isManager = user?.role === "manager";
  const [reviews, setReviews] = useState<reviewsApi.Review[]>([]);
  const [total, setTotal] = useState(0);
  const [isLoading, setIsLoading] = useState(true);
  const [stats, setStats] = useState<reviewsApi.ReviewStats | null>(null);

  const [search, setSearch] = useState("");
  const debouncedSearch = useDebouncedValue(search);
  const [statusFilter, setStatusFilter] = useState<"all" | "published" | "unpublished">("all");
  const [ratingFilter, setRatingFilter] = useState<"all" | "1" | "2" | "3" | "4" | "5">("all");
  const [page, setPage] = useState(1);

  function refreshStats() {
    reviewsApi.getReviewStats().then(setStats);
  }

  function refreshList() {
    setIsLoading(true);
    return reviewsApi
      .listReviewsPaged({
        page,
        pageSize: PAGE_SIZE,
        search: debouncedSearch || undefined,
        status: statusFilter === "all" ? undefined : statusFilter,
        rating: ratingFilter === "all" ? undefined : Number(ratingFilter),
      })
      .then((result) => {
        setReviews(result.items);
        setTotal(result.total);
      })
      .finally(() => setIsLoading(false));
  }

  useEffect(() => {
    refreshStats();
  }, []);

  useEffect(() => {
    setPage(1);
  }, [debouncedSearch, statusFilter, ratingFilter]);

  useEffect(() => {
    refreshList();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [page, debouncedSearch, statusFilter, ratingFilter]);

  async function togglePublished(review: reviewsApi.Review) {
    await reviewsApi.updateReview(review.id, { isPublished: !review.is_published });
    await refreshList();
    refreshStats();
  }

  async function remove(id: string) {
    await reviewsApi.deleteReview(id);
    await refreshList();
    refreshStats();
  }

  return (
    <div>
      <h1 className="text-2xl font-semibold text-foreground">Reviews</h1>
      <p className="mt-1 text-sm text-muted">
        Customer-submitted reviews. Approve one to show it on the public site's testimonials.
      </p>

      {stats ? (
        <div className="mt-6 grid gap-4 sm:grid-cols-4">
          <StatCard label="Total" value={stats.total} icon={<ReviewsIcon />} />
          <StatCard label="Published" value={stats.published} icon={<ReviewsIcon />} />
          <StatCard label="Pending" value={stats.unpublished} icon={<ReviewsIcon />} />
          <StatCard label="Avg Rating" value={stats.averageRating.toFixed(1)} icon={<ReviewsIcon />} />
        </div>
      ) : null}

      <div className="mt-6 flex flex-col gap-3 border border-border bg-surface p-4 sm:flex-row sm:flex-wrap sm:items-end">
        <label className="text-sm font-medium text-foreground sm:min-w-[200px] sm:flex-1">
          Search
          <input
            type="text"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Customer name, phone, or comment"
            className={inputClasses}
          />
        </label>
        <label className="text-sm font-medium text-foreground">
          Status
          <select
            value={statusFilter}
            onChange={(event) => setStatusFilter(event.target.value as typeof statusFilter)}
            className={inputClasses}
          >
            <option value="all">All</option>
            <option value="published">Published</option>
            <option value="unpublished">Pending</option>
          </select>
        </label>
        <label className="text-sm font-medium text-foreground">
          Rating
          <select
            value={ratingFilter}
            onChange={(event) => setRatingFilter(event.target.value as typeof ratingFilter)}
            className={inputClasses}
          >
            <option value="all">All</option>
            <option value="5">5 stars</option>
            <option value="4">4 stars</option>
            <option value="3">3 stars</option>
            <option value="2">2 stars</option>
            <option value="1">1 star</option>
          </select>
        </label>
      </div>

      <div className="mt-3 overflow-x-auto border border-border bg-surface">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-border text-left text-muted">
              <th className="px-4 py-3 font-medium">Customer</th>
              <th className="px-4 py-3 font-medium">Rating</th>
              <th className="px-4 py-3 font-medium">Comment</th>
              <th className="px-4 py-3 font-medium">Date</th>
              <th className="px-4 py-3 font-medium">Status</th>
              {isManager ? <th className="px-4 py-3 font-medium">Actions</th> : null}
            </tr>
          </thead>
          <tbody>
            {isLoading ? (
              <tr>
                <td className="px-4 py-4 text-muted" colSpan={isManager ? 6 : 5}>
                  Loading…
                </td>
              </tr>
            ) : reviews.length === 0 ? (
              <tr>
                <td className="px-4 py-4 text-muted" colSpan={isManager ? 6 : 5}>
                  No reviews yet.
                </td>
              </tr>
            ) : (
              reviews.map((review) => (
                <tr key={review.id} className="border-b border-border last:border-0">
                  <td className="px-4 py-3 text-foreground">{review.customer_name}</td>
                  <td className="px-4 py-3">
                    <StarRating value={review.rating} size="sm" />
                  </td>
                  <td className="px-4 py-3 text-muted">{review.comment ?? "—"}</td>
                  <td className="px-4 py-3 text-muted">{formatDateTime(review.created_at)}</td>
                  <td className="px-4 py-3">
                    <span
                      className={
                        review.is_published
                          ? "text-xs font-medium text-green-700"
                          : "text-xs font-medium text-muted"
                      }
                    >
                      {review.is_published ? "Published" : "Pending"}
                    </span>
                  </td>
                  {isManager ? (
                    <td className="px-4 py-3">
                      <div className="flex gap-2">
                        <button
                          type="button"
                          onClick={() => togglePublished(review)}
                          className="border border-border px-2 py-1 text-xs font-medium text-foreground hover:bg-background"
                        >
                          {review.is_published ? "Unpublish" : "Publish"}
                        </button>
                        <button
                          type="button"
                          onClick={() => remove(review.id)}
                          className="flex items-center gap-1 border border-border px-2 py-1 text-xs font-medium text-red-600 hover:bg-background"
                        >
                          <TrashIcon className="h-3.5 w-3.5" /> Delete
                        </button>
                      </div>
                    </td>
                  ) : null}
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
      <Pagination page={page} pageSize={PAGE_SIZE} total={total} onPageChange={setPage} />
    </div>
  );
}
