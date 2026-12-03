import { parseIstInput, toIstInputValue } from "../../../../shared/lib/time-zone";
import { useEffect, useState, type FormEvent, type ReactNode } from "react";
import manPortrait from "../../../../assets/stock/hero-man-styled.jpg";
import womanPortrait from "../../../../assets/stock/hero-woman-styled.jpg";
import modernSalon from "../../../../assets/stock/gallery-modern-salon.jpg";
import * as servicesApi from "../../../../apis/services-api";
import { groupServicesByCategory, type ServiceCategoryGroup } from "../../../../shared/lib/group-services";
import {
  CONTACT_EMAIL,
  CONTACT_PHONE_DISPLAY,
  CONTACT_PHONE_TEL,
  CONTACT_WHATSAPP_URL,
  IS_SALON_OPEN,
  BOOKING_LAST_SLOT_AT,
  BOOKING_OPENS_AT,
  BOOKING_SLOT_MINUTES,
} from "../../../../setup/site-config";
import { createBooking, type BookingLocationType } from "../../../../apis/booking-api";
import { ApiError } from "../../../../apis/api-client";
import { LocationPinPicker, type LatLng } from "../../../../shared/components/location-pin-picker/location-pin-picker";
import { isValidPhone, PHONE_ERROR_MESSAGE } from "../../../../shared/lib/phone";
import { Button } from "../../../../shared/components/button/button";
import { CheckIcon, HomeVisitIcon, MapPinIcon } from "../../../../shared/components/icons/marketing-icons";
import { HeaderPhotos, PageHeader, Section } from "../../components/section/section";

const inputClasses =
  "mt-2 w-full rounded-xl border border-ink-200 bg-white px-4 py-3 text-sm text-foreground outline-none transition placeholder:text-ink-300 focus:border-ink-900 focus:ring-4 focus:ring-ink-900/5";

const labelClasses = "text-sm font-medium text-foreground";

function FormCard({ children }: { children: ReactNode }) {
  return <div className="rounded-3xl bg-white p-6 sm:p-10">{children}</div>;
}

function WaitlistForm({ groups }: { groups: ServiceCategoryGroup[] }) {
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [service, setService] = useState("");

  function handleSubmit(event: FormEvent) {
    event.preventDefault();
    const subject = encodeURIComponent("Waitlist signup - notify me at launch");
    const body = encodeURIComponent(
      `Name: ${name}\nPhone: ${phone}\nInterested in: ${service || "Not specified"}`,
    );
    window.location.href = `mailto:${CONTACT_EMAIL}?subject=${subject}&body=${body}`;
  }

  return (
    <FormCard>
      <h2 className="font-display text-2xl font-semibold text-foreground">Join the waitlist</h2>
      <p className="mt-2 text-sm text-muted">
        Leave your details and we'll notify you the moment we're accepting appointments.
      </p>
      <form onSubmit={handleSubmit} className="mt-8 flex flex-col gap-5">
        <div>
          <label htmlFor="waitlist-name" className={labelClasses}>
            Name
          </label>
          <input
            id="waitlist-name"
            required
            value={name}
            onChange={(event) => setName(event.target.value)}
            className={inputClasses}
          />
        </div>
        <div>
          <label htmlFor="waitlist-phone" className={labelClasses}>
            Phone
          </label>
          <input
            id="waitlist-phone"
            type="tel"
            required
            value={phone}
            onChange={(event) => setPhone(event.target.value)}
            className={inputClasses}
          />
        </div>
        <div>
          <label htmlFor="waitlist-service" className={labelClasses}>
            Interested In (optional)
          </label>
          <select
            id="waitlist-service"
            value={service}
            onChange={(event) => setService(event.target.value)}
            className={inputClasses}
          >
            <option value="">Select a category</option>
            {groups.map((group) => (
              <option key={group.category} value={group.category}>
                {group.category}
              </option>
            ))}
          </select>
        </div>
        <Button type="submit" variant="primary" className="self-start">
          Notify Me at Launch
        </Button>
      </form>
    </FormCard>
  );
}

const locationOptions: {
  value: BookingLocationType;
  label: string;
  description: string;
  icon: typeof MapPinIcon;
}[] = [
  {
    value: "in_studio",
    label: "Community Visit",
    description: "Visit our studio - for residents of the community only.",
    icon: MapPinIcon,
  },
  {
    value: "home_service",
    label: "Vismaya At Home",
    description: "Our team comes to your doorstep at the time you choose.",
    icon: HomeVisitIcon,
  },
];

// Dates and times in the form are Indian time, wherever the visitor is.
function todayDateString(): string {
  return toIstInputValue(new Date()).slice(0, 10);
}

function nowTimeString(): string {
  return toIstInputValue(new Date()).slice(11, 16);
}

function toMinutes(time: string): number {
  const [h, m] = time.split(":").map(Number);
  return h * 60 + m;
}

// "14:30" -> "2:30 PM"
function formatAmPm(time: string): string {
  const [h, m] = time.split(":").map(Number);
  const suffix = h < 12 ? "AM" : "PM";
  return `${h % 12 === 0 ? 12 : h % 12}:${String(m).padStart(2, "0")} ${suffix}`;
}

// Bookable times for a date; for today only those still ahead.
function timeSlots(date: string): string[] {
  const slots: string[] = [];
  const earliest = date === todayDateString() ? toMinutes(nowTimeString()) : -1;
  for (let t = toMinutes(BOOKING_OPENS_AT); t <= toMinutes(BOOKING_LAST_SLOT_AT); t += BOOKING_SLOT_MINUTES) {
    if (t <= earliest) continue;
    slots.push(`${String(Math.floor(t / 60)).padStart(2, "0")}:${String(t % 60).padStart(2, "0")}`);
  }
  return slots;
}

function AppointmentForm({ groups }: { groups: ServiceCategoryGroup[] }) {
  const [locationType, setLocationType] = useState<BookingLocationType>("in_studio");
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [selectedServices, setSelectedServices] = useState<string[]>([]);
  const [address, setAddress] = useState("");
  const [pin, setPin] = useState<LatLng | null>(null);
  const [appointmentDateStr, setAppointmentDateStr] = useState("");
  const [appointmentTimeStr, setAppointmentTimeStr] = useState("");
  const [notes, setNotes] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState(false);

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setError(null);
    if (!isValidPhone(phone)) {
      setError(PHONE_ERROR_MESSAGE);
      return;
    }
    if (selectedServices.length === 0) {
      setError("Please add at least one service.");
      return;
    }
    if (!appointmentDateStr || !appointmentTimeStr) {
      setError("Please pick a preferred date and time.");
      return;
    }
    const appointmentDate = parseIstInput(`${appointmentDateStr}T${appointmentTimeStr}`);
    if (appointmentDate < new Date()) {
      setError("Please pick a date and time that hasn't already passed.");
      return;
    }
    setIsSubmitting(true);
    try {
      await createBooking({
        name,
        phone,
        email: email || undefined,
        requestedServices: selectedServices,
        locationType,
        serviceAddress: locationType === "home_service" ? address : undefined,
        lat: locationType === "home_service" ? pin?.lat : undefined,
        lng: locationType === "home_service" ? pin?.lng : undefined,
        appointmentDate: appointmentDate.toISOString(),
        notes: notes || undefined,
      });
      setSubmitted(true);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Something went wrong. Please try again.");
    } finally {
      setIsSubmitting(false);
    }
  }

  if (submitted) {
    return (
      <FormCard>
        <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-ink-900 text-white">
          <CheckIcon className="h-6 w-6" />
        </div>
        <p className="mt-6 text-sm text-ink-500">Request sent</p>
        <h2 className="font-display mt-3 text-3xl font-semibold text-foreground">Thank You, {name}!</h2>
        <p className="mt-3 leading-relaxed text-muted">
          We've received your {locationType === "home_service" ? "Vismaya At Home" : "Community Visit"}{" "}
          request. Our team will call or message you on {phone} shortly to confirm.
        </p>
      </FormCard>
    );
  }

  return (
    <FormCard>
      <fieldset>
        <legend className="text-sm font-semibold text-ink-900">
          1. Where would you like your service?
        </legend>
        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          {locationOptions.map((option) => {
            const isSelected = locationType === option.value;
            const Icon = option.icon;
            return (
              <button
                key={option.value}
                type="button"
                aria-pressed={isSelected}
                onClick={() => setLocationType(option.value)}
                className={`flex gap-4 rounded-2xl border p-4 text-left transition ${
                  isSelected
                    ? "border-ink-900 bg-ink-900 text-white"
                    : "border-border bg-white text-foreground hover:border-ink-900"
                }`}
              >
                <Icon className="mt-0.5 h-5 w-5 shrink-0" />
                <span>
                  <span className="block text-sm font-semibold">{option.label}</span>
                  <span className={`mt-1 block text-xs ${isSelected ? "text-silver-300" : "text-muted"}`}>
                    {option.description}
                  </span>
                </span>
              </button>
            );
          })}
        </div>
      </fieldset>

      <form onSubmit={handleSubmit} className="mt-10 flex flex-col gap-5">
        <p className="text-sm font-semibold text-ink-900">2. Your details</p>
        <div className="grid gap-5 sm:grid-cols-2">
          <div>
            <label htmlFor="booking-name" className={labelClasses}>
              Name
            </label>
            <input
              id="booking-name"
              required
              value={name}
              onChange={(event) => setName(event.target.value)}
              className={inputClasses}
            />
          </div>
          <div>
            <label htmlFor="booking-phone" className={labelClasses}>
              Phone
            </label>
            <input
              id="booking-phone"
              type="tel"
              inputMode="numeric"
              placeholder="10-digit mobile number"
              required
              value={phone}
              onChange={(event) => setPhone(event.target.value)}
              className={inputClasses}
            />
          </div>
        </div>
        <div>
          <label htmlFor="booking-email" className={labelClasses}>
            Email (optional)
          </label>
          <input
            id="booking-email"
            type="email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            className={inputClasses}
          />
        </div>

        <p className="mt-5 text-sm font-semibold text-ink-900">
          3. Services &amp; timing
        </p>
        <div>
          <label htmlFor="booking-service" className={labelClasses}>
            Services
          </label>
          <select
            id="booking-service"
            value=""
            onChange={(event) => {
              const value = event.target.value;
              if (value && !selectedServices.includes(value)) {
                setSelectedServices((current) => [...current, value]);
              }
            }}
            className={inputClasses}
          >
            <option value="">Add a service…</option>
            {groups.map((group) => (
              <optgroup key={group.category} label={group.category}>
                {group.services.map((service) => (
                  <option key={service.id} value={service.name}>
                    {service.name}
                  </option>
                ))}
              </optgroup>
            ))}
          </select>
          {selectedServices.length > 0 ? (
            <ul className="mt-3 flex flex-wrap gap-2">
              {selectedServices.map((item) => (
                <li
                  key={item}
                  className="flex items-center gap-2 rounded-full bg-ink-900 py-1.5 pr-2 pl-3.5 text-xs text-white"
                >
                  {item}
                  <button
                    type="button"
                    aria-label={`Remove ${item}`}
                    onClick={() =>
                      setSelectedServices((current) => current.filter((service) => service !== item))
                    }
                    className="px-1 text-silver-300 hover:text-white"
                  >
                    ✕
                  </button>
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-2 text-xs text-muted">Pick one or more services for this visit.</p>
          )}
        </div>
        {locationType === "home_service" ? (
          <div>
            <label htmlFor="booking-address" className={labelClasses}>
              Your Address
            </label>
            <textarea
              id="booking-address"
              required
              rows={2}
              placeholder="Flat / house no., block, landmark"
              value={address}
              onChange={(event) => setAddress(event.target.value)}
              className={inputClasses}
            />
            <div className="mt-4">
              <span className={labelClasses}>Pin Your Location</span>
              <div className="mt-2">
                <LocationPinPicker value={pin} onChange={setPin} />
              </div>
            </div>
          </div>
        ) : null}
        <div className="grid gap-5 sm:grid-cols-2">
          <div>
            <label htmlFor="booking-date" className={labelClasses}>
              Preferred Date
            </label>
            <input
              id="booking-date"
              type="date"
              required
              min={todayDateString()}
              value={appointmentDateStr}
              onChange={(event) => {
                setAppointmentDateStr(event.target.value);
                // Keep the chosen time only if it's still bookable on the new date.
                if (!timeSlots(event.target.value).includes(appointmentTimeStr)) setAppointmentTimeStr("");
              }}
              className={inputClasses}
            />
          </div>
          <div>
            <label htmlFor="booking-time" className={labelClasses}>
              Preferred Time
            </label>
            <select
              id="booking-time"
              required
              disabled={!appointmentDateStr}
              value={appointmentTimeStr}
              onChange={(event) => setAppointmentTimeStr(event.target.value)}
              className={`${inputClasses} disabled:opacity-60`}
            >
              <option value="">
                {!appointmentDateStr
                  ? "Pick a date first"
                  : timeSlots(appointmentDateStr).length === 0
                    ? "No more times today - pick another date"
                    : "Select a time"}
              </option>
              {appointmentDateStr
                ? timeSlots(appointmentDateStr).map((slot) => (
                    <option key={slot} value={slot}>
                      {formatAmPm(slot)}
                    </option>
                  ))
                : null}
            </select>
          </div>
        </div>
        <div>
          <label htmlFor="booking-notes" className={labelClasses}>
            Notes (optional)
          </label>
          <textarea
            id="booking-notes"
            rows={3}
            value={notes}
            onChange={(event) => setNotes(event.target.value)}
            className={inputClasses}
          />
        </div>
        {error ? (
          <p role="alert" className="border-l-2 border-red-600 bg-red-50 px-4 py-3 text-sm text-red-700">
            {error}
          </p>
        ) : null}
        <Button type="submit" variant="primary" disabled={isSubmitting} className="disabled:opacity-60 sm:self-start">
          {isSubmitting ? "Sending…" : "Request Appointment"}
        </Button>
      </form>
    </FormCard>
  );
}

const nextSteps = [
  "We review your request and check stylist availability.",
  "Our team calls or WhatsApps you to confirm the slot.",
  "Arrive at the studio - or relax while we come to you.",
];

function BookingSidebar() {
  return (
    <aside className="flex flex-col gap-6">
      <div className="rounded-3xl bg-ink-900 p-6 text-white sm:p-8">
        <p className="text-sm font-semibold text-white">What happens next</p>
        <ol className="mt-6 space-y-5">
          {nextSteps.map((step, index) => (
            <li key={step} className="flex gap-4">
              <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-white text-xs font-semibold text-ink-900">
                {index + 1}
              </span>
              <span className="text-sm leading-relaxed text-silver-300">{step}</span>
            </li>
          ))}
        </ol>
      </div>
      <div className="rounded-3xl bg-white p-6 sm:p-8">
        <p className="text-sm text-ink-500">Prefer to talk?</p>
        <p className="font-display mt-2 text-xl font-semibold text-foreground">{CONTACT_PHONE_DISPLAY}</p>
        <div className="mt-4 flex flex-wrap gap-x-6 gap-y-2 text-sm font-semibold">
          <a href={CONTACT_PHONE_TEL} className="text-ink-900 underline-offset-4 hover:underline">
            Call
          </a>
          <a
            href={CONTACT_WHATSAPP_URL}
            target="_blank"
            rel="noreferrer"
            className="text-ink-900 underline-offset-4 hover:underline"
          >
            WhatsApp
          </a>
        </div>
      </div>
    </aside>
  );
}

export function BookingPage() {
  const [groups, setGroups] = useState<ServiceCategoryGroup[]>([]);

  useEffect(() => {
    servicesApi
      .listServiceCatalog()
      .then((services) => setGroups(groupServicesByCategory(services)))
      .catch(() => setGroups([]));
  }, []);

  return (
    <>
      <PageHeader
        eyebrow={IS_SALON_OPEN ? "Reserve your visit" : "Opening soon"}
        title={IS_SALON_OPEN ? "Book an appointment" : "We're not open yet"}
        description={
          IS_SALON_OPEN
            ? "Tell us what you'd like and when - we'll confirm your slot by phone or WhatsApp."
            : "Vismaya is getting ready to open in Visakhapatnam."
        }
        aside={<HeaderPhotos images={[manPortrait, modernSalon, womanPortrait]} />}
      />
      <Section tone="canvas">
        <div className="grid gap-8 lg:grid-cols-12 lg:gap-10">
          <div className="lg:col-span-8">
            {IS_SALON_OPEN ? <AppointmentForm groups={groups} /> : <WaitlistForm groups={groups} />}
          </div>
          <div className="lg:col-span-4">
            <BookingSidebar />
          </div>
        </div>
      </Section>
    </>
  );
}
