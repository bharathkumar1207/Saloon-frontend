import { revealDelay } from "../../../../shared/lib/reveal";
import aboutImage from "../../../../assets/stock/about-team-styling.jpg";
import barbershop from "../../../../assets/stock/gallery-barbershop.jpg";
import skinCare from "../../../../assets/stock/category-skin-care.jpg";
import flatlay from "../../../../assets/stock/gallery-flatlay.jpg";
import {
  SparkleIcon,
  ShieldIcon,
  HeartIcon,
  LeafIcon,
} from "../../../../shared/components/icons/marketing-icons";
import { CtaBand } from "../../components/cta-band/cta-band";
import { HeaderPhotos, PageHeader, Section, SectionHeading } from "../../components/section/section";

const values = [
  {
    icon: SparkleIcon,
    title: "Premium",
    description: "Quality products and techniques for every service.",
  },
  {
    icon: ShieldIcon,
    title: "Hygienic",
    description: "Clean tools and sanitized stations, every time.",
  },
  {
    icon: HeartIcon,
    title: "Professional",
    description: "Trained stylists who take pride in their craft.",
  },
  {
    icon: LeafIcon,
    title: "Affordable",
    description: "Premium care that doesn't break the bank.",
  },
];

const stats = [
  { value: "120+", label: "Services" },
  { value: "9", label: "Specialities" },
  { value: "2", label: "Ways to visit" },
  { value: "1", label: "Standard of care" },
];

const process = [
  {
    step: "01",
    title: "Tell Us What You Need",
    description: "Browse our services and book online, or just call - in-studio or at home.",
  },
  {
    step: "02",
    title: "We Confirm Your Slot",
    description: "Our team reaches out by phone or WhatsApp to lock in your date and time.",
  },
  {
    step: "03",
    title: "Relax & Get Styled",
    description: "Sanitized tools, premium products, and a stylist who listens to you.",
  },
  {
    step: "04",
    title: "Leave Spellbound",
    description: "Walk out (or wave us off) looking and feeling your absolute best.",
  },
];

export function AboutPage() {
  return (
    <>
      <PageHeader
        eyebrow="Our story"
        title="About Vismaya"
        description="Premium hair, skin and beauty care - built for our community in Visakhapatnam."
        aside={<HeaderPhotos images={[barbershop, skinCare, flatlay]} />}
      />

      <Section tone="light">
        <div className="grid items-center gap-12 lg:grid-cols-2 lg:gap-16">
          <img
            src={aboutImage}
            alt="Vismaya stylist at work"
            className="aspect-square w-full max-w-xl rounded-3xl object-cover"
          />
          <div>
            <SectionHeading eyebrow="Who we are" title="Premium care, close to home." />
            <p className="mt-5 max-w-xl leading-relaxed text-muted">
              Vismaya Unisex Salon brings hair, skin, nails, makeup, and spa care to our gated
              community in Visakhapatnam - in our studio, or at your door with Vismaya At Home. Our
              promise is simple: premium, hygienic, professional, and affordable care.
            </p>

            <div className="mt-10 grid grid-cols-2 gap-3 sm:grid-cols-4">
              {stats.map((stat) => (
                <div key={stat.label} className="rounded-2xl bg-canvas px-4 py-5">
                  <p className="font-display text-3xl font-semibold tracking-tight text-ink-900">{stat.value}</p>
                  <p className="mt-1 text-sm leading-tight text-ink-500">
                    {stat.label}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </Section>

      <Section tone="canvas">
        <SectionHeading eyebrow="Our values" title="Why choose Vismaya." />
        <div className="mt-10 grid gap-4 sm:grid-cols-2 sm:gap-6 lg:grid-cols-4">
          {values.map((value, index) => {
            const Icon = value.icon;
            return (
              <div
                key={value.title}
                data-reveal
                style={revealDelay(index)}
                className="rounded-3xl bg-white p-7 text-center transition duration-300 hover:-translate-y-1 hover:shadow-[0_20px_40px_-24px_rgba(0,0,0,0.2)]"
              >
                <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-canvas text-ink-900">
                  <Icon className="h-5 w-5" />
                </div>
                <h3 className="font-display mt-5 text-xl font-semibold text-foreground">{value.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-muted">{value.description}</p>
              </div>
            );
          })}
        </div>
      </Section>

      <Section tone="light">
        <SectionHeading eyebrow="How it works" title="Your visit, start to finish." />
        <ol className="mt-10 grid gap-x-8 gap-y-10 sm:grid-cols-2 lg:grid-cols-4">
          {process.map((item, index) => (
            <li key={item.step} data-reveal style={revealDelay(index)} className="rounded-3xl bg-canvas p-7">
              <span className="font-display text-sm font-semibold text-ink-400">Step {item.step}</span>
              <h3 className="font-display mt-3 text-xl font-semibold text-ink-900">{item.title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-muted">{item.description}</p>
            </li>
          ))}
        </ol>
      </Section>

      <CtaBand title="Find us in Visakhapatnam." />
    </>
  );
}
