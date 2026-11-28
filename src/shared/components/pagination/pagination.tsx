type PaginationProps = {
  page: number;
  pageSize: number;
  total: number;
  onPageChange: (page: number) => void;
};

const buttonClasses =
  "inline-flex h-9 items-center gap-1 rounded-lg border border-ink-200 bg-white px-3 text-sm font-medium text-ink-900 transition hover:border-ink-900 disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:border-ink-200";

export function Pagination({ page, pageSize, total, onPageChange }: PaginationProps) {
  const pageCount = Math.max(1, Math.ceil(total / pageSize));
  if (total === 0) return null;

  const start = (page - 1) * pageSize + 1;
  const end = Math.min(page * pageSize, total);

  return (
    <div className="mt-4 flex flex-col gap-3 text-sm sm:flex-row sm:items-center sm:justify-between">
      <p className="text-ink-500">
        Showing{" "}
        <span className="font-medium text-ink-900">
          {start}–{end}
        </span>{" "}
        of <span className="font-medium text-ink-900">{total}</span>
      </p>
      <div className="flex items-center gap-2">
        <button type="button" onClick={() => onPageChange(page - 1)} disabled={page <= 1} className={buttonClasses}>
          <span aria-hidden="true">‹</span> Previous
        </button>
        <span className="px-1 text-ink-500 tabular-nums">
          {page} / {pageCount}
        </span>
        <button
          type="button"
          onClick={() => onPageChange(page + 1)}
          disabled={page >= pageCount}
          className={buttonClasses}
        >
          Next <span aria-hidden="true">›</span>
        </button>
      </div>
    </div>
  );
}
