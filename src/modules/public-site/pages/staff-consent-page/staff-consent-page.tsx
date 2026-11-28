import { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import { apiClient } from "../../../../apis/api-client";
import type { ConsentLanguage } from "../../../../apis/consent-api";
import { BRAND_NAME, COMPANY_LINE } from "../../../../setup/site-config";
import logo from "../../../../assets/logo-portal-light.png";
import { detectLanguage } from "../consent-page/consent-text";

// Opened from the WhatsApp link sent to a new employee: consent for the
// salon to keep their HR details (DPDP Act). Answer, date & time and
// language are stored on their employee record.
type PageData = { firstName: string | null; status: string; noticeVersion: string };

type Text = {
  languageName: string;
  title: string;
  greeting: (name: string) => string;
  greetingNoName: string;
  intro: string;
  items: string[];
  use: string;
  rights: string;
  accept: string;
  decline: string;
  doneAccepted: string;
  doneDeclined: string;
  expired: string;
  recorded: string;
  failed: string;
};

const TEXT: Record<ConsentLanguage, Text> = {
  en: {
    languageName: "English",
    title: "Consent for your employment records",
    greeting: (name) => `Hi ${name},`,
    greetingNoName: "Hello,",
    intro:
      "Vismaya Unisex Salon (a unit of Sri Lakshmi Varahi Enterprises) keeps the following details to manage your employment:",
    items: [
      "Name, mobile number, email and address",
      "Aadhaar number (identity verification)",
      "Bank account details (salary payments)",
      "Emergency contact",
      "Work records such as services done and salary",
    ],
    use: "These are used only for your employment, salary and records the law requires. Only the salon's managers can see them, and we never sell or share them except where the law requires.",
    rights: "You can ask to see or correct your details, or withdraw this consent, by contacting the salon manager.",
    accept: "I agree",
    decline: "I don't agree",
    doneAccepted: "Thank you! Your consent has been recorded.",
    doneDeclined: "Your answer has been recorded. The salon manager will talk to you about it.",
    expired: "This link has expired or isn't valid. Please ask the salon manager for a new one.",
    recorded: "Your answer is saved with the date, time and language.",
    failed: "Something went wrong. Please try again.",
  },
  te: {
    languageName: "తెలుగు",
    title: "మీ ఉద్యోగ వివరాల కోసం సమ్మతి",
    greeting: (name) => `నమస్కారం ${name},`,
    greetingNoName: "నమస్కారం,",
    intro:
      "విస్మయ యూనిసెక్స్ సెలూన్ (శ్రీ లక్ష్మి వారాహి ఎంటర్‌ప్రైజెస్ యొక్క ఒక యూనిట్) మీ ఉద్యోగ నిర్వహణ కోసం క్రింది వివరాలను భద్రపరుస్తుంది:",
    items: [
      "పేరు, మొబైల్ నంబర్, ఈమెయిల్ మరియు చిరునామా",
      "ఆధార్ నంబర్ (గుర్తింపు నిర్ధారణ కోసం)",
      "బ్యాంక్ ఖాతా వివరాలు (జీతం చెల్లింపుల కోసం)",
      "అత్యవసర సంప్రదింపు వ్యక్తి",
      "చేసిన సేవలు మరియు జీతం వంటి పని రికార్డులు",
    ],
    use: "ఇవి మీ ఉద్యోగం, జీతం మరియు చట్టప్రకారం అవసరమైన రికార్డుల కోసం మాత్రమే ఉపయోగించబడతాయి. సెలూన్ మేనేజర్లు మాత్రమే వీటిని చూడగలరు; చట్టం అవసరమైనప్పుడు తప్ప మేము వీటిని ఎవరికీ అమ్మము లేదా పంచుకోము.",
    rights: "మీ వివరాలను చూడాలన్నా, సరిచేయాలన్నా లేదా ఈ సమ్మతిని ఉపసంహరించుకోవాలన్నా సెలూన్ మేనేజర్‌ను సంప్రదించండి.",
    accept: "నేను అంగీకరిస్తున్నాను",
    decline: "నేను అంగీకరించను",
    doneAccepted: "ధన్యవాదాలు! మీ సమ్మతి నమోదు చేయబడింది.",
    doneDeclined: "మీ సమాధానం నమోదు చేయబడింది. సెలూన్ మేనేజర్ దీని గురించి మీతో మాట్లాడతారు.",
    expired: "ఈ లింక్ గడువు ముగిసింది లేదా చెల్లదు. దయచేసి కొత్త లింక్ కోసం సెలూన్ మేనేజర్‌ను అడగండి.",
    recorded: "మీ సమాధానం తేదీ, సమయం మరియు భాషతో నమోదు చేయబడుతుంది.",
    failed: "ఏదో పొరపాటు జరిగింది. దయచేసి మళ్ళీ ప్రయత్నించండి.",
  },
  hi: {
    languageName: "हिन्दी",
    title: "आपके रोज़गार रिकॉर्ड के लिए सहमति",
    greeting: (name) => `नमस्ते ${name},`,
    greetingNoName: "नमस्ते,",
    intro:
      "विस्मया यूनिसेक्स सैलून (श्री लक्ष्मी वाराही एंटरप्राइजेज की एक इकाई) आपके रोज़गार के प्रबंधन के लिए ये जानकारी रखता है:",
    items: [
      "नाम, मोबाइल नंबर, ईमेल और पता",
      "आधार नंबर (पहचान सत्यापन के लिए)",
      "बैंक खाते की जानकारी (वेतन भुगतान के लिए)",
      "आपातकालीन संपर्क",
      "किए गए काम और वेतन जैसे कार्य रिकॉर्ड",
    ],
    use: "इनका उपयोग केवल आपके रोज़गार, वेतन और कानून द्वारा आवश्यक रिकॉर्ड के लिए होता है। इन्हें केवल सैलून के मैनेजर देख सकते हैं, और कानूनी आवश्यकता के अलावा हम इन्हें कभी बेचते या साझा नहीं करते।",
    rights: "अपनी जानकारी देखने, सुधारने या यह सहमति वापस लेने के लिए सैलून मैनेजर से संपर्क करें।",
    accept: "मैं सहमत हूँ",
    decline: "मैं सहमत नहीं हूँ",
    doneAccepted: "धन्यवाद! आपकी सहमति दर्ज कर ली गई है।",
    doneDeclined: "आपका जवाब दर्ज कर लिया गया है। सैलून मैनेजर इस बारे में आपसे बात करेंगे।",
    expired: "यह लिंक समाप्त हो गया है या मान्य नहीं है। कृपया नए लिंक के लिए सैलून मैनेजर से कहें।",
    recorded: "आपका जवाब तारीख, समय और भाषा के साथ दर्ज किया जाता है।",
    failed: "कुछ गलत हो गया। कृपया फिर से कोशिश करें।",
  },
};

const LANGUAGES: ConsentLanguage[] = ["en", "te", "hi"];

export function StaffConsentPage() {
  const { token = "" } = useParams();
  const [language, setLanguage] = useState<ConsentLanguage>(detectLanguage);
  const [page, setPage] = useState<PageData | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isExpired, setIsExpired] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [failed, setFailed] = useState(false);
  const [done, setDone] = useState<"accepted" | "declined" | null>(null);
  const t = TEXT[language];

  useEffect(() => {
    apiClient<PageData>("/api/staff-consent/view", { method: "POST", body: { token } })
      .then(setPage)
      .catch(() => setIsExpired(true))
      .finally(() => setIsLoading(false));
  }, [token]);

  async function submit(accept: boolean) {
    setFailed(false);
    setIsSaving(true);
    try {
      await apiClient("/api/staff-consent/save", { method: "POST", body: { token, accept, language } });
      setDone(accept ? "accepted" : "declined");
    } catch {
      setFailed(true);
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <div className="min-h-screen bg-canvas px-4 py-8 sm:py-14">
      <div className="mx-auto w-full max-w-md">
        <div className="flex items-center justify-between gap-3">
          <img src={logo} alt={BRAND_NAME} className="h-14 w-auto sm:h-16" />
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
                {TEXT[code].languageName}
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
            <p className="text-center font-medium text-ink-900">
              {done === "accepted" ? t.doneAccepted : t.doneDeclined}
            </p>
          ) : (
            <>
              <h1 className="text-xl font-semibold text-ink-900">{t.title}</h1>
              <p className="mt-3 text-sm text-ink-700">{page.firstName ? t.greeting(page.firstName) : t.greetingNoName}</p>
              <p className="mt-2 text-sm leading-relaxed text-ink-600">{t.intro}</p>
              <ul className="mt-3 flex flex-col gap-1.5 rounded-xl bg-canvas px-4 py-3">
                {t.items.map((item) => (
                  <li key={item} className="flex gap-2 text-sm text-ink-800">
                    <span aria-hidden="true">•</span>
                    {item}
                  </li>
                ))}
              </ul>
              <p className="mt-4 text-xs leading-relaxed text-ink-500">{t.use}</p>
              <p className="mt-2 text-xs leading-relaxed text-ink-500">{t.rights}</p>

              {failed ? <p className="mt-4 text-sm text-status-critical-fg">{t.failed}</p> : null}

              <div className="mt-6 flex flex-col gap-2">
                <button
                  type="button"
                  disabled={isSaving}
                  onClick={() => submit(true)}
                  className="flex h-12 items-center justify-center rounded-xl bg-ink-900 px-4 text-sm font-semibold text-white transition hover:bg-ink-700 disabled:opacity-60"
                >
                  {t.accept}
                </button>
                <button
                  type="button"
                  disabled={isSaving}
                  onClick={() => submit(false)}
                  className="flex h-11 items-center justify-center rounded-xl px-4 text-sm font-medium text-ink-600 transition hover:bg-canvas hover:text-ink-900 disabled:opacity-60"
                >
                  {t.decline}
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
