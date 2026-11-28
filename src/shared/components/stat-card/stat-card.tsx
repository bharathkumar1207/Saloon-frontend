import type { ReactNode } from "react";

const iconTileClasses = "h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-canvas text-ink-900";

// Compact icon-beside-number row on phones (so a stack of tiles doesn't push
// the page content far down); label-over-number tile from sm up.
export function StatCard({
  label,
  value,
  caption,
  icon,
}: {
  label: string;
  value: ReactNode;
  caption?: ReactNode;
  icon?: ReactNode;
}) {
  return (
    <div className="admin-stat-card flex items-center gap-4 border border-border bg-surface p-4 sm:block sm:p-5">
      {icon ? <span className={`flex sm:hidden ${iconTileClasses}`}>{icon}</span> : null}
      <div className="min-w-0 flex-1">
        <div className="flex items-start justify-between gap-3">
          <p className="text-sm font-medium text-ink-500">{label}</p>
          {icon ? <span className={`hidden sm:flex ${iconTileClasses}`}>{icon}</span> : null}
        </div>
        <p className="mt-0.5 text-2xl leading-tight font-semibold tracking-tight text-ink-900 sm:mt-2 sm:text-[1.7rem]">
          {value}
        </p>
        {caption ? <p className="mt-1 text-xs text-ink-500 sm:mt-1.5">{caption}</p> : null}
      </div>
    </div>
  );
}
