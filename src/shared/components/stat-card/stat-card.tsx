import type { ReactNode } from "react";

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
    <div className="admin-stat-card border border-border bg-surface p-5">
      <div className="flex items-start justify-between">
        <p className="eyebrow text-muted">{label}</p>
        {icon ? <span className="text-ink-400">{icon}</span> : null}
      </div>
      <p className="mt-2 text-2xl font-semibold text-foreground">{value}</p>
      {caption ? <p className="mt-0.5 text-xs text-muted">{caption}</p> : null}
    </div>
  );
}
