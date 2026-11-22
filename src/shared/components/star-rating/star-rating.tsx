type Props = {
  value: number;
  onChange?: (value: number) => void;
  size?: "sm" | "md";
};

// Read-only when onChange is omitted (for displaying a review's rating);
// interactive (click a star to set it) when provided (for the review form).
export function StarRating({ value, onChange, size = "md" }: Props) {
  const textSize = size === "sm" ? "text-sm" : "text-xl";

  return (
    <div className={`flex gap-0.5 ${textSize}`} role={onChange ? "radiogroup" : undefined}>
      {[1, 2, 3, 4, 5].map((star) => {
        const filled = star <= value;
        const className = filled ? "text-gold-500" : "text-border";
        if (!onChange) {
          return (
            <span key={star} aria-hidden="true" className={className}>
              ★
            </span>
          );
        }
        return (
          <button
            key={star}
            type="button"
            onClick={() => onChange(star)}
            aria-label={`${star} star${star > 1 ? "s" : ""}`}
            className={`${className} transition hover:text-gold-400`}
          >
            ★
          </button>
        );
      })}
    </div>
  );
}
