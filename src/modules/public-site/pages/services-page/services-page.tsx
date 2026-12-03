import { useEffect, useRef, useState } from "react";
import { useLocation } from "react-router-dom";
import type { ServiceCategoryGroup } from "../../../../shared/lib/group-services";
import { CONTACT_PHONE_DISPLAY } from "../../../../setup/site-config";
import { CategoryMedia } from "../../components/category-media/category-media";
import { CtaBand } from "../../components/cta-band/cta-band";
import { containerClasses, HeaderStats, PageHeader } from "../../components/section/section";
import {
  categorySlug,
  sharedDescription,
  withoutPriceNote,
  useServiceCatalog,
} from "../../lib/catalog";

// Navbar (h-16 / sm:h-20) + this page's sticky category bar sit above each
// category heading, so anchors and the active-category check offset by it.
const ACTIVE_OFFSET_PX = 200;

// Phones: a category row that opens to show its services. From tablet size
// up the services are always visible and the row is just a heading.
function CategoryBlock({
  group,
  isOpen,
  onToggle,
}: {
  group: ServiceCategoryGroup;
  isOpen: boolean;
  onToggle: () => void;
}) {
  const slug = categorySlug(group.category);
  const note = withoutPriceNote(sharedDescription(group));

  return (
    <div
      id={slug}
      data-reveal
      className="grid scroll-mt-36 border-t border-ink-100 py-4 first:border-t-0 first:pt-0 sm:scroll-mt-40 md:gap-8 md:py-16 lg:grid-cols-12 lg:gap-14"
    >
      <aside className="lg:col-span-4">
        <button
          type="button"
          onClick={onToggle}
          aria-expanded={isOpen}
          aria-controls={`${slug}-services`}
          className="flex w-full items-center gap-4 text-left md:hidden"
        >
          <CategoryMedia group={group} className="w-16 shrink-0 rounded-2xl" />
          <span className="min-w-0 flex-1">
            <span className="font-display block text-lg leading-tight font-semibold text-foreground">
              {group.category}
            </span>
            <span className="mt-1 block text-sm text-ink-500">{group.services.length} services</span>
          </span>
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-canvas text-ink-900">
            <svg
              aria-hidden="true"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth={2}
              className={`h-4 w-4 transition-transform duration-300 ${isOpen ? "rotate-180" : ""}`}
            >
              <path strokeLinecap="round" strokeLinejoin="round" d="m6 9 6 6 6-6" />
            </svg>
          </span>
        </button>

        <div className="hidden items-center gap-5 md:flex lg:sticky lg:top-44 lg:block">
          <CategoryMedia group={group} className="w-24 shrink-0 rounded-2xl sm:w-32 lg:w-full lg:rounded-3xl" />
          <div className="min-w-0 lg:mt-6">
            <p className="eyebrow text-ink-500">{group.services.length} services</p>
            <h2 className="font-display mt-2 text-2xl leading-tight font-semibold text-foreground sm:text-3xl">
              {group.category}
            </h2>
            {note ? <p className="mt-3 hidden text-xs leading-relaxed text-muted lg:block">{note}</p> : null}
          </div>
        </div>
      </aside>

      <div
        id={`${slug}-services`}
        className={`lg:col-span-8 ${isOpen ? "page-enter max-md:pt-3" : "max-md:hidden"}`}
      >
        <ul className="grid sm:grid-cols-2 sm:gap-x-10">
          {group.services.map((service) => {
            const description = withoutPriceNote(service.description);
            const ownNote = description && description !== note ? description : null;
            return (
              <li key={service.id} className="border-b border-ink-100 py-4">
                <p className="text-[0.95rem] font-medium text-foreground">{service.name}</p>
                {ownNote ? <p className="mt-1 text-xs leading-relaxed text-muted">{ownNote}</p> : null}
              </li>
            );
          })}
        </ul>
        {note ? <p className="mt-4 text-xs leading-relaxed text-muted lg:hidden">{note}</p> : null}
      </div>
    </div>
  );
}

export function ServicesPage() {
  const { groups, status } = useServiceCatalog();
  const { hash } = useLocation();
  const [activeSlug, setActiveSlug] = useState<string | null>(null);
  // Phones only: categories opened or closed by tapping. A link straight to a
  // category (#womens-hair) starts with that one open.
  const [toggled, setToggled] = useState<Record<string, boolean>>({});
  const navRef = useRef<HTMLDivElement>(null);
  const hashSlug = decodeURIComponent(hash.slice(1));
  const isCategoryOpen = (slug: string) => toggled[slug] ?? slug === hashSlug;
  const setCategoryOpen = (slug: string, open: boolean) => setToggled((current) => ({ ...current, [slug]: open }));

  const slugs = groups.map((group) => categorySlug(group.category));
  const currentSlug = activeSlug ?? slugs[0] ?? null;
  const totalServices = groups.reduce((count, group) => count + group.services.length, 0);

  // A link like /services#womens-hair arrives before the catalog has
  // rendered, so the browser's own anchor jump has nothing to land on yet.
  useEffect(() => {
    if (status !== "ready" || !hash) return;
    document.getElementById(decodeURIComponent(hash.slice(1)))?.scrollIntoView();
  }, [status, hash]);

  useEffect(() => {
    if (status !== "ready") return;
    const ids = groups.map((group) => categorySlug(group.category));
    function updateActive() {
      let current = ids[0];
      for (const id of ids) {
        const element = document.getElementById(id);
        if (element && element.getBoundingClientRect().top <= ACTIVE_OFFSET_PX) current = id;
      }
      setActiveSlug(current);
    }
    window.addEventListener("scroll", updateActive, { passive: true });
    return () => window.removeEventListener("scroll", updateActive);
  }, [status, groups]);

  useEffect(() => {
    const nav = navRef.current;
    if (!nav || !currentSlug) return;
    const pill = nav.querySelector<HTMLElement>(`[data-slug="${currentSlug}"]`);
    if (pill) {
      nav.scrollTo({ left: pill.offsetLeft - nav.clientWidth / 2 + pill.clientWidth / 2, behavior: "smooth" });
    }
  }, [currentSlug]);

  return (
    <>
      <PageHeader
        eyebrow="Our menu"
        title="Our services"
        description="Hair, skin, nails, makeup and spa care for men and women. Ask our team for pricing - it depends on your hair, the products and the technique."
        aside={
          status === "ready" && groups.length > 0 ? (
            <HeaderStats
              stats={[
                { value: totalServices, label: "Services" },
                { value: groups.length, label: "Specialities" },
                { value: "M & W", label: "Unisex menu" },
              ]}
            />
          ) : null
        }
      />

      {status === "ready" && groups.length > 0 ? (
        <div className="sticky top-16 z-30 border-b border-ink-100 bg-white/90 backdrop-blur-md sm:top-20">
          <div
            ref={navRef}
            className={`${containerClasses} flex gap-2 overflow-x-auto py-3 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden`}
          >
            {groups.map((group) => {
              const slug = categorySlug(group.category);
              const isActive = slug === currentSlug;
              return (
                <a
                  key={slug}
                  href={`#${slug}`}
                  onClick={() => setCategoryOpen(slug, true)}
                  data-slug={slug}
                  aria-current={isActive ? "true" : undefined}
                  className={`shrink-0 rounded-full px-4 py-2 text-sm font-medium whitespace-nowrap transition ${
                    isActive ? "bg-ink-900 text-white" : "bg-canvas text-ink-600 hover:bg-ink-100 hover:text-ink-900"
                  }`}
                >
                  {group.category}
                </a>
              );
            })}
          </div>
        </div>
      ) : null}

      <section className="bg-white">
        <div className={`${containerClasses} py-8 sm:py-14 md:py-20`}>
          {status === "loading" ? (
            <div className="grid animate-pulse gap-10 lg:grid-cols-12">
              <div className="aspect-square rounded-3xl bg-ink-100 lg:col-span-4" />
              <div className="space-y-4 lg:col-span-8">
                {Array.from({ length: 8 }, (_, index) => (
                  <div key={index} className="h-10 rounded-lg bg-ink-100" />
                ))}
              </div>
            </div>
          ) : status === "error" || groups.length === 0 ? (
            <div className="mx-auto max-w-lg py-10 text-center">
              <h2 className="font-display text-2xl font-semibold text-foreground">Our menu is being updated</h2>
              <p className="mt-3 text-sm text-muted">
                We couldn't load our services just now. Call or WhatsApp us on {CONTACT_PHONE_DISPLAY} and
                we'll help you choose.
              </p>
            </div>
          ) : (
            groups.map((group) => {
              const slug = categorySlug(group.category);
              return (
                <CategoryBlock
                  key={group.category}
                  group={group}
                  isOpen={isCategoryOpen(slug)}
                  onToggle={() => setCategoryOpen(slug, !isCategoryOpen(slug))}
                />
              );
            })
          )}
        </div>
      </section>

      <CtaBand
        title="Not sure what to choose?"
        description="Tell us what you're looking for and our stylists will recommend the right service for your hair and skin."
      />
    </>
  );
}
