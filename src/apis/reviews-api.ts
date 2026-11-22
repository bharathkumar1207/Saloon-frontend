import { apiClient, adminApiClient } from "./api-client";

export type Review = {
  id: string;
  customer_id: string;
  customer_name: string;
  rating: number;
  comment: string | null;
  is_published: boolean;
  created_at: string;
  updated_at: string;
};

export type CreateReviewInput = {
  name: string;
  phone: string;
  rating: number;
  comment?: string;
};

// Public — reached only via the unlisted /review page (QR on receipts),
// never linked from the public site. Rate-limited server-side.
export function createReview(input: CreateReviewInput): Promise<Review> {
  return apiClient<Review>("/api/reviews/create", { method: "POST", body: input });
}

// Public — feeds the testimonials section; only manager-approved reviews.
export function listPublishedReviews(): Promise<Review[]> {
  return apiClient<Review[]>("/api/reviews/published", { method: "POST" });
}

// Staff — every review, published or not, for moderation.
export function listReviews(): Promise<Review[]> {
  return adminApiClient<Review[]>("/api/reviews/list", { method: "POST" });
}

export type PagedResult<T> = { items: T[]; total: number };

export type ListReviewsPagedInput = {
  page?: number;
  pageSize?: number;
  search?: string;
  status?: "published" | "unpublished";
  rating?: number;
};

export function listReviewsPaged(input: ListReviewsPagedInput): Promise<PagedResult<Review>> {
  return adminApiClient<PagedResult<Review>>("/api/reviews/list-paged", {
    method: "POST",
    body: input,
  });
}

export type ReviewStats = {
  total: number;
  published: number;
  unpublished: number;
  averageRating: number;
};

export function getReviewStats(): Promise<ReviewStats> {
  return adminApiClient<ReviewStats>("/api/reviews/stats", { method: "POST" });
}

export type UpdateReviewInput = Partial<{
  rating: number;
  comment: string | null;
  isPublished: boolean;
}>;

export function updateReview(id: string, input: UpdateReviewInput): Promise<Review> {
  return adminApiClient<Review>("/api/reviews/update", { method: "POST", body: { id, ...input } });
}

export function deleteReview(id: string): Promise<void> {
  return adminApiClient<void>("/api/reviews/delete", { method: "POST", body: { id } });
}
