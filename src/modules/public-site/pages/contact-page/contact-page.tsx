import { useState, type FormEvent, type ReactNode } from "react";
import brightInterior from "../../../../assets/stock/gallery-bright-interior.jpg";
import modernSalon from "../../../../assets/stock/gallery-modern-salon.jpg";
import hairWash from "../../../../assets/stock/gallery-hair-wash.jpg";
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
import { Button, ButtonLink } from "../../../../shared/components/button/button";
import { CheckIcon, InstagramIcon, MailIcon, MapPinIcon, PhoneIcon, WhatsappChatIcon } from "../../../../shared/components/icons/marketing-icons";
import { createContactMessage } from "../../../../apis/contact-messages-api";
import { ApiError } from "../../../../apis/api-client";
import { isValidPhone, PHONE_ERROR_MESSAGE } from "../../../../shared/lib/phone";
import { HeaderPhotos, PageHeader, Section } from "../../components/section/section";

const inputClasses =
  "mt-2 w-full rounded-xl border border-ink-200 bg-white px-4 py-3 text-sm text-foreground outline-none transition placeholder:text-ink-300 focus:border-ink-900 focus:ring-4 focus:ring-ink-900/5";

function ContactRow({ icon, label, children }: { icon: ReactNode; label: string; children: ReactNode }) {
  return (
    <div className="flex gap-4 border-b border-ink-100 py-5 last:border-b-0">
      <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-canvas text-ink-900">{icon}</div>
      <div className="min-w-0">
        <p className="text-sm text-ink-500">{label}</p>
        <div className="mt-1 text-sm text-foreground">{children}</div>
      </div>
    </div>
  );
}

const MESSAGE_LIMIT = 2000;

export function ContactPage() {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [message, setMessage] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sentTo, setSentTo] = useState<string | null>(null);

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setError(null);
    if (phone.trim() && !isValidPhone(phone)) {
      setError(PHONE_ERROR_MESSAGE);
      return;
    }
    setIsSubmitting(true);
    try {
      await createContactMessage({
        name: name.trim(),
        email: email.trim(),
        phone: phone.trim() || undefined,
        message: message.trim(),
      });
      setSentTo(name.trim());
      setName("");
      setEmail("");
      setPhone("");
      setMessage("");
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Couldn't send your message. Please try again or call us.");
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <>
      <PageHeader
        eyebrow="Get in touch"
        title="Contact us"
        description="Vismaya serves community residents in our studio, and anyone in our service area through Vismaya At Home. Have a question? We're happy to help."
        aside={<HeaderPhotos images={[brightInterior, modernSalon, hairWash]} />}
      />

      <Section tone="canvas">
        <div className="grid gap-8 lg:grid-cols-12 lg:gap-10">
          <div className="flex flex-col gap-6 lg:col-span-5">
            <div className="rounded-3xl bg-white px-6 sm:px-8">
              <ContactRow icon={<MapPinIcon className="h-5 w-5" />} label="Address">
                {CONTACT_ADDRESS}
              </ContactRow>
              <ContactRow icon={<PhoneIcon className="h-5 w-5" />} label="Phone">
                <a href={CONTACT_PHONE_TEL} className="hover:underline">
                  {CONTACT_PHONE_DISPLAY}
                </a>
              </ContactRow>
              <ContactRow icon={<WhatsappChatIcon className="h-5 w-5" />} label="WhatsApp">
                <a href={CONTACT_WHATSAPP_URL} target="_blank" rel="noreferrer" className="hover:underline">
                  Chat with us on WhatsApp
                </a>
              </ContactRow>
              <ContactRow icon={<InstagramIcon className="h-5 w-5" />} label="Instagram">
                <a href={INSTAGRAM_URL} target="_blank" rel="noreferrer" className="hover:underline">
                  @{INSTAGRAM_HANDLE}
                </a>
              </ContactRow>
              <ContactRow icon={<MailIcon className="h-5 w-5" />} label="Email">
                <a href={`mailto:${CONTACT_EMAIL}`} className="break-all hover:underline">
                  {CONTACT_EMAIL}
                </a>
              </ContactRow>
            </div>

            <div className="rounded-3xl bg-ink-900 p-6 text-white sm:p-8">
              <p className="text-sm text-silver-400">Prefer to book directly?</p>
              <h2 className="font-display mt-2 text-2xl font-semibold">Reserve your slot online</h2>
              <p className="mt-2 text-sm leading-relaxed text-silver-400">
                Pick your services, date and time - we'll confirm by call or WhatsApp.
              </p>
              <ButtonLink to={websiteRoutes.booking} variant="inverse" className="mt-6">
                Book an appointment
              </ButtonLink>
            </div>
          </div>

          <div className="rounded-3xl bg-white p-6 sm:p-10 lg:col-span-7">
            {sentTo !== null ? (
              <div role="status" className="flex h-full flex-col items-start justify-center py-6">
                <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-ink-900 text-white">
                  <CheckIcon className="h-6 w-6" />
                </div>
                <h2 className="font-display mt-6 text-2xl font-semibold text-foreground">
                  Thanks{sentTo ? `, ${sentTo}` : ""} - message received.
                </h2>
                <p className="mt-2 max-w-md text-sm leading-relaxed text-ink-500">
                  Our team will get back to you soon. For anything urgent, call or WhatsApp us on{" "}
                  {CONTACT_PHONE_DISPLAY}.
                </p>
                <Button type="button" variant="outline" className="mt-8" onClick={() => setSentTo(null)}>
                  Send another message
                </Button>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="flex flex-col gap-5">
                <div>
                  <h2 className="font-display text-2xl font-semibold text-foreground">Send us a message</h2>
                  <p className="mt-2 text-sm text-ink-500">We read every message and reply as soon as we can.</p>
                </div>
                <div className="grid gap-5 sm:grid-cols-2">
                  <div>
                    <label htmlFor="contact-name" className="text-sm font-medium text-foreground">
                      Name
                    </label>
                    <input
                      id="contact-name"
                      required
                      maxLength={100}
                      autoComplete="name"
                      value={name}
                      onChange={(event) => setName(event.target.value)}
                      className={inputClasses}
                    />
                  </div>
                  <div>
                    <label htmlFor="contact-email" className="text-sm font-medium text-foreground">
                      Email
                    </label>
                    <input
                      id="contact-email"
                      type="email"
                      required
                      autoComplete="email"
                      value={email}
                      onChange={(event) => setEmail(event.target.value)}
                      className={inputClasses}
                    />
                  </div>
                </div>
                <div>
                  <label htmlFor="contact-phone" className="text-sm font-medium text-foreground">
                    Phone <span className="font-normal text-ink-400">(optional)</span>
                  </label>
                  <input
                    id="contact-phone"
                    type="tel"
                    inputMode="numeric"
                    autoComplete="tel"
                    placeholder="10-digit mobile number"
                    value={phone}
                    onChange={(event) => setPhone(event.target.value)}
                    className={inputClasses}
                  />
                </div>
                <div>
                  <div className="flex items-baseline justify-between gap-3">
                    <label htmlFor="contact-message" className="text-sm font-medium text-foreground">
                      Message
                    </label>
                    <span className="text-xs text-ink-400 tabular-nums">
                      {message.length}/{MESSAGE_LIMIT}
                    </span>
                  </div>
                  <textarea
                    id="contact-message"
                    required
                    rows={6}
                    maxLength={MESSAGE_LIMIT}
                    value={message}
                    onChange={(event) => setMessage(event.target.value)}
                    className={inputClasses}
                  />
                </div>
                {error ? (
                  <p role="alert" className="rounded-xl bg-status-critical-bg px-4 py-3 text-sm text-status-critical-fg">
                    {error}
                  </p>
                ) : null}
                <Button
                  type="submit"
                  variant="primary"
                  disabled={isSubmitting}
                  className="disabled:opacity-60 sm:self-start"
                >
                  {isSubmitting ? "Sending…" : "Send message"}
                </Button>
              </form>
            )}
          </div>
        </div>
      </Section>
    </>
  );
}
