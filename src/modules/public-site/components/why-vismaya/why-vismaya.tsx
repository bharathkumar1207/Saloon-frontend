import { revealDelay } from "../../../../shared/lib/reveal";
import { ShieldIcon, SparkleIcon, ClockIcon, HeartIcon } from "../../../../shared/components/icons/marketing-icons";
import { Section, SectionHeading } from "../section/section";

const points = [
  {
    icon: ShieldIcon,
    title: "Hygienic & safe",
    description: "Sanitized stations and fresh tools for every single client, every single time.",
  },
  {
    icon: SparkleIcon,
    title: "Premium products",
    description: "Only trusted, professional-grade brands touch your hair, skin, and nails.",
  },
  {
    icon: ClockIcon,
    title: "On your schedule",
    description: "Visit our studio, or have our team arrive at your door with Vismaya At Home.",
  },
  {
    icon: HeartIcon,
    title: "Community trusted",
    description: "Built for our gated community - personal care from people who know you.",
  },
];

export function WhyVismaya() {
  return (
    <Section tone="light">
      <SectionHeading
        eyebrow="Why Vismaya"
        title="Beauty that cares back."
        description="Four simple promises behind every visit - the reason our clients keep coming back, and keep sending us their friends."
      />

      <div className="mt-10 grid gap-4 sm:grid-cols-2 sm:gap-5 lg:grid-cols-4">
        {points.map((point, index) => {
          const Icon = point.icon;
          return (
            <div
              key={point.title}
              data-reveal
              style={revealDelay(index)}
              className="rounded-3xl bg-canvas p-7 transition duration-300 hover:-translate-y-1 hover:shadow-[0_20px_40px_-24px_rgba(0,0,0,0.2)]"
            >
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-white text-ink-900 shadow-sm">
                <Icon className="h-5 w-5" />
              </div>
              <h3 className="font-display mt-6 text-xl font-semibold text-ink-900">{point.title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-ink-500">{point.description}</p>
            </div>
          );
        })}
      </div>
    </Section>
  );
}
