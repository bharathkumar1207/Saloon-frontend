import { useEffect, useState } from "react";
import * as consentApi from "../../../../apis/consent-api";
import type { Customer } from "../../../../apis/customers-api";
import { ApiError } from "../../../../apis/api-client";
import { Modal } from "../../../../shared/components/modal/modal";
import { Button } from "../../../../shared/components/button/button";
import { StatusBadge } from "../../../../shared/components/status-badge/status-badge";
import { useToast } from "../../../../shared/components/toast/toast-context";
import { formatDateTime } from "../../../../shared/lib/format-date";

const STATUS: Record<consentApi.ConsentStatus, { label: string; tone: "good" | "info" | "warning" | "critical" | "neutral" }> = {
  not_asked: { label: "Not asked", tone: "neutral" },
  pending: { label: "Awaiting reply", tone: "warning" },
  given: { label: "Accepted", tone: "good" },
  declined: { label: "Declined", tone: "critical" },
  withdrawn: { label: "Withdrawn", tone: "critical" },
};

const LANGUAGE_NAMES: Record<string, string> = { en: "English", te: "Telugu", hi: "Hindi" };

const ACTION_LABELS: Record<string, string> = {
  requested: "Consent link sent on WhatsApp",
  accepted: "Accepted",
  declined: "Declined",
  withdrawn: "Withdrawal recorded",
};

export function ConsentBadge({ customer, onClick }: { customer: Customer; onClick?: () => void }) {
  const status = STATUS[customer.consent_status] ?? STATUS.not_asked;
  return (
    <button type="button" onClick={onClick} className="rounded-full" title="View consent details">
      <StatusBadge tone={status.tone}>{status.label}</StatusBadge>
    </button>
  );
}

// Manager view of one customer's consent: their answer (response, date &
// time, language), what they opted into, the full history, and a way to
// record a withdrawal they asked for in person.
export function CustomerConsentModal({
  customer,
  onClose,
  onChanged,
}: {
  customer: Customer | null;
  onClose: () => void;
  onChanged: () => void;
}) {
  const toast = useToast();
  const [history, setHistory] = useState<consentApi.ConsentEvent[] | null>(null);
  const [isWithdrawing, setIsWithdrawing] = useState(false);

  useEffect(() => {
    if (!customer) return;
    let cancelled = false;
    consentApi
      .getConsentHistory(customer.id)
      .then((events) => {
        if (!cancelled) setHistory(events);
      })
      .catch(() => {
        if (!cancelled) setHistory([]);
      });
    return () => {
      cancelled = true;
    };
  }, [customer]);

  async function withdraw() {
    if (!customer) return;
    if (!window.confirm(`Record that ${customer.name ?? customer.phone} withdrew consent? No more WhatsApp messages will be sent to them.`)) {
      return;
    }
    setIsWithdrawing(true);
    try {
      await consentApi.withdrawConsent(customer.id);
      toast.success("Withdrawal recorded.");
      onChanged();
      onClose();
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : "Couldn't record the withdrawal.");
    } finally {
      setIsWithdrawing(false);
    }
  }

  const status = customer ? (STATUS[customer.consent_status] ?? STATUS.not_asked) : null;
  const optIns = customer
    ? [
        { label: "Bills & updates on WhatsApp", on: customer.whatsapp_service_consent },
        { label: "Offers on WhatsApp", on: customer.marketing_whatsapp },
        { label: "Offers by email", on: customer.marketing_email },
        { label: "Review requests", on: customer.review_requests },
      ]
    : [];

  return (
    <Modal isOpen={customer !== null} onClose={onClose} maxWidthClassName="max-w-lg">
      {customer && status ? (
        <>
          <h2 className="font-semibold text-ink-900">Consent - {customer.name ?? customer.phone}</h2>
          <div className="mt-4 grid grid-cols-3 gap-3 rounded-xl bg-canvas p-4 text-sm">
            <div>
              <p className="text-xs text-ink-500">Response</p>
              <div className="mt-1">
                <StatusBadge tone={status.tone}>{status.label}</StatusBadge>
              </div>
            </div>
            <div>
              <p className="text-xs text-ink-500">Date & time</p>
              <p className="mt-1 font-medium text-ink-900">
                {customer.consent?.respondedAt ? formatDateTime(customer.consent.respondedAt) : "-"}
              </p>
            </div>
            <div>
              <p className="text-xs text-ink-500">Language</p>
              <p className="mt-1 font-medium text-ink-900">
                {customer.consent?.language ? LANGUAGE_NAMES[customer.consent.language] : "-"}
              </p>
            </div>
          </div>

          <ul className="mt-4 grid gap-2 sm:grid-cols-2">
            {optIns.map((item) => (
              <li key={item.label} className="flex items-center justify-between gap-2 rounded-lg border border-ink-100 px-3 py-2 text-sm">
                <span className="text-ink-700">{item.label}</span>
                <span className={`text-xs font-medium ${item.on ? "text-status-good-fg" : "text-ink-400"}`}>
                  {item.on ? "Yes" : "No"}
                </span>
              </li>
            ))}
          </ul>

          <h3 className="mt-6 text-sm font-semibold text-ink-900">History</h3>
          {history === null ? (
            <p className="mt-2 text-sm text-ink-500">Loading…</p>
          ) : history.length === 0 ? (
            <p className="mt-2 text-sm text-ink-500">No consent activity yet.</p>
          ) : (
            <ol className="mt-2 flex max-h-56 flex-col gap-2 overflow-y-auto">
              {history.map((event) => (
                <li key={event.id} className="flex items-start justify-between gap-3 border-b border-ink-100 pb-2 text-sm last:border-0">
                  <span>
                    <span className="block text-ink-800">{ACTION_LABELS[event.action] ?? event.action}</span>
                    <span className="block text-xs text-ink-400">
                      {event.source === "consent_link" ? "By the customer (link)" : event.actor_name ? `By ${event.actor_name}` : event.source}
                      {event.choices?.language ? ` · ${LANGUAGE_NAMES[event.choices.language]}` : ""}
                      {event.notice_version ? ` · wording ${event.notice_version}` : ""}
                    </span>
                  </span>
                  <span className="shrink-0 text-xs text-ink-500">{formatDateTime(event.created_at)}</span>
                </li>
              ))}
            </ol>
          )}

          <div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
            <Button variant="outline" onClick={onClose}>
              Close
            </Button>
            {customer.consent_status === "given" || customer.consent_status === "pending" ? (
              <Button variant="outline" onClick={withdraw} disabled={isWithdrawing}>
                {isWithdrawing ? "Saving…" : "Record withdrawal"}
              </Button>
            ) : null}
          </div>
        </>
      ) : null}
    </Modal>
  );
}
