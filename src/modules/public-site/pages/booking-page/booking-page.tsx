import { useEffect, useState, type FormEvent } from "react";
import * as servicesApi from "../../../../apis/services-api";
import { groupServicesByCategory, type ServiceCategoryGroup } from "../../../../shared/lib/group-services";
import { CONTACT_EMAIL, IS_SALON_OPEN } from "../../../../setup/site-config";
import { createBooking, type BookingLocationType } from "../../../../apis/booking-api";
import { ApiError } from "../../../../apis/api-client";
import { LocationPinPicker, type LatLng } from "../../../../shared/components/location-pin-picker/location-pin-picker";
import { isValidPhone, PHONE_ERROR_MESSAGE } from "../../../../shared/lib/phone";

const inputClasses =
  "mt-1 w-full rounded-md border border-border bg-surface px-3 py-2 text-sm text-foreground outline-none focus:border-primary";

function WaitlistForm({ groups }: { groups: ServiceCategoryGroup[] }) {
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [service, setService] = useState("");

  function handleSubmit(event: FormEvent) {
    event.preventDefault();
    const subject = encodeURIComponent("Waitlist signup — notify me at launch");
    const body = encodeURIComponent(
      `Name: ${name}\nPhone: ${phone}\nInterested in: ${service || "Not specified"}`,
    );
    window.location.href = `mailto:${CONTACT_EMAIL}?subject=${subject}&body=${body}`;
  }

  return (
    <section className="mx-auto max-w-xl px-4 py-16 text-center">
      <span className="eyebrow text-gold-600">Opening Soon</span>
      <h1 className="font-display mt-4 text-3xl font-semibold sm:text-4xl">We're Not Open Yet</h1>
      <p className="mt-2 text-muted">
        Vismaya is getting ready to open in Visakhapatnam. Leave your details and we'll notify
        you the moment we're accepting appointments.
      </p>

      <form onSubmit={handleSubmit} className="mt-8 flex flex-col gap-4 text-left">
        <div>
          <label htmlFor="waitlist-name" className="text-sm font-medium text-foreground">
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
          <label htmlFor="waitlist-phone" className="text-sm font-medium text-foreground">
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
          <label htmlFor="waitlist-service" className="text-sm font-medium text-foreground">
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
        <button type="submit" className="btn-premium bg-primary text-surface hover:bg-primary-600">
          Notify Me at Launch
        </button>
      </form>
    </section>
  );
}

const locationOptions: { value: BookingLocationType; label: string; description: string }[] = [
  {
    value: "in_studio",
    label: "Community Visit",
    description: "Visit our studio — for residents of the community only.",
  },
  {
    value: "home_service",
    label: "Vismaya At Home",
    description: "Our team comes to your doorstep at the time you choose.",
  },
];

function localNow(): Date {
  const now = new Date();
  const offset = now.getTimezoneOffset();
  return new Date(now.getTime() - offset * 60 * 1000);
}

function todayDateString(): string {
  return localNow().toISOString().slice(0, 10);
}

function nowTimeString(): string {
  return localNow().toISOString().slice(11, 16);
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
    const appointmentDate = new Date(`${appointmentDateStr}T${appointmentTimeStr}`);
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
      <section className="mx-auto max-w-xl px-4 py-16 text-center">
        <span className="eyebrow text-gold-600">Request Sent</span>
        <h1 className="font-display mt-4 text-3xl font-semibold sm:text-4xl">Thank You, {name}!</h1>
        <p className="mt-3 text-muted">
          We've received your {locationType === "home_service" ? "Vismaya At Home" : "Community Visit"}{" "}
          request. Our team will call or message you on {phone} shortly to confirm.
        </p>
      </section>
    );
  }

  return (
    <section className="mx-auto max-w-xl px-4 py-16">
      <p className="eyebrow text-gold-600">Reserve Your Visit</p>
      <h1 className="font-display mt-2 text-3xl font-semibold sm:text-4xl">Book an Appointment</h1>
      <p className="mt-2 text-muted">
        Fill in your details and preferred time — we'll confirm by phone or WhatsApp.
      </p>

      <div className="mt-8 grid gap-3 sm:grid-cols-2">
        {locationOptions.map((option) => (
          <button
            key={option.value}
            type="button"
            onClick={() => setLocationType(option.value)}
            className={`rounded-md border px-4 py-3 text-left transition ${
              locationType === option.value
                ? "border-primary bg-primary/5"
                : "border-border bg-surface hover:border-primary/50"
            }`}
          >
            <span className="block text-sm font-semibold text-foreground">{option.label}</span>
            <span className="mt-1 block text-xs text-muted">{option.description}</span>
          </button>
        ))}
      </div>

      <form onSubmit={handleSubmit} className="mt-8 flex flex-col gap-4">
        <div>
          <label htmlFor="booking-name" className="text-sm font-medium text-foreground">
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
          <label htmlFor="booking-phone" className="text-sm font-medium text-foreground">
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
        <div>
          <label htmlFor="booking-email" className="text-sm font-medium text-foreground">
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
        <div>
          <label htmlFor="booking-service" className="text-sm font-medium text-foreground">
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
                  className="flex items-center gap-2 rounded-full border border-border bg-surface px-3 py-1 text-xs text-foreground"
                >
                  {item}
                  <button
                    type="button"
                    aria-label={`Remove ${item}`}
                    onClick={() =>
                      setSelectedServices((current) => current.filter((service) => service !== item))
                    }
                    className="text-muted hover:text-foreground"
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
            <label htmlFor="booking-address" className="text-sm font-medium text-foreground">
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
            <div className="mt-3">
              <span className="text-sm font-medium text-foreground">Pin Your Location</span>
              <div className="mt-1">
                <LocationPinPicker value={pin} onChange={setPin} />
              </div>
            </div>
          </div>
        ) : null}
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label htmlFor="booking-date" className="text-sm font-medium text-foreground">
              Preferred Date
            </label>
            <input
              id="booking-date"
              type="date"
              required
              min={todayDateString()}
              value={appointmentDateStr}
              onChange={(event) => setAppointmentDateStr(event.target.value)}
              className={inputClasses}
            />
          </div>
          <div>
            <label htmlFor="booking-time" className="text-sm font-medium text-foreground">
              Preferred Time
            </label>
            <input
              id="booking-time"
              type="time"
              required
              min={appointmentDateStr === todayDateString() ? nowTimeString() : undefined}
              value={appointmentTimeStr}
              onChange={(event) => setAppointmentTimeStr(event.target.value)}
              className={inputClasses}
            />
          </div>
        </div>
        <div>
          <label htmlFor="booking-notes" className="text-sm font-medium text-foreground">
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
        {error ? <p className="text-sm text-red-600">{error}</p> : null}
        <button
          type="submit"
          disabled={isSubmitting}
          className="btn-premium bg-primary text-surface hover:bg-primary-600 disabled:opacity-60"
        >
          {isSubmitting ? "Sending…" : "Request Appointment"}
        </button>
      </form>
    </section>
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

  return IS_SALON_OPEN ? <AppointmentForm groups={groups} /> : <WaitlistForm groups={groups} />;
}
