import { revealDelay } from "../../../../shared/lib/reveal";
import { websiteRoutes } from "../../../../setup/routes";
import type { ServiceCategoryGroup } from "../../../../shared/lib/group-services";
import menFade from "../../../../assets/stock/style-men-fade.jpg";
import womenWaves from "../../../../assets/stock/style-women-waves.jpg";
import { CheckIcon } from "../../../../shared/components/icons/marketing-icons";
import { categorySlug } from "../../lib/catalog";
import { ArrowLink, Section, SectionHeading } from "../section/section";

const panels = [
  {
    label: "For him",
    category: "Men's Hair & Grooming",
    title: "Sharp cuts & grooming",
    description: "Precision fades, classic cuts and beard work - finished the way you like it.",
    image: menFade,
    imageAlt: "Man with a clean skin fade and styled top",
    highlights: ["Premium haircut & styling", "Beard design & premium shave", "Hair spa & head massage", "Grey coverage"],
  },
  {
    label: "For her",
    category: "Women's Hair",
    title: "Cuts, colour & styling",
    description: "Layered and creative cuts, glossy blow-dries and occasion styling - tailored to your hair.",
    image: womenWaves,
    imageAlt: "Woman with long, glossy brown waves",
    highlights: ["Layer, U / V & creative cuts", "Blow-dry, ironing & curls", "Hair spa & scalp detox", "Global colour & balayage"],
  },
];

export function ForHimHer({ groups }: { groups: ServiceCategoryGroup[] }) {
  return (
    <Section tone="light">
      <SectionHeading
        eyebrow="Unisex expertise"
        title="Tailored for him & her."
        description="Two dedicated menus, one standard of care - stylists who specialise in what you come in for."
      />

      <div className="mt-10 grid gap-5 lg:grid-cols-2">
        {panels.map((panel, index) => {
          const group = groups.find((entry) => entry.category === panel.category);
          return (
            <article
              key={panel.label}
              id={index === 0 ? "for-him" : "for-her"}
              data-reveal
              style={revealDelay(index, 140)}
              className="group grid gap-2 rounded-3xl bg-canvas p-2.5 sm:grid-cols-5"
            >
              <div className="overflow-hidden rounded-2xl sm:col-span-2">
                <img
                  src={panel.image}
                  alt={panel.imageAlt}
                  loading="lazy"
                  className="aspect-[4/5] w-full object-cover transition-transform duration-[1200ms] ease-out group-hover:scale-[1.05] sm:h-full"
                />
              </div>
              <div className="flex flex-col p-5 sm:col-span-3 sm:p-6">
                <span className="self-start rounded-full bg-white px-3 py-1 text-xs font-semibold text-ink-900">
                  {panel.label}
                </span>
                <h3 className="font-display mt-4 text-2xl font-semibold text-ink-900">{panel.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-ink-500">{panel.description}</p>
                <ul className="mt-5 space-y-2.5">
                  {panel.highlights.map((highlight) => (
                    <li key={highlight} className="flex items-start gap-3 text-sm text-ink-700">
                      <CheckIcon className="mt-0.5 h-4 w-4 shrink-0 text-ink-900" />
                      {highlight}
                    </li>
                  ))}
                </ul>
                <div className="mt-auto pt-8">
                  <div className="flex flex-wrap items-center justify-between gap-4 border-t border-ink-200/70 pt-5">
                    <p className="text-sm text-ink-500">
                      {group ? `${group.services.length} services` : "Full menu"}
                    </p>
                    <ArrowLink to={`${websiteRoutes.services}#${categorySlug(panel.category)}`}>
                      See menu
                    </ArrowLink>
                  </div>
                </div>
              </div>
            </article>
          );
        })}
      </div>
    </Section>
  );
}
