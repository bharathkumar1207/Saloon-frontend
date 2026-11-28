import type { ConsentLanguage } from "../../../../apis/consent-api";

// Wording shown on the consent page. If this changes meaningfully, bump
// CONSENT_NOTICE_VERSION in the backend (core/consent.ts) so records show
// which version a customer agreed to.
export type ConsentText = {
  languageName: string;
  title: string;
  greeting: (name: string) => string;
  greetingNoName: string;
  intro: string;
  statement: string;
  optionalHeading: string;
  marketingWhatsapp: string;
  marketingEmail: string;
  reviewRequests: string;
  dataUse: string;
  privacy: string;
  accept: string;
  save: string;
  decline: string;
  stop: string;
  doneAccepted: string;
  doneUpdated: string;
  doneDeclined: string;
  expired: string;
  recorded: string;
  failed: string;
};

export const CONSENT_TEXT: Record<ConsentLanguage, ConsentText> = {
  en: {
    languageName: "English",
    title: "Your consent",
    greeting: (name) => `Hi ${name},`,
    greetingNoName: "Dear customer,",
    intro:
      "Vismaya Unisex Salon would like to send your bills, receipts and appointment updates to you on WhatsApp. Please confirm below.",
    statement:
      "By accepting, you agree to receive your bills, receipts and appointment updates from us on WhatsApp.",
    optionalHeading: "Optional - you can change these any time",
    marketingWhatsapp: "Offers and updates on WhatsApp",
    marketingEmail: "Offers by email",
    reviewRequests: "Requests to review my visit",
    dataUse:
      "We use your name, mobile number and email only to serve you, send your bills and keep records required by law. We never sell your details.",
    privacy: "Read our privacy policy",
    accept: "Accept & get my bill",
    save: "Save my choices",
    decline: "No thanks",
    stop: "Stop WhatsApp messages",
    doneAccepted: "Thank you! Your bill will arrive on WhatsApp shortly.",
    doneUpdated: "Your choices have been saved.",
    doneDeclined: "No problem - we won't send you messages on WhatsApp. Please collect your receipt at the salon.",
    expired: "This link has expired or isn't valid. Please ask the salon to send a new one.",
    recorded: "Your answer is saved with the date, time and language for our records.",
    failed: "Something went wrong. Please try again.",
  },
  te: {
    languageName: "తెలుగు",
    title: "మీ సమ్మతి",
    greeting: (name) => `నమస్కారం ${name},`,
    greetingNoName: "ప్రియమైన కస్టమర్,",
    intro:
      "విస్మయ యూనిసెక్స్ సెలూన్ మీ బిల్లులు, రసీదులు మరియు అపాయింట్‌మెంట్ సమాచారాన్ని WhatsApp ద్వారా పంపాలనుకుంటోంది. దయచేసి క్రింద నిర్ధారించండి.",
    statement:
      "అంగీకరించడం ద్వారా, మీ బిల్లులు, రసీదులు మరియు అపాయింట్‌మెంట్ సమాచారాన్ని WhatsApp ద్వారా పొందడానికి మీరు అంగీకరిస్తున్నారు.",
    optionalHeading: "ఐచ్ఛికం - వీటిని మీరు ఎప్పుడైనా మార్చవచ్చు",
    marketingWhatsapp: "WhatsApp లో ఆఫర్లు మరియు అప్‌డేట్‌లు",
    marketingEmail: "ఈమెయిల్ ద్వారా ఆఫర్లు",
    reviewRequests: "నా సందర్శనపై అభిప్రాయం అడగవచ్చు",
    dataUse:
      "మీ పేరు, మొబైల్ నంబర్ మరియు ఈమెయిల్‌ను మీకు సేవ అందించడానికి, బిల్లులు పంపడానికి మరియు చట్టప్రకారం అవసరమైన రికార్డుల కోసం మాత్రమే ఉపయోగిస్తాము. మీ వివరాలను మేము ఎప్పుడూ అమ్మము.",
    privacy: "మా గోప్యతా విధానం చదవండి",
    accept: "అంగీకరించి బిల్లు పొందండి",
    save: "నా ఎంపికలు సేవ్ చేయండి",
    decline: "వద్దు, ధన్యవాదాలు",
    stop: "WhatsApp సందేశాలు ఆపండి",
    doneAccepted: "ధన్యవాదాలు! మీ బిల్లు త్వరలో WhatsApp లో వస్తుంది.",
    doneUpdated: "మీ ఎంపికలు సేవ్ అయ్యాయి.",
    doneDeclined: "సరే - మేము మీకు WhatsApp సందేశాలు పంపము. దయచేసి మీ రసీదును సెలూన్‌లో తీసుకోండి.",
    expired: "ఈ లింక్ గడువు ముగిసింది లేదా చెల్లదు. దయచేసి కొత్త లింక్ పంపమని సెలూన్‌ను అడగండి.",
    recorded: "మీ సమాధానం తేదీ, సమయం మరియు భాషతో మా రికార్డుల కోసం సేవ్ చేయబడుతుంది.",
    failed: "ఏదో పొరపాటు జరిగింది. దయచేసి మళ్ళీ ప్రయత్నించండి.",
  },
  hi: {
    languageName: "हिन्दी",
    title: "आपकी सहमति",
    greeting: (name) => `नमस्ते ${name},`,
    greetingNoName: "प्रिय ग्राहक,",
    intro:
      "विस्मया यूनिसेक्स सैलून आपके बिल, रसीदें और अपॉइंटमेंट से जुड़ी जानकारी WhatsApp पर भेजना चाहता है। कृपया नीचे पुष्टि करें।",
    statement: "स्वीकार करके, आप अपने बिल, रसीदें और अपॉइंटमेंट की जानकारी WhatsApp पर पाने के लिए सहमति देते हैं।",
    optionalHeading: "वैकल्पिक - आप इन्हें कभी भी बदल सकते हैं",
    marketingWhatsapp: "WhatsApp पर ऑफ़र और अपडेट",
    marketingEmail: "ईमेल से ऑफ़र",
    reviewRequests: "मेरी विज़िट पर रिव्यू का अनुरोध",
    dataUse:
      "हम आपका नाम, मोबाइल नंबर और ईमेल केवल आपको सेवा देने, बिल भेजने और कानून के अनुसार ज़रूरी रिकॉर्ड रखने के लिए उपयोग करते हैं। हम आपकी जानकारी कभी नहीं बेचते।",
    privacy: "हमारी गोपनीयता नीति पढ़ें",
    accept: "स्वीकार करें और बिल पाएं",
    save: "मेरी पसंद सेव करें",
    decline: "नहीं, धन्यवाद",
    stop: "WhatsApp संदेश बंद करें",
    doneAccepted: "धन्यवाद! आपका बिल जल्द ही WhatsApp पर आएगा।",
    doneUpdated: "आपकी पसंद सेव हो गई है।",
    doneDeclined: "कोई बात नहीं - हम आपको WhatsApp पर संदेश नहीं भेजेंगे। कृपया अपनी रसीद सैलून से लें।",
    expired: "यह लिंक समाप्त हो गया है या मान्य नहीं है। कृपया सैलून से नया लिंक भेजने को कहें।",
    recorded: "आपका जवाब तारीख, समय और भाषा के साथ हमारे रिकॉर्ड के लिए सेव किया जाता है।",
    failed: "कुछ गलत हो गया। कृपया फिर से कोशिश करें।",
  },
};

export function detectLanguage(): ConsentLanguage {
  const preferred = (typeof navigator !== "undefined" ? navigator.language : "en").toLowerCase();
  if (preferred.startsWith("te")) return "te";
  if (preferred.startsWith("hi")) return "hi";
  return "en";
}
