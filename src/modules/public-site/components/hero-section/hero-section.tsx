import type { CSSProperties } from "react";
import { Link } from "react-router-dom";
import { websiteRoutes } from "../../../../setup/routes";
import manPortrait from "../../../../assets/stock/hero-man-styled.jpg";
import womanPortrait from "../../../../assets/stock/hero-woman-styled.jpg";
import { ButtonLink } from "../../../../shared/components/button/button";
import { containerClasses, Eyebrow } from "../section/section";
import { categorySlug } from "../../lib/catalog";

const enter = (ms: number) => ({ "--enter-delay": `${ms}ms` }) as CSSProperties;

const stats = [
  { value: "120+", label: "Services" },
  { value: "9", label: "Specialities" },
  { value: "2", label: "Ways to visit" },
];

const portraits = [
  {
    src: manPortrait,
    alt: "Man with a sharp, styled pompadour fade",
    label: "For him",
    to: `${websiteRoutes.services}#${categorySlug("Men's Hair & Grooming")}`,
  },
  {
    src: womanPortrait,
    alt: "Woman with soft, glossy styled waves",
    label: "For her",
    to: `${websiteRoutes.services}#${categorySlug("Women's Hair")}`,
  },
];

export function HeroSection() {
  return (
    <section className="bg-white">
      <div
        className={`${containerClasses} grid items-center gap-10 py-12 sm:py-16 lg:grid-cols-12 lg:gap-12 lg:py-20`}
      >
        <div className="lg:col-span-6">
          <div className="hero-enter" style={enter(0)}>
            <Eyebrow>Unisex salon · Visakhapatnam</Eyebrow>
          </div>
          <h1 style={enter(120)} className="hero-enter font-display mt-6 text-[2.75rem] leading-[1.02] font-semibold tracking-[-0.035em] text-ink-900 sm:text-6xl xl:text-7xl">
            The art of being spellbound.
          </h1>
          <p style={enter(240)} className="hero-enter mt-6 max-w-xl text-lg leading-relaxed text-ink-500">
            Expert cuts, colour, skin and beauty care for men and women - in our studio for
            community residents, or at your doorstep with Vismaya At Home.
          </p>
          <div style={enter(360)} className="hero-enter mt-9 flex flex-col gap-3 sm:flex-row">
            <ButtonLink to={websiteRoutes.booking} variant="primary">
              Book an appointment
            </ButtonLink>
            <ButtonLink to={websiteRoutes.services} variant="outline">
              Explore services
            </ButtonLink>
          </div>
          <div style={enter(480)} className="hero-enter mt-10 grid max-w-md grid-cols-3 gap-6 border-t border-ink-100 pt-8">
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
              <div
                key={portrait.label}
                style={enter(200 + index * 180)}
                className={`hero-portrait-enter ${index === 1 ? "mt-12 sm:mt-16" : ""}`}
              >
                <div className="hero-float" style={{ animationDelay: `${index * -3.5}s` }}>
                  {/* Tap a portrait to jump to that menu on the Services page. */}
                  <Link
                    to={portrait.to}
                    aria-label={`${portrait.label} - see services`}
                    className="group relative block overflow-hidden rounded-3xl bg-ink-100 shadow-[0_30px_60px_-35px_rgba(0,0,0,0.45)] transition-shadow duration-500 hover:shadow-[0_40px_70px_-30px_rgba(0,0,0,0.55)]"
                  >
                    <img
                      src={portrait.src}
                      alt={portrait.alt}
                      className="aspect-[4/5] w-full object-cover transition-transform duration-[1200ms] ease-out group-hover:scale-[1.06]"
                      fetchPriority={index === 0 ? "high" : undefined}
                    />
                    <span className="absolute inset-0 bg-gradient-to-t from-black/35 via-transparent to-transparent opacity-0 transition-opacity duration-500 group-hover:opacity-100" />
                    <span className="absolute bottom-3 left-3 inline-flex items-center gap-1.5 rounded-full bg-white/90 px-3 py-1.5 text-xs font-semibold text-ink-900 backdrop-blur-sm transition-all duration-300 group-hover:bg-white group-hover:pr-4 sm:bottom-4 sm:left-4">
                      {portrait.label}
                      <span
                        aria-hidden="true"
                        className="inline-block transition-transform duration-300 group-hover:translate-x-1"
                      >
                        →
                      </span>
                    </span>
                  </Link>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
