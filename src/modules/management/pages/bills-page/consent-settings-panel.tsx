import { useEffect, useState } from "react";
import * as consentApi from "../../../../apis/consent-api";
import { ApiError } from "../../../../apis/api-client";
import { useToast } from "../../../../shared/components/toast/toast-context";
import { StatusBadge } from "../../../../shared/components/status-badge/status-badge";

// Bills -> Customer consent (DPDP Act). When on, a customer who hasn't
// accepted yet gets a consent link on WhatsApp instead of their bill; the
// bill is sent automatically once they accept.
export function ConsentSettingsPanel() {
  const toast = useToast();
  const [settings, setSettings] = useState<consentApi.ConsentSettings | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [hasError, setHasError] = useState(false);

  useEffect(() => {
    consentApi
      .getConsentSettings()
      .then(setSettings)
      .catch(() => setHasError(true));
  }, []);

  async function toggle(enabled: boolean) {
    setIsSaving(true);
    try {
      setSettings(await consentApi.updateConsentSettings(enabled));
      toast.success(enabled ? "Customer consent is on." : "Customer consent is off.");
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : "Couldn't update the setting.");
    } finally {
      setIsSaving(false);
    }
  }

  if (hasError) {
    return <p className="mt-6 text-sm text-ink-500">Couldn't load the consent setting. Refresh to try again.</p>;
  }
  if (!settings) {
    return <p className="mt-6 text-sm text-ink-500">Loading…</p>;
  }

  const steps = [
    "Staff sends the bill on WhatsApp as usual.",
    "If the customer hasn't accepted yet, they get a short message with their personal consent link instead (valid 7 days).",
    "They open it, pick a language (English, Telugu or Hindi) and accept - optional offers stay off unless they switch them on.",
    "Their waiting bill is sent automatically. From then on, bills go straight to them.",
  ];

  return (
    <div className="mt-6 grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
      <section className="border border-border bg-surface p-5 sm:p-6">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2 className="font-semibold text-ink-900">Customer consent (DPDP Act)</h2>
            <p className="mt-1 text-sm text-ink-500">
              Ask customers to accept before their bill and updates are sent to them on WhatsApp.
            </p>
          </div>
          <StatusBadge tone={settings.enabled ? "good" : "neutral"}>{settings.enabled ? "On" : "Off"}</StatusBadge>
        </div>

        <label className="mt-5 flex cursor-pointer items-center justify-between gap-4 rounded-xl bg-canvas px-4 py-3.5">
          <span>
            <span className="block text-sm font-medium text-ink-900">Require consent before sending bills</span>
            <span className="block text-xs text-ink-500">Applies to customers who haven't accepted yet.</span>
          </span>
          <input
            type="checkbox"
            role="switch"
            checked={settings.enabled}
            disabled={isSaving}
            onChange={(event) => toggle(event.target.checked)}
            className="h-5 w-5 shrink-0"
          />
        </label>

        <p className="mt-4 text-xs text-ink-400">
          Consent wording version {settings.noticeVersion}. Each customer's answer, date and time, and language are saved
          on their customer record.
        </p>
      </section>

      <section className="border border-border bg-surface p-5 sm:p-6">
        <h2 className="font-semibold text-ink-900">How it works</h2>
        <ol className="mt-4 flex flex-col gap-3">
          {steps.map((step, index) => (
            <li key={step} className="flex gap-3 text-sm text-ink-600">
              <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-ink-900 text-xs font-semibold text-white">
                {index + 1}
              </span>
              {step}
            </li>
          ))}
        </ol>
        <p className="mt-4 rounded-xl bg-canvas px-4 py-3 text-xs text-ink-500">
          If a customer declines, nothing is sent on WhatsApp - print or hand over their receipt instead.
        </p>
      </section>
    </div>
  );
}
