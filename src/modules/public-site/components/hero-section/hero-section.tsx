import { websiteRoutes } from "../../../../setup/routes";
import manPortrait from "../../../../assets/stock/hero-man-styled.jpg";
import womanPortrait from "../../../../assets/stock/hero-woman-styled.jpg";
import { ButtonLink } from "../../../../shared/components/button/button";
import { containerClasses, Eyebrow } from "../section/section";

const stats = [
  { value: "120+", label: "Services" },
  { value: "9", label: "Specialities" },
  { value: "2", label: "Ways to visit" },
];

const portraits = [
  { src: manPortrait, alt: "Man with a sharp, styled pompadour fade", label: "For him" },
  { src: womanPortrait, alt: "Woman with soft, glossy styled waves", label: "For her" },
];

export function HeroSection() {
  return (
    <section className="bg-white">
      <div
        className={`${containerClasses} grid items-center gap-10 py-12 sm:py-16 lg:grid-cols-12 lg:gap-12 lg:py-20`}
      >
        <div className="lg:col-span-6">
          <Eyebrow>Unisex salon · Visakhapatnam</Eyebrow>
          <h1 className="font-display mt-6 text-[2.75rem] leading-[1.02] font-semibold tracking-[-0.035em] text-ink-900 sm:text-6xl xl:text-7xl">
            The art of being spellbound.
          </h1>
          <p className="mt-6 max-w-xl text-lg leading-relaxed text-ink-500">
            Expert cuts, colour, skin and beauty care for men and women - in our studio for
            community residents, or at your doorstep with Vismaya At Home.
          </p>
          <div className="mt-9 flex flex-col gap-3 sm:flex-row">
            <ButtonLink to={websiteRoutes.booking} variant="primary">
              Book an appointment
            </ButtonLink>
            <ButtonLink to={websiteRoutes.services} variant="outline">
              Explore services
            </ButtonLink>
          </div>
          <div className="mt-10 grid max-w-md grid-cols-3 gap-6 border-t border-ink-100 pt-8">
            {stats.map((stat) => (
              <div key={stat.label}>
                <p className="font-display text-3xl font-semibold tracking-tight text-ink-900 sm:text-4xl">
                  {stat.value}
                </p>
                <p className="mt-1 text-sm text-ink-500">{stat.label}</p>
              </div>
            ))}
          </div>
        </div>

        <div className="lg:col-span-6">
          <div className="mx-auto grid max-w-lg grid-cols-2 items-start gap-4 sm:gap-5 lg:mr-0 lg:max-w-xl">
            {portraits.map((portrait, index) => (
              <figure
                key={portrait.label}
                className={`relative overflow-hidden rounded-3xl bg-ink-100 ${index === 1 ? "mt-12 sm:mt-16" : ""}`}
              >
                <img
                  src={portrait.src}
                  alt={portrait.alt}
                  className="aspect-[4/5] w-full object-cover"
                  fetchPriority={index === 0 ? "high" : undefined}
                />
                <figcaption className="absolute bottom-3 left-3 rounded-full bg-white/90 px-3 py-1.5 text-xs font-semibold text-ink-900 backdrop-blur-sm sm:bottom-4 sm:left-4">
                  {portrait.label}
                </figcaption>
              </figure>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
