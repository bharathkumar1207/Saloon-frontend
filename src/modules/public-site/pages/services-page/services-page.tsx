import { useEffect, useState } from "react";
import * as servicesApi from "../../../../apis/services-api";
import { resolveImageUrl } from "../../../../apis/api-client";
import { groupServicesByCategory } from "../../../../shared/lib/group-services";
import { ImagePlaceholder } from "../../../../shared/components/image-placeholder/image-placeholder";

// Cosmetic only — no accent field in the data, just a visual nod for the
// obviously-gendered category names.
function accentFor(category: string): "gold" | "silver" | undefined {
  const lower = category.toLowerCase();
  if (lower.includes("women")) return "gold";
  if (lower.includes("men")) return "silver";
  return undefined;
}

export function ServicesPage() {
  const [services, setServices] = useState<servicesApi.Service[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    servicesApi
      .listServiceCatalog()
      .then(setServices)
      .catch(() => setServices([]))
      .finally(() => setIsLoading(false));
  }, []);

  const groups = groupServicesByCategory(services);

  return (
    <section className="mx-auto max-w-6xl px-4 py-16">
      <p className="eyebrow text-gold-600">Menu</p>
      <h1 className="font-display mt-2 text-3xl font-semibold sm:text-4xl">Our Services</h1>
      <p className="mt-2 text-muted">
        Hair, skin, nails, makeup, and spa care for men and women. Prices shown are starting
        prices — final pricing may vary by length, density, product, and technique.
      </p>

      {isLoading ? (
        <p className="mt-10 text-sm text-muted">Loading…</p>
      ) : groups.length === 0 ? (
        <p className="mt-10 text-sm text-muted">Our price list is being updated — check back soon.</p>
      ) : (
        <div className="mt-10 flex flex-col gap-10">
          {groups.map((group) => {
            const accent = accentFor(group.category);
            const accentBorder =
              accent === "gold" ? "border-gold-400" : accent === "silver" ? "border-silver-400" : "border-border";
            const accentPrice =
              accent === "gold" ? "text-gold-600" : accent === "silver" ? "text-silver-700" : "text-primary-700";
            const image = group.services.find((service) => service.image_url)?.image_url ?? null;

            return (
              <div
                key={group.category}
                className={`grid gap-6 border ${accentBorder} bg-surface p-6 md:grid-cols-[220px_1fr]`}
              >
                {image ? (
                  <img
                    src={resolveImageUrl(image) ?? undefined}
                    alt={group.category}
                    className="mx-auto h-40 w-40 object-cover md:mx-0 md:h-auto md:w-full md:aspect-square"
                  />
                ) : (
                  <ImagePlaceholder
                    label={group.category}
                    ratio="aspect-square"
                    className="mx-auto h-40 w-40 md:mx-0 md:h-auto md:w-full"
                  />
                )}
                <div>
                  <h2 className="font-display text-xl font-semibold text-foreground">{group.category}</h2>
                  <ul className="mt-4 grid gap-x-8 gap-y-3 sm:grid-cols-2">
                    {group.services.map((service) => (
                      <li key={service.id} className="flex items-end gap-2 text-sm">
                        <span className="text-foreground">
                          {service.name}
                          {service.description ? (
                            <span className="block text-xs text-muted">{service.description}</span>
                          ) : null}
                        </span>
                        <span
                          aria-hidden="true"
                          className="mb-1 h-0 flex-1 border-b border-dotted border-border"
                        />
                        <span className={`shrink-0 font-medium ${accentPrice}`}>
                          ₹{Number(service.price).toFixed(0)}
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}
