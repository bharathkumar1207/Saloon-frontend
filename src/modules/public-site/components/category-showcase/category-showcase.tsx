import { revealDelay } from "../../../../shared/lib/reveal";
import { Link } from "react-router-dom";
import { websiteRoutes } from "../../../../setup/routes";
import type { ServiceCategoryGroup } from "../../../../shared/lib/group-services";
import { categorySlug, type CatalogStatus } from "../../lib/catalog";
import { CategoryMedia } from "../category-media/category-media";
import { ArrowLink, Section, SectionHeading } from "../section/section";

type CategoryShowcaseProps = {
  groups: ServiceCategoryGroup[];
  status: CatalogStatus;
};

export function CategoryShowcase({ groups, status }: CategoryShowcaseProps) {
  if (status === "error" || (status === "ready" && groups.length === 0)) return null;

  return (
    <Section tone="canvas">
      <SectionHeading
        eyebrow="Our specialities"
        title="Everything you need, under one roof."
        description="From a quick beard trim to full bridal preparation - explore our menu by speciality."
        action={<ArrowLink to={websiteRoutes.services}>View full menu</ArrowLink>}
      />

      <div className="mt-10 grid grid-cols-2 gap-3 sm:gap-5 md:grid-cols-3">
        {status === "loading"
          ? Array.from({ length: 9 }, (_, index) => (
              <div key={index} className="animate-pulse rounded-3xl bg-white p-2.5">
                <div className="aspect-square rounded-2xl bg-ink-100" />
                <div className="space-y-2 p-3">
                  <div className="h-4 w-3/4 rounded bg-ink-100" />
                  <div className="h-3 w-1/2 rounded bg-ink-100" />
                </div>
              </div>
            ))
          : groups.map((group, index) => (
              <Link
                data-reveal
                style={revealDelay(index, 60)}
                key={group.category}
                to={`${websiteRoutes.services}#${categorySlug(group.category)}`}
                className="group flex flex-col rounded-3xl bg-white p-2 transition duration-300 hover:-translate-y-0.5 hover:shadow-[0_20px_40px_-24px_rgba(0,0,0,0.25)] sm:p-2.5"
              >
                <CategoryMedia group={group} hoverZoom className="rounded-2xl" />
                <div className="flex flex-1 flex-col justify-between gap-1.5 px-2 pt-3.5 pb-2 sm:px-3 sm:pt-4">
                  <h3 className="font-display text-[0.95rem] leading-snug font-semibold text-ink-900 sm:text-lg">
                    {group.category}
                  </h3>
                  <p className="text-xs text-ink-500 sm:text-sm">{group.services.length} services</p>
                </div>
              </Link>
            ))}
      </div>
    </Section>
  );
}
