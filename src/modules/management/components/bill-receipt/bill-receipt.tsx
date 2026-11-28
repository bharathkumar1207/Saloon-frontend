import { maskEmail, maskPhone } from "../../../../shared/lib/mask";
import { BRAND_NAME, COMPANY_LINE } from "../../../../setup/site-config";
import { CONTACT_ADDRESS, CONTACT_PHONE_DISPLAY } from "../../../../setup/site-config";
import { QrCode } from "../../../../shared/components/qr-code/qr-code";
import { APP_TIME_ZONE } from "../../../../shared/lib/time-zone";
import { getReviewUrl } from "../../../../shared/lib/review-url";
import type { TaxComponent } from "../../../../apis/bills-api";

export type BillReceiptItem = {
  description: string;
  employeeName: string;
  quantity: number;
  price: number;
};

export type BillReceiptProps = {
  billNumber: string;
  createdAt: string;
  customerName?: string | null;
  customerPhone?: string | null;
  customerEmail?: string | null;
  items: BillReceiptItem[];
  subtotal: number;
  discount: number;
  discountPercent: number;
  tax: TaxComponent[];
  total: number;
  paymentMethod: string;
};

// The printed/customer-facing receipt never shows who did the work — only
// what was done. Two "Haircut" lines done by different employees (e.g. two
// friends getting the same service) collapse into one "Haircut x2" line
// here; the employee breakdown stays internal (bill detail page table).
function mergeByDescription(items: BillReceiptItem[]): Omit<BillReceiptItem, "employeeName">[] {
  const merged: Omit<BillReceiptItem, "employeeName">[] = [];
  for (const item of items) {
    const existing = merged.find((candidate) => candidate.description === item.description);
    if (existing) {
      existing.quantity += item.quantity;
    } else {
      merged.push({ description: item.description, quantity: item.quantity, price: item.price });
    }
  }
  return merged;
}

export function BillReceipt({
  billNumber,
  createdAt,
  customerName,
  customerPhone,
  customerEmail,
  items,
  subtotal,
  discount,
  discountPercent,
  tax,
  total,
  paymentMethod,
}: BillReceiptProps) {
  const mergedItems = mergeByDescription(items);

  return (
    <div className="bill-receipt w-80 bg-white p-4 font-mono text-xs text-black">
      <div className="text-center">
        <p className="text-sm font-bold">{BRAND_NAME}</p>
        <p className="text-[10px]">({COMPANY_LINE})</p>
        <p>{CONTACT_ADDRESS}</p>
        <p>{CONTACT_PHONE_DISPLAY}</p>
      </div>

      <div className="mt-3 border-t border-dashed border-black pt-2">
        <p>Bill #: {billNumber}</p>
        <p>Date: {new Date(createdAt).toLocaleString(undefined, { timeZone: APP_TIME_ZONE })}</p>
        {customerName ? <p>Customer: {customerName}</p> : null}
        {/* Masked on paper too, like card numbers on receipts. */}
        {customerPhone ? <p>Phone: {maskPhone(customerPhone)}</p> : null}
        {customerEmail ? <p>Email: {maskEmail(customerEmail)}</p> : null}
      </div>

      <table className="mt-3 w-full border-t border-dashed border-black pt-2">
        <thead>
          <tr className="border-b border-dashed border-black text-left">
            <th className="py-1 font-normal">Item</th>
            <th className="py-1 text-right font-normal">Qty</th>
            <th className="py-1 text-right font-normal">Amt</th>
          </tr>
        </thead>
        <tbody>
          {mergedItems.map((item, index) => (
            <tr key={index}>
              <td className="py-1">{item.description}</td>
              <td className="py-1 text-right align-top">{item.quantity}</td>
              <td className="py-1 text-right align-top">
                {(item.price * item.quantity).toFixed(2)}
              </td>
            </tr>
          ))}
        </tbody>
      </table>

      <div className="mt-2 flex flex-col gap-0.5 border-t border-dashed border-black pt-2">
        <div className="flex justify-between">
          <span>Subtotal</span>
          <span>₹{subtotal.toFixed(2)}</span>
        </div>
        <div className="flex justify-between">
          <span>Discount{discountPercent > 0 ? ` (${discountPercent.toFixed(2)}%)` : ""}</span>
          <span>-₹{discount.toFixed(2)}</span>
        </div>
        {tax.map((component) => (
          <div key={component.name} className="flex justify-between">
            <span>
              {component.name} ({component.percent}%)
            </span>
            <span>₹{component.amount.toFixed(2)}</span>
          </div>
        ))}
        <div className="flex justify-between border-t border-dashed border-black pt-1 text-sm font-bold">
          <span>Total</span>
          <span>₹{total.toFixed(2)}</span>
        </div>
        <div className="mt-1 flex justify-between capitalize">
          <span>Payment</span>
          <span>{paymentMethod}</span>
        </div>
      </div>

      <div className="mt-3 flex flex-col items-center gap-1 border-t border-dashed border-black pt-2">
        <QrCode value={getReviewUrl()} size={100} />
        <p className="text-center">Scan to leave a review</p>
      </div>

      <p className="mt-3 border-t border-dashed border-black pt-2 text-center">
        Thank you! Visit again.
      </p>
    </div>
  );
}
