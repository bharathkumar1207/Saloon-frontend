import { revealDelay } from "../../../../shared/lib/reveal";
import { websiteRoutes } from "../../../../setup/routes";
import { ButtonLink } from "../../../../shared/components/button/button";
import {
  ClockIcon,
  HomeVisitIcon,
  MapPinIcon,
  ShieldIcon,
} from "../../../../shared/components/icons/marketing-icons";
import { Section, SectionHeading } from "../section/section";

const perks = [
  {
    icon: ClockIcon,
    title: "Your time, your place",
    text: "Pick a date and time that suits you - we confirm by call or WhatsApp.",
  },
  {
    icon: ShieldIcon,
    title: "Same hygiene standard",
    text: "Sanitized tools and the same care we follow in our studio.",
  },
  {
    icon: HomeVisitIcon,
    title: "Full kit, brought to you",
    text: "Our stylists arrive with professional products and equipment.",
  },
  {
    icon: MapPinIcon,
    title: "Pin your location",
    text: "Drop a map pin while booking so our team finds you easily.",
  },
];

export function AtHomeBanner() {
  return (
    <Section tone="dark">
      <div className="grid items-center gap-12 lg:grid-cols-12 lg:gap-16">
        <div className="lg:col-span-5">
          <SectionHeading
            tone="dark"
            eyebrow="Vismaya At Home"
            title="Studio-quality care, at your doorstep."
            description="Can't make it in? Our stylists come to you with the same premium products and attention to detail."
          />
          <div className="mt-9">
            <ButtonLink to={websiteRoutes.booking} variant="inverse">
              Book a home visit
            </ButtonLink>
          </div>
        </div>

        <div className="grid gap-3 sm:grid-cols-2 lg:col-span-7">
          {perks.map((perk, index) => {
            const Icon = perk.icon;
            return (
              <div
                key={perk.title}
                data-reveal
                style={revealDelay(index)}
                className="rounded-3xl border border-white/10 bg-white/[0.04] p-6 transition duration-300 hover:-translate-y-1 hover:bg-white/[0.08] sm:p-7"
              >
                <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-white text-ink-900">
                  <Icon className="h-5 w-5" />
                </div>
                <h3 className="font-display mt-5 text-lg font-semibold text-white">{perk.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-silver-400">{perk.text}</p>
              </div>
            );
          })}
        </div>
      </div>
    </Section>
  );
}
