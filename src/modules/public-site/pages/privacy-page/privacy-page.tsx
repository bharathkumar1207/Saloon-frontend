import { PageHeader, Section } from "../../components/section/section";
import {
  BRAND_NAME,
  COMPANY_NAME,
  CONTACT_ADDRESS,
  CONTACT_EMAIL,
  CONTACT_PHONE_DISPLAY,
} from "../../../../setup/site-config";

// Plain-language privacy notice (DPDP Act 2023). Have it reviewed before
// launch; keep in step with the consent page wording.
const LAST_UPDATED = "28 November 2026";

const sections: { title: string; body: string[] }[] = [
  {
    title: "Who we are",
    body: [
      `${BRAND_NAME} is a unit of ${COMPANY_NAME}, ${CONTACT_ADDRESS}. ${COMPANY_NAME} is responsible for the personal data described here.`,
    ],
  },
  {
    title: "What we collect",
    body: [
      "Your name, mobile number and (if you give it) email address.",
      "Your address, only if you book a service at home.",
      "The services you take, your bills and payments, your appointments, and any message or review you send us.",
    ],
  },
  {
    title: "Why we use it",
    body: [
      "To book and provide your services, prepare your bill and keep records the law requires (for example GST).",
      "With your consent: to send your bills, receipts and appointment updates on WhatsApp.",
      "Only if you opt in: offers and updates on WhatsApp or email, and requests to review your visit.",
    ],
  },
  {
    title: "Your consent and choices",
    body: [
      "We ask for your consent through a personal link sent to your WhatsApp. Your answer is saved with the date, time and language you chose.",
      "Offers are always optional and off unless you switch them on. You can change or withdraw your consent at any time - use your link again, reply STOP to our WhatsApp messages, or tell us at the salon.",
    ],
  },
  {
    title: "Sharing and security",
    body: [
      "We never sell your details. They are used only by our team, and by service providers that run our systems for us (such as hosting and WhatsApp/email delivery).",
      "Access to our system is limited to staff who need it, protected by passwords and secure connections.",
    ],
  },
  {
    title: "How long we keep it",
    body: [
      "Bills and payment records are kept for as long as tax law requires (currently about six years). Other details are kept while you are our customer and deleted or anonymised when no longer needed or when you ask, unless the law requires us to keep them.",
    ],
  },
  {
    title: "Your rights",
    body: [
      "You can ask to see the data we hold about you, correct it, or have it erased (except what we must keep by law), and you can withdraw consent at any time.",
      `To do this, or to raise a concern, contact us at ${CONTACT_EMAIL} or ${CONTACT_PHONE_DISPLAY}. We will respond as soon as possible. If you are not satisfied, you may approach the Data Protection Board of India.`,
    ],
  },
];

export function PrivacyPage() {
  return (
    <>
      <PageHeader
        eyebrow="Privacy"
        title="Privacy policy"
        description={`How we collect, use and protect your personal data. Last updated ${LAST_UPDATED}.`}
      />
      <Section>
        <div className="mx-auto flex max-w-3xl flex-col gap-10">
          {sections.map((section) => (
            <div key={section.title}>
              <h2 className="text-xl font-semibold text-ink-900">{section.title}</h2>
              <ul className="mt-3 flex flex-col gap-2.5">
                {section.body.map((line) => (
                  <li key={line} className="text-[0.95rem] leading-relaxed text-ink-600">
                    {line}
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </Section>
    </>
  );
}
