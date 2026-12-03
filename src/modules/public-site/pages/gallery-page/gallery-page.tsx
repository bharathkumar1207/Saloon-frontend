import { revealDelay } from "../../../../shared/lib/reveal";
import { useState } from "react";
import brightInterior from "../../../../assets/stock/gallery-bright-interior.jpg";
import modernSalon from "../../../../assets/stock/gallery-modern-salon.jpg";
import barbershop from "../../../../assets/stock/gallery-barbershop.jpg";
import salonInterior from "../../../../assets/stock/hero-salon-interior.jpg";
import hairWash from "../../../../assets/stock/gallery-hair-wash.jpg";
import flatlay from "../../../../assets/stock/gallery-flatlay.jpg";
import teamStyling from "../../../../assets/stock/about-team-styling.jpg";
import womensHair from "../../../../assets/stock/category-womens-hair.jpg";
import mensHair from "../../../../assets/stock/category-mens-hair.jpg";
import makeup from "../../../../assets/stock/category-makeup.jpg";
import nails from "../../../../assets/stock/category-nails.jpg";
import spa from "../../../../assets/stock/category-spa.jpg";
import { CtaBand } from "../../components/cta-band/cta-band";
import { HeaderPhotos, PageHeader, Section } from "../../components/section/section";

type GalleryFilter = "all" | "studio" | "hair" | "beauty";

const filters: { value: GalleryFilter; label: string }[] = [
  { value: "all", label: "All" },
  { value: "studio", label: "Our studio" },
  { value: "hair", label: "Hair" },
  { value: "beauty", label: "Beauty & spa" },
];

// Every source photo here is a square (500–900px), so the grid is square
// too — nothing gets cropped into a different shape or upscaled.
const galleryPhotos: { src: string; alt: string; caption: string; group: Exclude<GalleryFilter, "all"> }[] = [
  { src: brightInterior, alt: "Bright, modern salon interior", caption: "The Studio", group: "studio" },
  { src: teamStyling, alt: "Stylist blow-drying a client's hair", caption: "Blow-Dry & Styling", group: "hair" },
  { src: modernSalon, alt: "Styling stations with round mirrors", caption: "Styling Stations", group: "studio" },
  { src: mensHair, alt: "Barber trimming a client's beard", caption: "Beard Grooming", group: "hair" },
  { src: makeup, alt: "Makeup brushes and products", caption: "Makeup", group: "beauty" },
  { src: barbershop, alt: "Men's styling area with window light", caption: "Men's Lounge", group: "studio" },
  { src: womensHair, alt: "Stylist styling a client's hair", caption: "Women's Hair", group: "hair" },
  { src: nails, alt: "Manicure in progress", caption: "Nail Care", group: "beauty" },
  { src: salonInterior, alt: "Salon chairs facing a mirrored wall", caption: "Hair Stations", group: "studio" },
  { src: spa, alt: "Relaxing spa massage", caption: "Spa & Relaxation", group: "beauty" },
  { src: hairWash, alt: "Client at the hair wash station", caption: "Hair Wash & Spa", group: "hair" },
  { src: flatlay, alt: "Professional styling tools", caption: "Our Tools", group: "studio" },
];

export function GalleryPage() {
  const [filter, setFilter] = useState<GalleryFilter>("all");
  const photos = filter === "all" ? galleryPhotos : galleryPhotos.filter((photo) => photo.group === filter);

  return (
    <>
      <PageHeader
        eyebrow="Our space"
        title="Gallery"
        description="A look inside our studio - the spaces, tools and craft behind every Vismaya visit."
        aside={<HeaderPhotos images={[brightInterior, teamStyling, makeup]} />}
      />

      <Section tone="light">
        <div role="tablist" aria-label="Filter photos" className="flex flex-wrap gap-2">
          {filters.map((option) => {
            const isActive = option.value === filter;
            return (
              <button
                key={option.value}
                type="button"
                role="tab"
                aria-selected={isActive}
                onClick={() => setFilter(option.value)}
                className={`rounded-full px-4 py-2 text-sm font-medium transition ${
                  isActive ? "bg-ink-900 text-white" : "bg-canvas text-ink-600 hover:bg-ink-100 hover:text-ink-900"
                }`}
              >
                {option.label}
              </button>
            );
          })}
        </div>

        <div className="mt-8 grid grid-cols-2 gap-2 sm:gap-4 md:grid-cols-3 lg:grid-cols-4">
          {photos.map((photo, index) => (
            <figure key={photo.src} data-reveal="zoom" style={revealDelay(index % 6, 70)} className="group relative aspect-square overflow-hidden rounded-2xl bg-ink-100 sm:rounded-3xl">
              <img
                src={photo.src}
                alt={photo.alt}
                loading="lazy"
                className="h-full w-full object-cover transition duration-500 ease-out group-hover:scale-105"
              />
              <figcaption className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-ink-900/85 to-transparent px-4 pt-10 pb-3.5 text-sm font-medium text-white opacity-100 transition duration-300 sm:opacity-0 sm:group-hover:opacity-100">
                {photo.caption}
              </figcaption>
            </figure>
          ))}
        </div>
      </Section>

      <CtaBand />
    </>
  );
}
