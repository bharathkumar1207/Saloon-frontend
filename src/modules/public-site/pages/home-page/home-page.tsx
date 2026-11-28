import { HeroSection } from "../../components/hero-section/hero-section";
import { CategoryStrip } from "../../components/category-strip/category-strip";
import { WhyVismaya } from "../../components/why-vismaya/why-vismaya";
import { CategoryShowcase } from "../../components/category-showcase/category-showcase";
import { ForHimHer } from "../../components/for-him-her/for-him-her";
import { SignaturePackages } from "../../components/signature-packages/signature-packages";
import { AtHomeBanner } from "../../components/at-home-banner/at-home-banner";
import { Testimonials } from "../../components/testimonials/testimonials";
import { CtaBand } from "../../components/cta-band/cta-band";
import { useServiceCatalog } from "../../lib/catalog";

export function HomePage() {
  const { groups, status } = useServiceCatalog();

  return (
    <>
      <HeroSection />
      <CategoryStrip />
      <WhyVismaya />
      <CategoryShowcase groups={groups} status={status} />
      <ForHimHer groups={groups} />
      <SignaturePackages groups={groups} />
      <AtHomeBanner />
      <Testimonials />
      <CtaBand />
    </>
  );
}
