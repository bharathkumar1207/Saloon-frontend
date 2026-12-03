import { revealDelay } from "../../../../shared/lib/reveal";
import { websiteRoutes } from "../../../../setup/routes";
import type { ServiceCategoryGroup } from "../../../../shared/lib/group-services";
import { CheckIcon } from "../../../../shared/components/icons/marketing-icons";
import { categoryAccent } from "../../lib/catalog";
import { ArrowLink, Section, SectionHeading } from "../section/section";
import { Link } from "react-router-dom";

const PACKAGES_CATEGORY = "Signature Combos";

// Combo descriptions read like "Haircut + Beard Trim + Head Massage", with
// the catalog's usual "Starting price — may vary…" note sometimes appended.
function includedItems(description: string | null): string[] {
  if (!description) return [];
  const [contents] = description.split(/\.\s+/);
  return contents
    .replace(/\.$/, "")
    .split("+")
    .map((item) => item.trim())
    .filter(Boolean);
}

const audienceLabel = { gold: "For her", silver: "For him", none: "Unisex" };

export function SignaturePackages({ groups }: { groups: ServiceCategoryGroup[] }) {
  const group = groups.find((entry) => entry.category === PACKAGES_CATEGORY);
  if (!group || group.services.length === 0) return null;

  const packages = [...group.services].sort((a, b) => Number(a.price) - Number(b.price));

  return (
    <Section tone="canvas">
      <SectionHeading
        eyebrow="Signature packages"
        title="Curated combos, better value."
        description="Our most-loved services, bundled together for a complete visit."
        action={<ArrowLink to={websiteRoutes.booking}>Book a package</ArrowLink>}
      />

      <div className="mt-10 grid gap-4 sm:grid-cols-2 sm:gap-5 lg:grid-cols-3">
        {packages.map((pkg, index) => {
          const items = includedItems(pkg.description);
          return (
            <article
              data-reveal
              style={revealDelay(index)}
              key={pkg.id}
              className="flex flex-col rounded-3xl bg-white p-7 transition duration-300 hover:-translate-y-0.5 hover:shadow-[0_20px_40px_-24px_rgba(0,0,0,0.25)]"
            >
              <span className="self-start rounded-full bg-canvas px-3 py-1 text-xs font-semibold text-ink-700">
                {audienceLabel[categoryAccent(pkg.name) ?? "none"]}
              </span>
              <h3 className="font-display mt-5 text-xl font-semibold text-ink-900">{pkg.name}</h3>
              {items.length > 0 ? (
                <ul className="mt-4 space-y-2">
                  {items.map((item) => (
                    <li key={item} className="flex items-start gap-2.5 text-sm text-ink-500">
                      <CheckIcon className="mt-0.5 h-4 w-4 shrink-0 text-ink-900" />
                      {item}
                    </li>
                  ))}
                </ul>
              ) : null}
              <div className="mt-auto pt-6">
                <div className="border-t border-ink-100 pt-5">
                  <Link
                    to={websiteRoutes.booking}
                    className="text-sm font-semibold text-ink-900 underline-offset-4 hover:underline"
                  >
                    Book this package →
                  </Link>
                </div>
              </div>
            </article>
          );
        })}
      </div>
    </Section>
  );
}
