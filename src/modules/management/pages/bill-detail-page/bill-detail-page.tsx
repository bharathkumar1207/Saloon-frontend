import { RevealableContact } from "../../../../shared/components/revealable-contact/revealable-contact";
import { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import * as billsApi from "../../../../apis/bills-api";
import * as employeesApi from "../../../../apis/employees-api";
import { Modal } from "../../../../shared/components/modal/modal";
import { PrintPortal } from "../../../../shared/components/print-portal/print-portal";
import { BillReceipt } from "../../components/bill-receipt/bill-receipt";
import { formatDateTime } from "../../../../shared/lib/format-date";

export function BillDetailPage() {
  const { id } = useParams<{ id: string }>();
  const [bill, setBill] = useState<(billsApi.Bill & { items: billsApi.BillItem[] }) | null>(null);
  const [employees, setEmployees] = useState<employeesApi.Employee[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [showPreview, setShowPreview] = useState(false);

  useEffect(() => {
    if (!id) return;
    Promise.all([billsApi.getBill(id), employeesApi.listEmployees(true)])
      .then(([billRes, employeesRes]) => {
        setBill(billRes);
        setEmployees(employeesRes);
      })
      .finally(() => setIsLoading(false));
  }, [id]);

  if (isLoading) return <p className="text-muted">Loading…</p>;
  if (!bill) return <p className="text-muted">Bill not found.</p>;

  function employeeName(employeeId: string): string {
    return employees.find((employee) => employee.id === employeeId)?.name ?? "Unknown";
  }

  const receiptItems = bill.items.map((item) => ({
    description: item.description,
    employeeName: employeeName(item.employee_id),
    quantity: item.quantity,
    price: Number(item.price),
  }));

  const subtotal = Number(bill.subtotal);
  const discount = Number(bill.discount);
  const discountPercent = subtotal > 0 ? (discount / subtotal) * 100 : 0;

  return (
    <div className="max-w-2xl">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold text-foreground">{bill.bill_number}</h1>
          <p className="mt-1 text-sm text-muted">{formatDateTime(bill.created_at)}</p>
          {bill.customer_name || bill.customer_phone || bill.customer_email ? (
            <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-muted">
              <span>{bill.customer_name ?? "Walk-in"}</span>
              <RevealableContact
                phone={bill.customer_phone}
                email={bill.customer_email}
                onReveal={() => billsApi.revealBillContact(bill.id)}
              />
            </div>
          ) : null}
          {bill.created_by_name ? (
            <p className="mt-1 text-sm text-muted">Billed by {bill.created_by_name}</p>
          ) : null}
        </div>
        <div className="flex shrink-0 flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setShowPreview(true)}
            className="border border-border bg-surface px-4 py-2 text-sm font-medium text-foreground transition hover:bg-background"
          >
            Preview Bill
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="btn-premium bg-primary text-surface hover:bg-primary-600"
          >
            Print Bill
          </button>
        </div>
      </div>

      <div className="mt-6 border border-border bg-surface">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-border text-left text-muted">
              <th className="px-4 py-3 font-medium">Service</th>
              <th className="px-4 py-3 font-medium">Employee</th>
              <th className="px-4 py-3 text-right font-medium">Qty</th>
              <th className="px-4 py-3 text-right font-medium">Price</th>
            </tr>
          </thead>
          <tbody>
            {bill.items.map((item) => (
              <tr key={item.id} className="border-b border-border last:border-0">
                <td className="px-4 py-3 text-foreground">{item.description}</td>
                <td className="px-4 py-3 text-muted">{employeeName(item.employee_id)}</td>
                <td className="px-4 py-3 text-right text-muted">{item.quantity}</td>
                <td className="px-4 py-3 text-right font-medium text-foreground">
                  ₹{Number(item.price).toFixed(2)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>

        <div className="flex flex-col gap-1 border-t border-border p-4 text-sm">
          <div className="flex justify-between text-muted">
            <span>Subtotal</span>
            <span>₹{Number(bill.subtotal).toFixed(2)}</span>
          </div>
          <div className="flex justify-between text-muted">
            <span>Discount{discountPercent > 0 ? ` (${discountPercent.toFixed(2)}%)` : ""}</span>
            <span>-₹{discount.toFixed(2)}</span>
          </div>
          {bill.tax.map((component) => (
            <div key={component.name} className="flex justify-between text-muted">
              <span>
                {component.name} ({component.percent}%)
              </span>
              <span>₹{component.amount.toFixed(2)}</span>
            </div>
          ))}
          <div className="flex justify-between text-lg font-semibold text-foreground">
            <span>Total</span>
            <span>₹{Number(bill.total).toFixed(2)}</span>
          </div>
          <div className="mt-2 flex justify-between text-muted capitalize">
            <span>Payment</span>
            <span>
              {bill.payment_method} · {bill.payment_status}
            </span>
          </div>
        </div>
      </div>

      <Modal isOpen={showPreview} onClose={() => setShowPreview(false)}>
        <BillReceipt
          billNumber={bill.bill_number}
          createdAt={bill.created_at}
          customerName={bill.customer_name}
          customerPhone={bill.customer_phone}
          customerEmail={bill.customer_email}
          items={receiptItems}
          subtotal={subtotal}
          discount={discount}
          discountPercent={discountPercent}
          tax={bill.tax}
          total={Number(bill.total)}
          paymentMethod={bill.payment_method}
        />
      </Modal>

      {/* Always-mounted, off-screen copy that only becomes visible for the
          print job itself (see .print-receipt rules in index.css), so
          "Print Bill" works without needing the preview modal open. */}
      <PrintPortal>
        <div className="print-receipt pointer-events-none absolute top-0 left-[-9999px]">
          <BillReceipt
            billNumber={bill.bill_number}
            createdAt={bill.created_at}
            customerName={bill.customer_name}
            customerPhone={bill.customer_phone}
            customerEmail={bill.customer_email}
            items={receiptItems}
            subtotal={subtotal}
            discount={discount}
            discountPercent={discountPercent}
            tax={bill.tax}
            total={Number(bill.total)}
            paymentMethod={bill.payment_method}
          />
        </div>
      </PrintPortal>
    </div>
  );
}
