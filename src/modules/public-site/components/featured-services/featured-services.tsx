import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import * as servicesApi from "../../../../apis/services-api";
import { resolveImageUrl } from "../../../../apis/api-client";
import { groupServicesByCategory } from "../../../../shared/lib/group-services";
import { ImagePlaceholder } from "../../../../shared/components/image-placeholder/image-placeholder";
import { websiteRoutes } from "../../../../setup/routes";

const featuredCategories = [
  "Men's Hair & Grooming",
  "Women's Hair",
  "Hair Colour & Chemical Services",
  "Makeup, Bridal & Occasion",
];

function accentFor(category: string): "gold" | "silver" | undefined {
  const lower = category.toLowerCase();
  if (lower.includes("women")) return "gold";
  if (lower.includes("men")) return "silver";
  return undefined;
}

export function FeaturedServices() {
  const [services, setServices] = useState<servicesApi.Service[]>([]);

  useEffect(() => {
    servicesApi
      .listServiceCatalog()
      .then(setServices)
      .catch(() => setServices([]));
  }, []);

  const groups = groupServicesByCategory(services).filter((group) =>
    featuredCategories.includes(group.category),
  );

  if (groups.length === 0) return null;

  return (
    <section className="mx-auto max-w-6xl px-4 py-16">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="eyebrow text-gold-600">What We Offer</p>
          <h2 className="font-display mt-2 text-2xl font-semibold sm:text-3xl">Popular Services</h2>
        </div>
        <Link
          to={websiteRoutes.services}
          className="text-xs font-semibold tracking-[0.12em] text-foreground uppercase transition hover:text-gold-600"
        >
          View All Services →
        </Link>
      </div>

      <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
        {groups.map((group) => {
          const accent = accentFor(group.category);
          const accentBorder =
            accent === "gold" ? "border-gold-400" : accent === "silver" ? "border-silver-400" : "border-border";
          const image = group.services.find((service) => service.image_url)?.image_url ?? null;

          return (
            <div
              key={group.category}
              className={`overflow-hidden border ${accentBorder} bg-surface transition hover:shadow-md`}
            >
              {image ? (
                <img
                  src={resolveImageUrl(image) ?? undefined}
                  alt={group.category}
                  className="aspect-square w-full object-cover"
                />
              ) : (
                <ImagePlaceholder label={group.category} ratio="aspect-square" className="rounded-none border-0" />
              )}
              <div className="p-4">
                <h3 className="font-medium text-foreground">{group.category}</h3>
                <p className="mt-1 text-sm text-muted">{group.services.length} services</p>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
