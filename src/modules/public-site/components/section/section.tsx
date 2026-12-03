import type { ReactNode } from "react";
import { Link } from "react-router-dom";
import { ArrowRightIcon } from "../../../../shared/components/icons/marketing-icons";

// The one horizontal container every public-site band uses (navbar and
// footer included), so content edges line up all the way down a page while
// the band backgrounds themselves always run edge to edge.
export const containerClasses = "mx-auto w-full max-w-7xl px-4 sm:px-6 lg:px-8";

export type SectionTone = "light" | "canvas" | "dark";

const toneClasses: Record<SectionTone, string> = {
  light: "bg-white text-foreground",
  canvas: "bg-canvas text-foreground",
  dark: "bg-ink-900 text-white",
};

type SectionProps = {
  tone?: SectionTone;
  id?: string;
  className?: string;
  children: ReactNode;
};

export function Section({ tone = "light", id, className = "", children }: SectionProps) {
  return (
    <section id={id} className={`${toneClasses[tone]} ${className}`}>
      <div className={`${containerClasses} py-14 sm:py-16 lg:py-20`}>{children}</div>
    </section>
  );
}

// Small pill label above a section title.
export function Eyebrow({ children, tone = "light" }: { children: ReactNode; tone?: "light" | "dark" }) {
  return (
    <p
      className={`inline-flex items-center gap-2 rounded-full border px-3 py-1 text-[0.8125rem] font-medium ${
        tone === "dark" ? "border-white/15 bg-white/5 text-silver-300" : "border-ink-100 bg-white text-ink-600"
      }`}
    >
      <span aria-hidden="true" className={`h-1.5 w-1.5 rounded-full ${tone === "dark" ? "bg-white" : "bg-ink-900"}`} />
      {children}
    </p>
  );
}

type SectionHeadingProps = {
  eyebrow: string;
  title: ReactNode;
  description?: ReactNode;
  tone?: "light" | "dark";
  align?: "left" | "center";
  action?: ReactNode;
};

export function SectionHeading({
  eyebrow,
  title,
  description,
  tone = "light",
  align = "left",
  action,
}: SectionHeadingProps) {
  const centered = align === "center";
  return (
    <div
      data-reveal
      className={`flex flex-col gap-6 ${
        centered ? "items-center text-center" : "md:flex-row md:items-end md:justify-between"
      }`}
    >
      <div className={`flex max-w-3xl flex-col ${centered ? "items-center" : "items-start"}`}>
        <Eyebrow tone={tone}>{eyebrow}</Eyebrow>
        <h2
          className={`font-display mt-5 text-3xl leading-[1.1] font-semibold sm:text-[2.6rem] ${
            tone === "dark" ? "text-white" : "text-ink-900"
          }`}
        >
          {title}
        </h2>
        {description ? (
          <p className={`mt-4 text-base leading-relaxed sm:text-lg ${tone === "dark" ? "text-silver-300" : "text-ink-500"}`}>
            {description}
          </p>
        ) : null}
      </div>
      {action ? <div className="shrink-0">{action}</div> : null}
    </div>
  );
}

// Compact title band that opens every inner page (Services, Gallery, About,
// Contact, Booking): copy on the left, an aside (photos or stats) filling
// the right so the band never reads as half-empty.
type PageHeaderProps = {
  eyebrow: string;
  title: ReactNode;
  description?: ReactNode;
  aside?: ReactNode;
};

export function PageHeader({ eyebrow, title, description, aside }: PageHeaderProps) {
  return (
    <section className="border-b border-ink-100 bg-canvas">
      <div className={`${containerClasses} grid items-end gap-8 py-12 sm:py-14 lg:grid-cols-12 lg:gap-10`}>
        <div className="lg:col-span-7">
          <Eyebrow>{eyebrow}</Eyebrow>
          <h1 className="font-display mt-4 text-4xl leading-[1.05] font-semibold text-ink-900 sm:text-5xl">
            {title}
          </h1>
          {description ? (
            <p className="mt-4 max-w-xl text-base leading-relaxed text-ink-500 sm:text-lg">{description}</p>
          ) : null}
        </div>
        {aside ? <div className="lg:col-span-5 lg:justify-self-end">{aside}</div> : null}
      </div>
    </section>
  );
}

// A small row of rounded photos for a PageHeader aside — decorative, so
// empty alt text; the middle one is taller to break up the row.
export function HeaderPhotos({ images }: { images: string[] }) {
  return (
    <div className="hidden items-end gap-3 sm:flex">
      {images.map((src, index) => (
        <img
          key={src}
          src={src}
          alt=""
          aria-hidden="true"
          className={`w-28 rounded-2xl object-cover lg:w-32 ${index === 1 ? "aspect-[3/4]" : "aspect-square"}`}
        />
      ))}
    </div>
  );
}

// Stats for a PageHeader aside — a white rounded card of figures.
export function HeaderStats({ stats }: { stats: { value: ReactNode; label: string }[] }) {
  return (
    <div className="flex divide-x divide-ink-100 rounded-3xl bg-white p-2 shadow-sm">
      {stats.map((stat) => (
        <div key={stat.label} className="px-5 py-3 sm:px-7">
          <p className="font-display text-2xl font-semibold tracking-tight text-ink-900 sm:text-3xl">{stat.value}</p>
          <p className="mt-0.5 text-sm text-ink-500">{stat.label}</p>
        </div>
      ))}
    </div>
  );
}

export function ArrowLink({ to, children, tone = "light" }: {
  to: string;
  children: ReactNode;
  tone?: "light" | "dark";
}) {
  return (
    <Link
      to={to}
      className={`group inline-flex items-center gap-2 text-sm font-semibold transition ${
        tone === "dark" ? "text-white hover:text-silver-300" : "text-ink-900 hover:text-ink-500"
      }`}
    >
      {children}
      <ArrowRightIcon className="h-4 w-4 transition-transform group-hover:translate-x-1" />
    </Link>
  );
}
