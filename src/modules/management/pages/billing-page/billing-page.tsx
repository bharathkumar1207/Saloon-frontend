import { useEffect, useMemo, useRef, useState, type KeyboardEvent } from "react";
import * as servicesApi from "../../../../apis/services-api";
import * as employeesApi from "../../../../apis/employees-api";
import * as billsApi from "../../../../apis/bills-api";
import * as customersApi from "../../../../apis/customers-api";
import * as taxSettingsApi from "../../../../apis/tax-settings-api";
import { ApiError, resolveImageUrl } from "../../../../apis/api-client";
import { Modal } from "../../../../shared/components/modal/modal";
import { PrintPortal } from "../../../../shared/components/print-portal/print-portal";
import { useToast } from "../../../../shared/components/toast/toast-context";
import { formatDateTime } from "../../../../shared/lib/format-date";
import { isValidPhone, PHONE_ERROR_MESSAGE } from "../../../../shared/lib/phone";
import { BillReceipt, type BillReceiptProps } from "../../components/bill-receipt/bill-receipt";
import { ExistingCustomerNotice } from "./existing-customer-notice";

const RECENT_BILLS_LIMIT = 8;

type CartItem = {
  key: string;
  serviceId: string;
  serviceName: string;
  employeeId: string;
  price: number;
  quantity: number;
};

const inputClasses =
  "mt-1 w-full border border-border bg-surface px-3 py-2 text-sm text-foreground outline-none focus:border-primary";

const SEARCH_RESULTS_LIMIT = 8;

export function BillingPage() {
  const toast = useToast();
  const [services, setServices] = useState<servicesApi.Service[]>([]);
  const [employees, setEmployees] = useState<employeesApi.Employee[]>([]);
  const [cart, setCart] = useState<CartItem[]>([]);
  const [customerName, setCustomerName] = useState("");
  const [customerPhone, setCustomerPhone] = useState("");
  const [customerEmail, setCustomerEmail] = useState("");
  // Saved customer whose phone matches what's typed (same phone = same customer).
  const [matchedCustomer, setMatchedCustomer] = useState<customersApi.CustomerLookup | null>(null);
  const [updateSavedDetails, setUpdateSavedDetails] = useState(false);
  const [discountPercent, setDiscountPercent] = useState(0);
  const [defaultTaxBase, setDefaultTaxBase] = useState<taxSettingsApi.TaxBase>("after_discount");
  const [defaultTaxComponents, setDefaultTaxComponents] = useState<taxSettingsApi.TaxComponentConfig[]>([]);
  const [taxComponents, setTaxComponents] = useState<taxSettingsApi.TaxComponentConfig[]>([]);
  const [newTaxName, setNewTaxName] = useState("");
  const [newTaxPercent, setNewTaxPercent] = useState("");
  const [paymentMethod, setPaymentMethod] = useState<billsApi.PaymentMethod>("cash");
  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [completedBill, setCompletedBill] = useState<BillReceiptProps | null>(null);
  const [completedBillId, setCompletedBillId] = useState<string | null>(null);
  const [isSendingWhatsapp, setIsSendingWhatsapp] = useState(false);
  const [showPreview, setShowPreview] = useState(false);

  // The single receipt currently loaded for Preview/Print — either the bill
  // that was just created, or one pulled back up via "Recent Bills" for a
  // reprint. Only one .print-receipt node is ever in the DOM at a time.
  const [printTarget, setPrintTarget] = useState<BillReceiptProps | null>(null);
  const [recentBills, setRecentBills] = useState<billsApi.Bill[]>([]);
  const [isRecentBillsOpen, setIsRecentBillsOpen] = useState(false);
  const [reprintingId, setReprintingId] = useState<string | null>(null);
  const [pendingPrint, setPendingPrint] = useState(false);

  const [searchQuery, setSearchQuery] = useState("");
  const [isSearchFocused, setIsSearchFocused] = useState(false);
  const [isAllServicesOpen, setIsAllServicesOpen] = useState(false);
  const [allServicesQuery, setAllServicesQuery] = useState("");
  const searchBoxRef = useRef<HTMLDivElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    Promise.all([
      servicesApi.listServices(),
      employeesApi.listEmployees(),
      taxSettingsApi.getTaxSettings(),
    ])
      .then(([servicesRes, employeesRes, taxSettingsRes]) => {
        setServices(servicesRes);
        setEmployees(employeesRes);
        setDefaultTaxBase(taxSettingsRes.tax_base);
        setDefaultTaxComponents(taxSettingsRes.components);
        setTaxComponents(taxSettingsRes.components);
      })
      .finally(() => setIsLoading(false));
  }, []);

  function refreshRecentBills() {
    billsApi.listBills().then((bills) => setRecentBills(bills.slice(0, RECENT_BILLS_LIMIT)));
  }

  useEffect(() => {
    refreshRecentBills();
  }, []);

  // window.print() reads whatever is currently in the DOM, so a reprint
  // triggered from "Recent Bills" has to wait for printTarget's state
  // update to actually render before printing — can't print in the same
  // tick as setPrintTarget.
  useEffect(() => {
    if (pendingPrint && printTarget) {
      window.print();
      setPendingPrint(false);
    }
  }, [pendingPrint, printTarget]);

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (searchBoxRef.current && !searchBoxRef.current.contains(event.target as Node)) {
        setIsSearchFocused(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const searchResults = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    if (!query) return [];
    return services
      .filter(
        (service) =>
          service.name.toLowerCase().includes(query) ||
          service.category.toLowerCase().includes(query),
      )
      .slice(0, SEARCH_RESULTS_LIMIT);
  }, [services, searchQuery]);

  const categories = useMemo(() => {
    const grouped = new Map<string, servicesApi.Service[]>();
    for (const service of services) {
      const list = grouped.get(service.category) ?? [];
      list.push(service);
      grouped.set(service.category, list);
    }
    return Array.from(grouped.entries());
  }, [services]);

  const filteredCategories = useMemo(() => {
    const query = allServicesQuery.trim().toLowerCase();
    if (!query) return categories;
    return categories
      .map(([category, items]): [string, servicesApi.Service[]] => [
        category,
        category.toLowerCase().includes(query)
          ? items
          : items.filter((service) => service.name.toLowerCase().includes(query)),
      ])
      .filter(([, items]) => items.length > 0);
  }, [categories, allServicesQuery]);

  function addToCart(service: servicesApi.Service) {
    setCompletedBill(null);
    setCart((prev) => [
      ...prev,
      {
        key: `${service.id}-${Date.now()}-${Math.random()}`,
        serviceId: service.id,
        serviceName: service.name,
        employeeId: "",
        price: Number(service.price),
        quantity: 1,
      },
    ]);
    setSearchQuery("");
    setIsAllServicesOpen(false);
    setAllServicesQuery("");
    // Keep focus in the search box so the next service can be typed
    // straight away — this page is used to bill several customers back to
    // back, so re-clicking into the field every time would slow that down.
    searchInputRef.current?.focus();
  }

  function handleSearchKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key === "Enter" && searchResults.length > 0) {
      event.preventDefault();
      addToCart(searchResults[0]);
    }
  }

  function updateCartItem(key: string, patch: Partial<CartItem>) {
    setCart((prev) => prev.map((item) => (item.key === key ? { ...item, ...patch } : item)));
  }

  function removeCartItem(key: string) {
    setCart((prev) => prev.filter((item) => item.key !== key));
  }

  const subtotal = cart.reduce((sum, item) => sum + item.price * item.quantity, 0);
  const discountAmount = subtotal * (discountPercent / 100);
  const taxableAmount = defaultTaxBase === "subtotal" ? subtotal : subtotal - discountAmount;
  const taxBreakdown = taxComponents.map((component) => ({
    ...component,
    amount: Math.round(taxableAmount * (component.percent / 100) * 100) / 100,
  }));
  const taxAmount = taxBreakdown.reduce((sum, component) => sum + component.amount, 0);
  const total = Math.max(0, subtotal - discountAmount + taxAmount);

  function addTaxComponent() {
    const name = newTaxName.trim();
    const percent = Number(newTaxPercent);
    if (!name || !Number.isFinite(percent) || percent < 0 || percent > 100) return;
    if (taxComponents.some((c) => c.name.toLowerCase() === name.toLowerCase())) return;
    setTaxComponents((prev) => [...prev, { name, percent }]);
    setNewTaxName("");
    setNewTaxPercent("");
  }

  function removeTaxComponent(name: string) {
    setTaxComponents((prev) => prev.filter((c) => c.name !== name));
  }

  // Look the number up once it's a valid mobile; fill in the saved name and
  // email where staff haven't typed anything yet.
  useEffect(() => {
    if (!isValidPhone(customerPhone)) return;
    let cancelled = false;
    const timer = window.setTimeout(() => {
      customersApi
        .lookupCustomerByPhone(customerPhone)
        .then((match) => {
          if (cancelled) return;
          setMatchedCustomer(match);
          if (match) {
            setCustomerName((current) => (current.trim() ? current : (match.name ?? "")));
            // The saved email isn't shown (only masked) - leaving the field
            // empty keeps it as it is.
          }
        })
        .catch(() => {});
    }, 300);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [customerPhone]);

  function changeCustomerPhone(value: string) {
    setCustomerPhone(value);
    setMatchedCustomer(null);
    setUpdateSavedDetails(false);
  }

  function startNewBill() {
    setCart([]);
    setCustomerName("");
    setCustomerPhone("");
    setCustomerEmail("");
    setMatchedCustomer(null);
    setUpdateSavedDetails(false);
    setDiscountPercent(0);
    setTaxComponents(defaultTaxComponents);
    setPaymentMethod("cash");
    setCompletedBill(null);
    setCompletedBillId(null);
    setPrintTarget(null);
    setError(null);
    setSearchQuery("");
    searchInputRef.current?.focus();
  }

  function employeeName(employeeId: string): string {
    return employees.find((employee) => employee.id === employeeId)?.name ?? "Unknown";
  }

  async function buildReceiptFromBill(bill: billsApi.Bill): Promise<BillReceiptProps> {
    const full = await billsApi.getBill(bill.id);
    const billSubtotal = Number(full.subtotal);
    const billDiscount = Number(full.discount);
    return {
      billNumber: full.bill_number,
      createdAt: full.created_at,
      customerName: full.customer_name,
      customerPhone: full.customer_phone,
      customerEmail: full.customer_email,
      items: full.items.map((item) => ({
        description: item.description,
        employeeName: employeeName(item.employee_id),
        quantity: item.quantity,
        price: Number(item.price),
      })),
      subtotal: billSubtotal,
      discount: billDiscount,
      discountPercent: billSubtotal > 0 ? (billDiscount / billSubtotal) * 100 : 0,
      tax: full.tax,
      total: Number(full.total),
      paymentMethod: full.payment_method,
    };
  }

  async function sendBillWhatsapp(billId: string) {
    setIsSendingWhatsapp(true);
    try {
      const { outcome } = await billsApi.sendBillWhatsapp(billId);
      if (outcome === "sent") {
        toast.success("Bill sent on WhatsApp.");
      } else if (outcome === "consent_requested") {
        toast.success("Consent link sent to the customer. The bill goes out on WhatsApp as soon as they accept.");
      } else {
        toast.success("Already waiting for this customer's consent. The bill goes out once they accept.");
      }
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : "Failed to send bill on WhatsApp.");
    } finally {
      setIsSendingWhatsapp(false);
    }
  }

  async function viewBill(bill: billsApi.Bill) {
    setPrintTarget(await buildReceiptFromBill(bill));
    setShowPreview(true);
  }

  async function reprintBill(bill: billsApi.Bill) {
    setReprintingId(bill.id);
    try {
      setPrintTarget(await buildReceiptFromBill(bill));
      setPendingPrint(true);
    } finally {
      setReprintingId(null);
    }
  }

  async function handleCheckout() {
    setError(null);
    setCompletedBill(null);

    if (cart.length === 0) {
      setError("Add at least one service to the bill.");
      return;
    }
    const missingEmployee = cart.some((item) => !item.employeeId);
    if (missingEmployee) {
      setError("Assign an employee to every line item before checkout.");
      return;
    }
    if (customerPhone.trim() && !isValidPhone(customerPhone)) {
      setError(PHONE_ERROR_MESSAGE);
      return;
    }

    setIsSubmitting(true);
    try {
      const result = await billsApi.createBill({
        customerName: customerName.trim() || null,
        customerPhone: customerPhone.trim() || null,
        customerEmail: customerEmail.trim() || null,
        updateCustomerDetails: Boolean(matchedCustomer) && updateSavedDetails,
        discount: discountAmount,
        taxComponents,
        paymentMethod,
        items: cart.map((item) => ({
          serviceId: item.serviceId,
          employeeId: item.employeeId,
          description: item.serviceName,
          price: item.price,
          quantity: item.quantity,
        })),
      });
      const receipt: BillReceiptProps = {
        billNumber: result.bill.bill_number,
        createdAt: result.bill.created_at,
        customerName: result.bill.customer_name,
        customerPhone: result.bill.customer_phone,
        customerEmail: result.bill.customer_email,
        items: cart.map((item) => ({
          description: item.serviceName,
          employeeName: employeeName(item.employeeId),
          quantity: item.quantity,
          price: item.price,
        })),
        subtotal,
        discount: discountAmount,
        discountPercent,
        tax: result.bill.tax,
        total: Number(result.bill.total),
        paymentMethod,
      };
      setCompletedBill(receipt);
      setCompletedBillId(result.bill.id);
      setPrintTarget(receipt);
      refreshRecentBills();
      toast.success(`Bill ${receipt.billNumber} completed successfully.`);
      setCart([]);
      setCustomerName("");
      setCustomerPhone("");
      setCustomerEmail("");
      setDiscountPercent(0);
      setTaxComponents(defaultTaxComponents);
      setPaymentMethod("cash");
    } catch (err) {
      const message = err instanceof ApiError ? err.message : "Failed to create bill. Try again.";
      setError(message);
      toast.error(message);
    } finally {
      setIsSubmitting(false);
    }
  }

  if (isLoading) {
    return <p className="text-muted">Loading…</p>;
  }

  return (
    <>
    <div className="grid gap-6 lg:grid-cols-[1fr_340px]">
      <div className="flex flex-col gap-6">
        <div>
          <h1 className="text-2xl font-semibold text-foreground">New Bill</h1>
          <p className="mt-1 text-sm text-muted">
            Type a service name to add it, then assign who did the work.
          </p>

          <div ref={searchBoxRef} className="relative mt-4 flex gap-2">
            <div className="relative flex-1">
              <input
                ref={searchInputRef}
                type="text"
                value={searchQuery}
                onChange={(event) => setSearchQuery(event.target.value)}
                onFocus={() => setIsSearchFocused(true)}
                onKeyDown={handleSearchKeyDown}
                placeholder="Type a service name… (e.g. Haircut)"
                autoFocus
                className="w-full border border-border bg-surface px-3 py-2.5 text-sm text-foreground outline-none focus:border-primary"
              />

              {isSearchFocused && searchQuery.trim() ? (
                <div className="absolute inset-x-0 top-full z-10 mt-1 max-h-80 overflow-y-auto border border-border bg-surface shadow-md">
                  {searchResults.length === 0 ? (
                    <p className="p-3 text-sm text-muted">No services match "{searchQuery}".</p>
                  ) : (
                    searchResults.map((service) => (
                      <button
                        key={service.id}
                        type="button"
                        onClick={() => addToCart(service)}
                        className="flex w-full items-center gap-3 border-b border-border p-3 text-left last:border-0 hover:bg-background"
                      >
                        {service.image_url ? (
                          <img
                            src={resolveImageUrl(service.image_url) ?? undefined}
                            alt=""
                            className="h-9 w-9 shrink-0 rounded object-cover"
                          />
                        ) : null}
                        <div className="flex-1">
                          <p className="text-sm font-medium text-foreground">{service.name}</p>
                          <p className="text-xs text-muted">{service.category}</p>
                        </div>
                        <span className="text-sm font-medium text-primary-700">
                          ₹{Number(service.price).toFixed(2)}
                        </span>
                      </button>
                    ))
                  )}
                </div>
              ) : null}
            </div>

            <button
              type="button"
              onClick={() => setIsAllServicesOpen(true)}
              className="shrink-0 border border-border bg-surface px-4 py-2.5 text-sm font-medium text-foreground transition hover:bg-background"
            >
              View All Services
            </button>
          </div>
        </div>

        <div className="border border-border bg-surface">
          {cart.length === 0 ? (
            <p className="p-6 text-center text-sm text-muted">
              No items yet - search for a service above to get started.
            </p>
          ) : (
            <div className="flex flex-col divide-y divide-border">
              {cart.map((item) => (
                <div key={item.key} className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center">
                  <div className="flex-1">
                    <p className="text-sm font-medium text-foreground">{item.serviceName}</p>
                    <p className="text-sm text-primary-700">₹{item.price.toFixed(2)} each</p>
                  </div>
                  <select
                    value={item.employeeId}
                    onChange={(event) => updateCartItem(item.key, { employeeId: event.target.value })}
                    className="border border-border bg-surface px-2 py-1.5 text-sm text-foreground outline-none focus:border-primary sm:w-44"
                  >
                    <option value="">Done by…</option>
                    {employees.map((employee) => (
                      <option key={employee.id} value={employee.id}>
                        {employee.name}
                      </option>
                    ))}
                  </select>
                  <input
                    type="number"
                    min={1}
                    value={item.quantity}
                    onChange={(event) =>
                      updateCartItem(item.key, { quantity: Number(event.target.value) || 1 })
                    }
                    className="w-16 border border-border bg-surface px-2 py-1.5 text-sm text-foreground outline-none focus:border-primary"
                  />
                  <span className="w-20 text-right text-sm font-semibold text-foreground">
                    ₹{(item.price * item.quantity).toFixed(2)}
                  </span>
                  <button
                    type="button"
                    onClick={() => removeCartItem(item.key)}
                    className="text-xs text-muted hover:text-red-600"
                  >
                    Remove
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      <div className="h-fit border border-border bg-surface p-5 lg:sticky lg:top-6">
        <div className="flex items-center justify-between">
          <h2 className="font-semibold text-foreground">Order Summary</h2>
          {cart.length > 0 || completedBill ? (
            <button
              type="button"
              onClick={startNewBill}
              className="text-xs font-medium text-muted hover:text-red-600"
            >
              Start New Bill
            </button>
          ) : null}
        </div>

        <div className="mt-4 flex flex-col gap-3">
          <label className="text-sm font-medium text-foreground">
            Customer Name (optional)
            <input
              type="text"
              value={customerName}
              onChange={(event) => setCustomerName(event.target.value)}
              placeholder="Walk-in"
              className={inputClasses}
            />
          </label>
          <label className="text-sm font-medium text-foreground">
            Customer Phone (optional)
            <input
              type="tel"
              value={customerPhone}
              onChange={(event) => changeCustomerPhone(event.target.value)}
              placeholder="Either phone or email works"
              className={inputClasses}
            />
          </label>
          {matchedCustomer ? (
            <ExistingCustomerNotice
              match={matchedCustomer}
              typedName={customerName}
              typedEmail={customerEmail}
              updateSaved={updateSavedDetails}
              onUpdateSavedChange={setUpdateSavedDetails}
              onUseSaved={() => {
                setCustomerName(matchedCustomer.name ?? "");
                setCustomerEmail("");
                setUpdateSavedDetails(false);
              }}
            />
          ) : null}
          <label className="text-sm font-medium text-foreground">
            Customer Email (optional)
            <input
              type="email"
              value={customerEmail}
              onChange={(event) => setCustomerEmail(event.target.value)}
              placeholder="Either phone or email works"
              className={inputClasses}
            />
          </label>

          <label className="text-sm font-medium text-foreground">
            Discount (%)
            <input
              type="number"
              min={0}
              max={100}
              value={discountPercent}
              onChange={(event) =>
                setDiscountPercent(Math.min(100, Math.max(0, Number(event.target.value) || 0)))
              }
              className={inputClasses}
            />
            <p className="mt-1 text-xs text-muted">
              −₹{discountAmount.toFixed(2)} off ₹{subtotal.toFixed(2)}
            </p>
          </label>
          <div className="sm:col-span-2">
            <p className="text-sm font-medium text-foreground">Tax</p>
            <div className="mt-1 flex flex-wrap gap-2">
              {taxComponents.length === 0 ? (
                <p className="text-xs text-muted">No tax applied to this bill.</p>
              ) : (
                taxComponents.map((component) => (
                  <span
                    key={component.name}
                    className="inline-flex items-center gap-1.5 border border-border bg-background px-2 py-1 text-xs font-medium text-foreground"
                  >
                    {component.name} - {component.percent}%
                    <button
                      type="button"
                      onClick={() => removeTaxComponent(component.name)}
                      aria-label={`Remove ${component.name}`}
                      className="text-muted hover:text-red-600"
                    >
                      ×
                    </button>
                  </span>
                ))
              )}
            </div>
            <div className="mt-2 flex flex-wrap items-center gap-2">
              <input
                value={newTaxName}
                onChange={(event) => setNewTaxName(event.target.value)}
                placeholder="Name"
                className="w-28 border border-border bg-surface px-2 py-1.5 text-xs text-foreground outline-none focus:border-primary"
              />
              <input
                type="number"
                min={0}
                max={100}
                step="0.01"
                value={newTaxPercent}
                onChange={(event) => setNewTaxPercent(event.target.value)}
                placeholder="%"
                className="w-16 border border-border bg-surface px-2 py-1.5 text-xs text-foreground outline-none focus:border-primary"
              />
              <button
                type="button"
                onClick={addTaxComponent}
                className="border border-border bg-surface px-2 py-1.5 text-xs font-medium text-foreground transition hover:bg-background"
              >
                Add
              </button>
            </div>
          </div>
          <label className="text-sm font-medium text-foreground">
            Payment Method
            <select
              value={paymentMethod}
              onChange={(event) => setPaymentMethod(event.target.value as billsApi.PaymentMethod)}
              className={inputClasses}
            >
              <option value="cash">Cash</option>
              <option value="card">Card</option>
              <option value="upi">UPI</option>
              <option value="other">Other</option>
            </select>
          </label>
        </div>

        <div className="mt-4 flex flex-col gap-1 border-t border-border pt-4 text-sm">
          <div className="flex justify-between text-muted">
            <span>Subtotal</span>
            <span>₹{subtotal.toFixed(2)}</span>
          </div>
          {discountPercent > 0 ? (
            <div className="flex justify-between text-muted">
              <span>Discount ({discountPercent}%)</span>
              <span>−₹{discountAmount.toFixed(2)}</span>
            </div>
          ) : null}
          {taxBreakdown.map((component) => (
            <div key={component.name} className="flex justify-between text-muted">
              <span>
                {component.name} ({component.percent}%)
              </span>
              <span>₹{component.amount.toFixed(2)}</span>
            </div>
          ))}
          <div className="flex justify-between text-lg font-semibold text-foreground">
            <span>Total</span>
            <span>₹{total.toFixed(2)}</span>
          </div>
        </div>

        {error ? <p className="mt-3 text-sm text-red-600">{error}</p> : null}
        {completedBill ? (
          <div className="mt-3 border border-green-200 bg-green-50 p-3">
            <p className="text-sm font-medium text-green-700">
              Bill {completedBill.billNumber} created successfully.
            </p>
            <div className="mt-2 flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => setShowPreview(true)}
                className="border border-border bg-surface px-3 py-1.5 text-xs font-medium text-foreground transition hover:bg-background"
              >
                Preview Bill
              </button>
              <button
                type="button"
                onClick={() => window.print()}
                className="bg-primary px-3 py-1.5 text-xs font-medium text-surface transition hover:bg-primary-600"
              >
                Print Bill
              </button>
              {completedBillId && completedBill.customerPhone ? (
                <button
                  type="button"
                  onClick={() => sendBillWhatsapp(completedBillId)}
                  disabled={isSendingWhatsapp}
                  className="border border-border bg-surface px-3 py-1.5 text-xs font-medium text-foreground transition hover:bg-background disabled:opacity-60"
                >
                  {isSendingWhatsapp ? "Sending…" : "Send to WhatsApp"}
                </button>
              ) : null}
              <button
                type="button"
                onClick={startNewBill}
                className="btn-premium px-3 py-1.5 text-xs bg-foreground text-surface hover:opacity-90"
              >
                Next Customer
              </button>
            </div>
          </div>
        ) : (
          <button
            type="button"
            onClick={handleCheckout}
            disabled={isSubmitting}
            className="btn-premium mt-4 w-full bg-primary text-surface hover:bg-primary-600 disabled:opacity-60"
          >
            {isSubmitting ? "Processing…" : "Complete Bill"}
          </button>
        )}
      </div>

      <Modal
        isOpen={isAllServicesOpen}
        onClose={() => {
          setIsAllServicesOpen(false);
          setAllServicesQuery("");
        }}
        maxWidthClassName="max-w-2xl"
      >
        <div className="flex max-h-[70vh] w-full flex-col">
          <div className="flex items-center justify-between">
            <h2 className="font-semibold text-foreground">All Services</h2>
            <button
              type="button"
              onClick={() => {
                setIsAllServicesOpen(false);
                setAllServicesQuery("");
              }}
              aria-label="Close"
              className="text-muted hover:text-foreground"
            >
              ✕
            </button>
          </div>

          <input
            type="text"
            value={allServicesQuery}
            onChange={(event) => setAllServicesQuery(event.target.value)}
            placeholder="Search services or categories…"
            autoFocus
            className="mt-3 w-full shrink-0 border border-border bg-surface px-3 py-2 text-sm text-foreground outline-none focus:border-primary"
          />

          <div className="mt-4 flex flex-col gap-6 overflow-y-auto">
            {filteredCategories.map(([category, items]) => (
              <div key={category}>
                <h3 className="text-sm font-semibold text-muted uppercase">{category}</h3>
                <div className="mt-2 grid grid-cols-1 gap-2 sm:grid-cols-2">
                  {items.map((service) => (
                    <button
                      key={service.id}
                      type="button"
                      onClick={() => addToCart(service)}
                      className="flex items-center gap-3 border border-border bg-surface p-3 text-left transition hover:border-primary hover:bg-primary-50"
                    >
                      {service.image_url ? (
                        <img
                          src={resolveImageUrl(service.image_url) ?? undefined}
                          alt=""
                          className="h-10 w-10 shrink-0 rounded object-cover"
                        />
                      ) : null}
                      <div>
                        <p className="text-sm font-medium text-foreground">{service.name}</p>
                        <p className="text-sm text-primary-700">
                          ₹{Number(service.price).toFixed(2)}
                        </p>
                      </div>
                    </button>
                  ))}
                </div>
              </div>
            ))}
            {services.length === 0 ? (
              <p className="text-muted">No services yet - add some on the Services page.</p>
            ) : filteredCategories.length === 0 ? (
              <p className="text-muted">No services match "{allServicesQuery}".</p>
            ) : null}
          </div>
        </div>
      </Modal>

      {printTarget ? (
        <>
          <Modal isOpen={showPreview} onClose={() => setShowPreview(false)}>
            <BillReceipt {...printTarget} />
          </Modal>
          <PrintPortal>
            <div className="print-receipt pointer-events-none absolute top-0 left-[-9999px]">
              <BillReceipt {...printTarget} />
            </div>
          </PrintPortal>
        </>
      ) : null}
    </div>

    {/* Deliberately separated from the active billing area above (its own
        heading, divider, and toggle) so it reads as bill history to check
        back on, not something mixed into the transaction in progress. */}
    <div className="mt-10 border-t border-border pt-6">
      <button
        type="button"
        onClick={() => setIsRecentBillsOpen((open) => !open)}
        className="flex items-center gap-2 text-sm font-medium text-muted hover:text-foreground"
      >
        <span className={`transition-transform ${isRecentBillsOpen ? "rotate-90" : ""}`}>›</span>
        Recent Bills - reprint a past bill
      </button>

      {isRecentBillsOpen ? (
        <div className="mt-3 max-w-2xl border border-border bg-surface">
          {recentBills.length === 0 ? (
            <p className="p-4 text-sm text-muted">No bills yet.</p>
          ) : (
            <div className="flex flex-col divide-y divide-border">
              {recentBills.map((bill) => (
                <div key={bill.id} className="flex items-center justify-between gap-3 p-3">
                  <button
                    type="button"
                    onClick={() => viewBill(bill)}
                    className="min-w-0 flex-1 text-left"
                  >
                    <p className="truncate text-sm font-medium text-primary-700 hover:underline">
                      {bill.bill_number}
                    </p>
                    <p className="text-xs text-muted">
                      {bill.customer_name ?? "Walk-in"} · {formatDateTime(bill.created_at)}
                    </p>
                  </button>
                  <span className="shrink-0 text-sm font-medium text-foreground">
                    ₹{Number(bill.total).toFixed(2)}
                  </span>
                  {bill.customer_phone ? (
                    <button
                      type="button"
                      onClick={() => sendBillWhatsapp(bill.id)}
                      disabled={isSendingWhatsapp}
                      className="shrink-0 border border-border bg-surface px-2.5 py-1.5 text-xs font-medium text-foreground transition hover:bg-background disabled:opacity-60"
                    >
                      WhatsApp
                    </button>
                  ) : null}
                  <button
                    type="button"
                    onClick={() => reprintBill(bill)}
                    disabled={reprintingId === bill.id}
                    className="shrink-0 border border-border bg-surface px-2.5 py-1.5 text-xs font-medium text-foreground transition hover:bg-background disabled:opacity-60"
                  >
                    {reprintingId === bill.id ? "Printing…" : "Reprint"}
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      ) : null}
    </div>
    </>
  );
}
