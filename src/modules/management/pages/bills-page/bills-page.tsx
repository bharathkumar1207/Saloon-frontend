import { RevealableContact } from "../../../../shared/components/revealable-contact/revealable-contact";
import { ConsentSettingsPanel } from "./consent-settings-panel";
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import * as billsApi from "../../../../apis/bills-api";
import * as taxSettingsApi from "../../../../apis/tax-settings-api";
import { ApiError } from "../../../../apis/api-client";
import { managementRoutes } from "../../../../setup/routes";
import { useAuth } from "../../auth/auth-context";
import { useToast } from "../../../../shared/components/toast/toast-context";
import { ButtonLink, Button } from "../../../../shared/components/button/button";
import { StatCard } from "../../../../shared/components/stat-card/stat-card";
import { StatusBadge } from "../../../../shared/components/status-badge/status-badge";
import { paymentStatusTone } from "../../../../shared/lib/status-tone";
import { formatDateTime } from "../../../../shared/lib/format-date";
import { PlusIcon } from "../../../../shared/components/icons/icons";
import { Pagination } from "../../../../shared/components/pagination/pagination";
import { useDebouncedValue } from "../../../../shared/lib/use-debounced-value";

const PAGE_SIZE = 20;

type Tab = "bills" | "tax-settings" | "consent";

const inputClasses =
  "w-full border border-border bg-surface px-3 py-2 text-sm text-foreground outline-none focus:border-primary";

function TaxSettingsPanel() {
  const toast = useToast();
  const [components, setComponents] = useState<taxSettingsApi.TaxComponentConfig[]>([]);
  const [taxBase, setTaxBase] = useState<taxSettingsApi.TaxBase>("after_discount");
  const [isLoading, setIsLoading] = useState(true);
  const [newName, setNewName] = useState("");
  const [newPercent, setNewPercent] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    taxSettingsApi
      .getTaxSettings()
      .then((settings) => {
        setComponents(settings.components);
        setTaxBase(settings.tax_base);
      })
      .finally(() => setIsLoading(false));
  }, []);

  function addComponent() {
    setError(null);
    const name = newName.trim();
    const percent = Number(newPercent);
    if (!name) {
      setError("Enter a tax name (e.g. CGST, SGST, IGST).");
      return;
    }
    if (!Number.isFinite(percent) || percent < 0 || percent > 100) {
      setError("Percent must be a number between 0 and 100.");
      return;
    }
    if (components.some((c) => c.name.toLowerCase() === name.toLowerCase())) {
      setError(`"${name}" is already added.`);
      return;
    }
    setComponents((prev) => [...prev, { name, percent }]);
    setNewName("");
    setNewPercent("");
  }

  function removeComponent(name: string) {
    setComponents((prev) => prev.filter((c) => c.name !== name));
  }

  async function handleSave() {
    setError(null);
    setIsSubmitting(true);
    try {
      await taxSettingsApi.updateTaxSettings({ components, taxBase });
      toast.success("Tax settings updated.");
    } catch (err) {
      const message = err instanceof ApiError ? err.message : "Failed to update tax settings.";
      setError(message);
      toast.error(message);
    } finally {
      setIsSubmitting(false);
    }
  }

  if (isLoading) {
    return <p className="mt-6 text-muted">Loading…</p>;
  }

  return (
    <div className="mt-6 max-w-2xl border border-border bg-surface p-5">
      <h2 className="font-semibold text-foreground">Tax Settings</h2>
      <p className="mt-1 text-sm text-muted">
        These tax components are applied automatically to every new bill, computed as a
        percentage of the bill - not a flat amount.
      </p>

      <div className="mt-4 flex flex-wrap gap-2">
        {components.length === 0 ? (
          <p className="text-sm text-muted">No tax components configured yet.</p>
        ) : (
          components.map((component) => (
            <span
              key={component.name}
              className="inline-flex items-center gap-1.5 border border-border bg-background px-2.5 py-1 text-xs font-medium text-foreground"
            >
              {component.name} - {component.percent}%
              <button
                type="button"
                onClick={() => removeComponent(component.name)}
                aria-label={`Remove ${component.name}`}
                className="text-muted hover:text-red-600"
              >
                ×
              </button>
            </span>
          ))
        )}
      </div>

      <div className="mt-3 flex flex-wrap items-end gap-2">
        <label className="text-sm font-medium text-foreground">
          Name
          <input
            value={newName}
            onChange={(event) => setNewName(event.target.value)}
            placeholder="e.g. CGST, SGST, IGST, Cess"
            className={`mt-1 ${inputClasses} w-40`}
          />
        </label>
        <label className="text-sm font-medium text-foreground">
          Percent
          <input
            type="number"
            min={0}
            max={100}
            step="0.01"
            value={newPercent}
            onChange={(event) => setNewPercent(event.target.value)}
            className={`mt-1 ${inputClasses} w-24`}
          />
        </label>
        <button
          type="button"
          onClick={addComponent}
          className="border border-border bg-surface px-3 py-2 text-sm font-medium text-foreground transition hover:bg-background"
        >
          Add
        </button>
      </div>

      <div className="mt-5">
        <p className="text-sm font-medium text-foreground">Tax is calculated on</p>
        <div className="mt-2 flex flex-col gap-2">
          <label className="flex items-start gap-2 text-sm text-foreground">
            <input
              type="radio"
              name="tax-base"
              checked={taxBase === "after_discount"}
              onChange={() => setTaxBase("after_discount")}
              className="mt-1"
            />
            <span>
              <span className="font-medium">Subtotal minus discount</span>
              <span className="block text-xs text-muted">
                Standard GST practice - tax is computed on what the customer actually pays after
                any discount (e.g. ₹1000 bill with ₹100 discount → tax computed on ₹900).
              </span>
            </span>
          </label>
          <label className="flex items-start gap-2 text-sm text-foreground">
            <input
              type="radio"
              name="tax-base"
              checked={taxBase === "subtotal"}
              onChange={() => setTaxBase("subtotal")}
              className="mt-1"
            />
            <span>
              <span className="font-medium">Full subtotal (before discount)</span>
              <span className="block text-xs text-muted">
                Tax is computed on the original bill amount regardless of any discount applied.
              </span>
            </span>
          </label>
        </div>
      </div>

      {error ? <p className="mt-3 text-sm text-red-600">{error}</p> : null}

      <Button onClick={handleSave} disabled={isSubmitting} className="mt-4 disabled:opacity-60">
        {isSubmitting ? "Saving…" : "Save Tax Settings"}
      </Button>
    </div>
  );
}

export function BillsPage() {
  const { user } = useAuth();
  const isManager = user?.role === "manager";
  const [tab, setTab] = useState<Tab>("bills");
  const [bills, setBills] = useState<billsApi.Bill[]>([]);
  const [total, setTotal] = useState(0);
  const [isLoading, setIsLoading] = useState(true);
  const [stats, setStats] = useState<billsApi.BillStats | null>(null);

  const [search, setSearch] = useState("");
  const debouncedSearch = useDebouncedValue(search);
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const [page, setPage] = useState(1);

  const hasFilters = search.trim() !== "" || dateFrom !== "" || dateTo !== "";

  function clearFilters() {
    setSearch("");
    setDateFrom("");
    setDateTo("");
  }

  // Revenue totals are manager-only (the API refuses them for staff).
  useEffect(() => {
    if (!isManager) return;
    billsApi.getBillStats().then(setStats).catch(() => {});
  }, [isManager]);

  useEffect(() => {
    setPage(1);
  }, [debouncedSearch, dateFrom, dateTo]);

  useEffect(() => {
    setIsLoading(true);
    billsApi
      .listBillsPaged({
        page,
        pageSize: PAGE_SIZE,
        search: debouncedSearch || undefined,
        dateFrom: dateFrom || undefined,
        dateTo: dateTo || undefined,
      })
      .then((result) => {
        setBills(result.items);
        setTotal(result.total);
      })
      .finally(() => setIsLoading(false));
  }, [page, debouncedSearch, dateFrom, dateTo]);

  return (
    <div>
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <h1 className="text-2xl font-semibold text-foreground">Bills</h1>
        <ButtonLink
          to={managementRoutes.billing}
          variant="primary"
          className="gap-1.5 self-start sm:self-auto"
        >
          <PlusIcon className="h-4 w-4" /> New Bill
        </ButtonLink>
      </div>

      {isManager ? (
        <div className="mt-4 flex gap-1 border-b border-border">
          <button
            type="button"
            onClick={() => setTab("bills")}
            className={`px-4 py-2 text-sm font-medium transition ${
              tab === "bills"
                ? "border-b-2 border-foreground text-foreground"
                : "border-b-2 border-transparent text-muted hover:text-foreground"
            }`}
          >
            Bills
          </button>
          <button
            type="button"
            onClick={() => setTab("tax-settings")}
            className={`px-4 py-2 text-sm font-medium transition ${
              tab === "tax-settings"
                ? "border-b-2 border-foreground text-foreground"
                : "border-b-2 border-transparent text-muted hover:text-foreground"
            }`}
          >
            Tax Settings
          </button>
          <button
            type="button"
            onClick={() => setTab("consent")}
            className={`px-4 py-2 text-sm font-medium transition ${
              tab === "consent"
                ? "border-b-2 border-foreground text-foreground"
                : "border-b-2 border-transparent text-muted hover:text-foreground"
            }`}
          >
            Customer Consent
          </button>
        </div>
      ) : null}

      {tab === "tax-settings" ? <TaxSettingsPanel /> : null}
      {tab === "consent" ? <ConsentSettingsPanel /> : null}

      {tab === "bills" && stats ? (
        <div className="mt-6 grid gap-4 sm:grid-cols-3">
          <StatCard
            label="Today"
            value={`₹${stats.today.total.toFixed(2)}`}
            caption={`${stats.today.count} bill${stats.today.count === 1 ? "" : "s"}`}
          />
          <StatCard
            label="This Month"
            value={`₹${stats.month.total.toFixed(2)}`}
            caption={`${stats.month.count} bill${stats.month.count === 1 ? "" : "s"}`}
          />
          <StatCard
            label="All Time"
            value={`₹${stats.allTime.total.toFixed(2)}`}
            caption={`${stats.allTime.count} bill${stats.allTime.count === 1 ? "" : "s"}`}
          />
        </div>
      ) : null}

      {tab === "bills" ? (
      <>
      <div className="mt-6 flex flex-col gap-3 border border-border bg-surface p-4 sm:flex-row sm:flex-wrap sm:items-end">
        <label className="text-sm font-medium text-foreground sm:min-w-[200px] sm:flex-1">
          Search
          <input
            type="text"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Customer name, phone, or bill #"
            className={`mt-1 ${inputClasses}`}
          />
        </label>
        <div className="flex gap-3">
          <label className="flex-1 text-sm font-medium text-foreground sm:flex-none">
            From
            <input
              type="date"
              value={dateFrom}
              onChange={(event) => setDateFrom(event.target.value)}
              className={`mt-1 ${inputClasses}`}
            />
          </label>
          <label className="flex-1 text-sm font-medium text-foreground sm:flex-none">
            To
            <input
              type="date"
              value={dateTo}
              onChange={(event) => setDateTo(event.target.value)}
              className={`mt-1 ${inputClasses}`}
            />
          </label>
        </div>
        {hasFilters ? (
          <button
            type="button"
            onClick={clearFilters}
            className="self-start px-3 py-2 text-sm font-medium text-muted hover:text-foreground sm:self-auto"
          >
            Clear
          </button>
        ) : null}
      </div>

      {!isLoading && hasFilters ? (
        <p className="mt-3 text-sm text-muted">Showing {total} matching bills.</p>
      ) : null}

      {isLoading ? (
        <p className="mt-3 text-muted">Loading…</p>
      ) : bills.length === 0 ? (
        <p className="mt-3 border border-border bg-surface p-4 text-muted">
          {hasFilters ? "No bills match these filters." : "No bills yet."}
        </p>
      ) : (
        <>
          {/* Mobile: stacked cards — a 7-column table forces horizontal
              scrolling on narrow screens, which is awkward to read and
              easy to swipe past by accident. */}
          <div className="mt-3 flex flex-col gap-3 sm:hidden">
            {bills.map((bill) => (
              <Link
                key={bill.id}
                to={managementRoutes.billDetail(bill.id)}
                className="block border border-border bg-surface p-4"
              >
                <div className="flex items-start justify-between gap-2">
                  <span className="font-medium text-primary-700">{bill.bill_number}</span>
                  <span className="text-right font-semibold text-foreground">
                    ₹{Number(bill.total).toFixed(2)}
                  </span>
                </div>
                <p className="mt-1 text-sm text-muted">{bill.customer_name ?? "Walk-in"}</p>
                {bill.customer_phone ? (
                  <RevealableContact
                    className="mt-1 text-xs text-muted"
                    phone={bill.customer_phone}
                    onReveal={() => billsApi.revealBillContact(bill.id)}
                  />
                ) : null}
                <div className="mt-2 flex items-center justify-between text-xs">
                  <span className="flex items-center gap-2">
                    <span className="text-muted capitalize">{bill.payment_method}</span>
                    <StatusBadge tone={paymentStatusTone(bill.payment_status)}>{bill.payment_status}</StatusBadge>
                  </span>
                  <span className="text-muted">{formatDateTime(bill.created_at)}</span>
                </div>
                {bill.created_by_name ? (
                  <p className="mt-1 text-xs text-muted">Billed by {bill.created_by_name}</p>
                ) : null}
              </Link>
            ))}
          </div>

          <div className="mt-3 hidden overflow-x-auto border border-border bg-surface sm:block">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border text-left text-muted">
                  <th className="px-4 py-3 font-medium">Bill #</th>
                  <th className="px-4 py-3 font-medium">Customer</th>
                  <th className="px-4 py-3 font-medium">Payment</th>
                  <th className="px-4 py-3 font-medium">Status</th>
                  <th className="px-4 py-3 text-right font-medium">Total</th>
                  <th className="px-4 py-3 font-medium">Billed By</th>
                  <th className="px-4 py-3 font-medium">Date</th>
                </tr>
              </thead>
              <tbody>
                {bills.map((bill) => (
                  <tr key={bill.id} className="border-b border-border last:border-0">
                    <td className="px-4 py-3">
                      <Link
                        to={managementRoutes.billDetail(bill.id)}
                        className="font-medium text-primary-700 hover:underline"
                      >
                        {bill.bill_number}
                      </Link>
                    </td>
                    <td className="px-4 py-3 text-muted">
                      {bill.customer_name ?? "Walk-in"}
                      {bill.customer_phone ? (
                        <div className="mt-0.5">
                          <RevealableContact
                            className="text-xs text-muted"
                            phone={bill.customer_phone}
                            onReveal={() => billsApi.revealBillContact(bill.id)}
                          />
                        </div>
                      ) : null}
                    </td>
                    <td className="px-4 py-3 text-muted capitalize">{bill.payment_method}</td>
                    <td className="px-4 py-3">
                      <StatusBadge tone={paymentStatusTone(bill.payment_status)}>{bill.payment_status}</StatusBadge>
                    </td>
                    <td className="px-4 py-3 text-right font-medium text-foreground">
                      ₹{Number(bill.total).toFixed(2)}
                    </td>
                    <td className="px-4 py-3 text-muted">{bill.created_by_name ?? "-"}</td>
                    <td className="px-4 py-3 text-muted">{formatDateTime(bill.created_at)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <Pagination page={page} pageSize={PAGE_SIZE} total={total} onPageChange={setPage} />
        </>
      )}
      </>
      ) : null}
    </div>
  );
}
