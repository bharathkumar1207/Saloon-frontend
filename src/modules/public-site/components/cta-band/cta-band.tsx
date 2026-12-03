import { websiteRoutes } from "../../../../setup/routes";
import { CONTACT_PHONE_DISPLAY, CONTACT_PHONE_TEL, CONTACT_WHATSAPP_URL } from "../../../../setup/site-config";
import { ButtonAnchor, ButtonLink } from "../../../../shared/components/button/button";
import { PhoneIcon, WhatsappChatIcon } from "../../../../shared/components/icons/marketing-icons";
import { Section, SectionHeading } from "../section/section";

type CtaBandProps = {
  title?: string;
  description?: string;
};

export function CtaBand({
  title = "Ready to be spellbound?",
  description = "Book online in under a minute, or reach us directly - we'll confirm your slot by call or WhatsApp.",
}: CtaBandProps) {
  return (
    <Section tone="canvas">
      <div data-reveal className="flex flex-col items-center">
        <SectionHeading align="center" eyebrow="Book your visit" title={title} description={description} />
        <div className="mt-9 flex w-full flex-col gap-3 sm:w-auto sm:flex-row">
          <ButtonLink to={websiteRoutes.booking} variant="primary">
            Book an appointment
          </ButtonLink>
          <ButtonAnchor href={CONTACT_PHONE_TEL} variant="outline" className="gap-2">
            <PhoneIcon className="h-4 w-4" />
            Call us
          </ButtonAnchor>
          <ButtonAnchor
            href={CONTACT_WHATSAPP_URL}
            target="_blank"
            rel="noreferrer"
            variant="outline"
            className="gap-2"
          >
            <WhatsappChatIcon className="h-4 w-4" />
            WhatsApp
          </ButtonAnchor>
        </div>
        <p className="mt-5 text-xs tracking-wide text-muted">{CONTACT_PHONE_DISPLAY}</p>
      </div>
    </Section>
  );
}
