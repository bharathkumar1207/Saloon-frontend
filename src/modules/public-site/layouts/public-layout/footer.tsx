import { BRAND_NAME, COMPANY_LINE } from "../../../../setup/site-config";
import { Link } from "react-router-dom";
import {
  CONTACT_ADDRESS,
  CONTACT_EMAIL,
  CONTACT_PHONE_DISPLAY,
  CONTACT_PHONE_TEL,
  CONTACT_WHATSAPP_URL,
  INSTAGRAM_HANDLE,
  INSTAGRAM_URL,
} from "../../../../setup/site-config";
import { websiteRoutes } from "../../../../setup/routes";
import logo from "../../../../assets/logo-dark.png";
import { InstagramIcon, MailIcon, MapPinIcon, PhoneIcon, WhatsappChatIcon } from "../../../../shared/components/icons/marketing-icons";
import { containerClasses } from "../../components/section/section";

const footerLinks = [
  { label: "Services", to: websiteRoutes.services },
  { label: "Gallery", to: websiteRoutes.gallery },
  { label: "About Us", to: websiteRoutes.about },
  { label: "Book an Appointment", to: websiteRoutes.booking },
  { label: "Contact", to: websiteRoutes.contact },
  { label: "Privacy Policy", to: websiteRoutes.privacy },
];

export function Footer() {
  return (
    <footer className="bg-ink-900 text-silver-300">
      <div className={`${containerClasses} grid gap-12 py-16 sm:grid-cols-2 lg:grid-cols-12 lg:gap-8`}>
        <div className="lg:col-span-5">
          <div className="flex items-center gap-3">
            <img src={logo} alt="" aria-hidden="true" className="h-10 w-auto" />
            <span className="font-display text-2xl font-bold tracking-tight text-white">Vismaya</span>
          </div>
          <p className="mt-5 text-sm font-medium text-silver-300">The art of being spellbound.</p>
          <p className="mt-4 max-w-sm text-sm leading-relaxed text-silver-400">
            V4U - Vismaya For You. Premium hair, skin and beauty care for our gated community, and
            anywhere in our service area with Vismaya At Home.
          </p>
        </div>

        <div className="lg:col-span-3">
          <p className="eyebrow text-silver-500">Explore</p>
          <ul className="mt-5 flex flex-col gap-3 text-sm">
            {footerLinks.map((link) => (
              <li key={link.to}>
                <Link to={link.to} className="transition hover:text-white">
                  {link.label}
                </Link>
              </li>
            ))}
          </ul>
        </div>

        <div className="sm:col-span-2 lg:col-span-4">
          <p className="eyebrow text-silver-500">Reach Us</p>
          <ul className="mt-5 flex flex-col gap-4 text-sm">
            <li className="flex items-start gap-3">
              <MapPinIcon className="mt-0.5 h-4 w-4 shrink-0 text-white" />
              <span>{CONTACT_ADDRESS}</span>
            </li>
            <li className="flex items-start gap-3">
              <PhoneIcon className="mt-0.5 h-4 w-4 shrink-0 text-white" />
              <a href={CONTACT_PHONE_TEL} className="transition hover:text-white">
                {CONTACT_PHONE_DISPLAY}
              </a>
            </li>
            <li className="flex items-start gap-3">
              <WhatsappChatIcon className="mt-0.5 h-4 w-4 shrink-0 text-white" />
              <a href={CONTACT_WHATSAPP_URL} target="_blank" rel="noreferrer" className="transition hover:text-white">
                Chat on WhatsApp
              </a>
            </li>
            <li className="flex items-start gap-3">
              <InstagramIcon className="mt-0.5 h-4 w-4 shrink-0 text-white" />
              <a href={INSTAGRAM_URL} target="_blank" rel="noreferrer" className="transition hover:text-white">
                @{INSTAGRAM_HANDLE}
              </a>
            </li>
            <li className="flex items-start gap-3">
              <MailIcon className="mt-0.5 h-4 w-4 shrink-0 text-white" />
              <a href={`mailto:${CONTACT_EMAIL}`} className="break-all transition hover:text-white">
                {CONTACT_EMAIL}
              </a>
            </li>
          </ul>
        </div>
      </div>

      <div className="border-t border-white/10">
        <div
          className={`${containerClasses} flex flex-col gap-2 py-6 text-xs tracking-wide text-silver-500 sm:flex-row sm:items-center sm:justify-between`}
        >
          <p>
            © {new Date().getFullYear()} {BRAND_NAME} - {COMPANY_LINE}. All rights reserved.
          </p>
          <p>Visakhapatnam, Andhra Pradesh</p>
        </div>
      </div>
    </footer>
  );
}
