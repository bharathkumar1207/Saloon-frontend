// Flip this to false if the salon ever needs to show a waitlist signup
// instead of a live appointment form (e.g. before a reopening).
export const IS_SALON_OPEN = true;

// Vismaya is a brand (unit) of the registered business below.
export const BRAND_NAME = "Vismaya Unisex Salon";
export const COMPANY_NAME = "Sri Lakshmi Varahi Enterprises";
export const COMPANY_LINE = `A unit of ${COMPANY_NAME}`;

export const CONTACT_EMAIL = "hello@vismaya4u.in";

export const CONTACT_PHONE_DISPLAY = "+91 88867 55511";
export const CONTACT_ADDRESS =
  "Fame Horizon Apartments, Sy.No. 94/7, Golla Yendada, Visakhapatnam, Andhra Pradesh – 530045";
export const INSTAGRAM_HANDLE = "vismayasalon";
export const INSTAGRAM_URL = `https://instagram.com/${INSTAGRAM_HANDLE}`;

const CONTACT_PHONE_DIGITS = CONTACT_PHONE_DISPLAY.replace(/\D/g, "");
export const CONTACT_PHONE_TEL = `tel:+${CONTACT_PHONE_DIGITS}`;
export const CONTACT_WHATSAPP_URL = `https://wa.me/${CONTACT_PHONE_DIGITS}`;
