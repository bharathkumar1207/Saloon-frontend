import { BRAND_NAME, COMPANY_LINE } from "../../../../setup/site-config";
import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import * as consentApi from "../../../../apis/consent-api";
import type { ConsentLanguage } from "../../../../apis/consent-api";
import { websiteRoutes } from "../../../../setup/routes";
import logo from "../../../../assets/logo-portal-light.png";
import { CONSENT_TEXT, detectLanguage } from "./consent-text";

// Opened from the link in the customer's WhatsApp. Accepting lets the salon
// send their bill (and later bills) on WhatsApp; offers stay optional.
type Done = "accepted" | "updated" | "declined";

const LANGUAGES: ConsentLanguage[] = ["en", "te", "hi"];

function Toggle({ label, checked, onChange }: { label: string; checked: boolean; onChange: (value: boolean) => void }) {
  return (
    <label className="flex cursor-pointer items-center justify-between gap-4 rounded-xl border border-ink-200 bg-white px-4 py-3">
      <span className="text-sm text-ink-800">{label}</span>
      <input
        type="checkbox"
        role="switch"
        checked={checked}
        onChange={(event) => onChange(event.target.checked)}
        className="h-5 w-5 shrink-0 accent-black"
      />
    </label>
  );
}

export function ConsentPage() {
  const { token = "" } = useParams();
  const [language, setLanguage] = useState<ConsentLanguage>(detectLanguage);
  const [page, setPage] = useState<consentApi.ConsentPageData | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isExpired, setIsExpired] = useState(false);
  const [marketingWhatsapp, setMarketingWhatsapp] = useState(false);
  const [marketingEmail, setMarketingEmail] = useState(false);
  const [reviewRequests, setReviewRequests] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [failed, setFailed] = useState(false);
  const [done, setDone] = useState<Done | null>(null);
  const t = CONSENT_TEXT[language];

  useEffect(() => {
    consentApi
      .viewConsent(token)
      .then((data) => {
        setPage(data);
        setMarketingWhatsapp(data.choices.marketingWhatsapp);
        setMarketingEmail(data.choices.marketingEmail);
        setReviewRequests(data.choices.reviewRequests);
      })
      .catch(() => setIsExpired(true))
      .finally(() => setIsLoading(false));
  }, [token]);

  async function submit(accept: boolean) {
    setFailed(false);
    setIsSaving(true);
    try {
      const alreadyGiven = page?.status === "given";
      await consentApi.saveConsent(token, {
        whatsappService: accept,
        marketingWhatsapp: accept && marketingWhatsapp,
        marketingEmail: accept && marketingEmail,
        reviewRequests: accept && reviewRequests,
        language,
      });
      setDone(accept ? (alreadyGiven ? "updated" : "accepted") : "declined");
    } catch {
      setFailed(true);
    } finally {
      setIsSaving(false);
    }
  }

  const alreadyGiven = page?.status === "given";

  return (
    <div className="min-h-screen bg-canvas px-4 py-8 sm:py-14">
      <div className="mx-auto w-full max-w-md">
        <div className="flex items-center justify-between gap-3">
          <img src={logo} alt="Vismaya Unisex Salon" className="h-14 w-auto sm:h-16" />
          <div className="flex rounded-full bg-white p-1 ring-1 ring-ink-200" role="group" aria-label="Language">
            {LANGUAGES.map((code) => (
              <button
                key={code}
                type="button"
                onClick={() => setLanguage(code)}
                aria-pressed={language === code}
                className={`rounded-full px-3 py-1.5 text-xs font-medium transition ${
                  language === code ? "bg-ink-900 text-white" : "text-ink-600 hover:text-ink-900"
                }`}
              >
                {CONSENT_TEXT[code].languageName}
              </button>
            ))}
          </div>
        </div>

        <div className="mt-6 rounded-3xl bg-white p-6 shadow-sm ring-1 ring-ink-100 sm:p-8">
          {isLoading ? (
            <p className="text-center text-sm text-ink-500">…</p>
          ) : isExpired || !page ? (
            <p className="text-center text-sm text-ink-600">{t.expired}</p>
          ) : done ? (
            <div className="text-center">
              <span
                className={`mx-auto flex h-12 w-12 items-center justify-center rounded-full ${
                  done === "declined" ? "bg-canvas text-ink-600" : "bg-status-good-bg text-status-good-fg"
                }`}
              >
                <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} className="h-6 w-6">
                  {done === "declined" ? (
                    <path strokeLinecap="round" d="M7 12h10" />
                  ) : (
                    <path strokeLinecap="round" strokeLinejoin="round" d="m6 12.5 4 4 8-9" />
                  )}
                </svg>
              </span>
              <p className="mt-4 text-base font-medium text-ink-900">
                {done === "accepted" ? t.doneAccepted : done === "updated" ? t.doneUpdated : t.doneDeclined}
              </p>
            </div>
          ) : (
            <>
              <h1 className="text-xl font-semibold text-ink-900">{t.title}</h1>
              <p className="mt-3 text-sm text-ink-700">{page.firstName ? t.greeting(page.firstName) : t.greetingNoName}</p>
              <p className="mt-2 text-sm leading-relaxed text-ink-600">{t.intro}</p>

              <p className="mt-5 rounded-xl bg-canvas px-4 py-3 text-sm leading-relaxed text-ink-800">{t.statement}</p>

              <p className="mt-6 text-xs font-medium tracking-wide text-ink-500 uppercase">{t.optionalHeading}</p>
              <div className="mt-2 flex flex-col gap-2">
                <Toggle label={t.marketingWhatsapp} checked={marketingWhatsapp} onChange={setMarketingWhatsapp} />
                {page.hasEmail ? (
                  <Toggle label={t.marketingEmail} checked={marketingEmail} onChange={setMarketingEmail} />
                ) : null}
                <Toggle label={t.reviewRequests} checked={reviewRequests} onChange={setReviewRequests} />
              </div>

              <p className="mt-5 text-xs leading-relaxed text-ink-500">
                {t.dataUse}{" "}
                <Link to={websiteRoutes.privacy} className="font-medium text-ink-900 underline">
                  {t.privacy}
                </Link>
              </p>

              {failed ? <p className="mt-4 text-sm text-status-critical-fg">{t.failed}</p> : null}

              <div className="mt-6 flex flex-col gap-2">
                <button
                  type="button"
                  disabled={isSaving}
                  onClick={() => submit(true)}
                  className="flex h-12 items-center justify-center rounded-xl bg-ink-900 px-4 text-sm font-semibold text-white transition hover:bg-ink-700 disabled:opacity-60"
                >
                  {alreadyGiven ? t.save : t.accept}
                </button>
                <button
                  type="button"
                  disabled={isSaving}
                  onClick={() => submit(false)}
                  className="flex h-11 items-center justify-center rounded-xl px-4 text-sm font-medium text-ink-600 transition hover:bg-canvas hover:text-ink-900 disabled:opacity-60"
                >
                  {alreadyGiven ? t.stop : t.decline}
                </button>
              </div>
              <p className="mt-4 text-center text-[0.7rem] text-ink-400">{t.recorded}</p>
            </>
          )}
        </div>

        <p className="mt-6 text-center text-xs text-ink-400">
          {BRAND_NAME} - {COMPANY_LINE}
        </p>
      </div>
    </div>
  );
}
