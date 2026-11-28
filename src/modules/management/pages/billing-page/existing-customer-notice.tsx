import type { CustomerLookup } from "../../../../apis/customers-api";
import { formatDateTime } from "../../../../shared/lib/format-date";

// Shown under the phone field when the number belongs to a saved customer.
// The bill always links to that customer; if a different name/email was
// typed, staff choose whether to also update the saved record.
export function ExistingCustomerNotice({
  match,
  typedName,
  typedEmail,
  updateSaved,
  onUpdateSavedChange,
  onUseSaved,
}: {
  match: CustomerLookup;
  typedName: string;
  typedEmail: string;
  updateSaved: boolean;
  onUpdateSavedChange: (value: boolean) => void;
  onUseSaved: () => void;
}) {
  const name = typedName.trim();
  const email = typedEmail.trim();
  const savedName = match.name?.trim() ?? "";
  // A missing saved name/email is simply filled in - only a real difference asks.
  const nameDiffers = name !== "" && savedName !== "" && name.toLowerCase() !== savedName.toLowerCase();
  // The saved email only arrives masked, so any typed email counts as a change.
  const emailDiffers = email !== "" && Boolean(match.email);
  const differs = nameDiffers || emailDiffers;

  return (
    <div className="rounded-xl bg-status-info-bg px-3.5 py-3 text-sm text-status-info-fg">
      <p className="font-medium">Existing customer{savedName ? `: ${savedName}` : " (no name saved)"}</p>
      <p className="mt-0.5 text-xs opacity-80">
        {match.visits} previous {match.visits === 1 ? "bill" : "bills"}
        {match.last_visit ? ` · last visit ${formatDateTime(match.last_visit)}` : ""}
      </p>

      {differs ? (
        <div className="mt-3 border-t border-current/15 pt-3">
          <p className="text-xs">
            Saved as <span className="font-semibold">{savedName || "no name"}</span>
            {match.email ? ` (${match.email})` : ""}. This bill will still be added to this customer.
          </p>
          <label className="mt-2 flex cursor-pointer items-start gap-2 text-xs">
            <input
              type="checkbox"
              checked={updateSaved}
              onChange={(event) => onUpdateSavedChange(event.target.checked)}
              className="mt-0.5"
            />
            <span>
              Also update the{" "}
              {nameDiffers && emailDiffers ? "name and email" : nameDiffers ? "name" : "email"} typed here to their
              record
            </span>
          </label>
          <button type="button" onClick={onUseSaved} className="mt-2 text-xs font-semibold underline">
            Use saved details instead
          </button>
        </div>
      ) : null}
    </div>
  );
}
