import { memo } from "react";
import type { Bill } from "./schema";
import { Button } from "../../shared/ui/Controls";
const currency = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
});
export const BillingSummary = memo(function BillingSummary({
  bill,
  busy,
  done,
  changed,
  staff,
  onComplete,
  onReset,
  resetBlocked = false,
}: {
  bill?: Bill;
  busy: boolean;
  done: boolean;
  changed: boolean;
  staff: boolean;
  onComplete: () => void;
  onReset: () => void;
  resetBlocked?: boolean;
}) {
  return (
    <section
      aria-labelledby="summary"
      className="rounded-xl border border-slate-300 bg-white p-5"
    >
      <h2 id="summary" className="text-xl font-bold">
        Billing summary
      </h2>
      <p role="status" className="my-3">
        {busy
          ? "Processing…"
          : done
            ? "Billing completed."
            : bill
              ? "Review the calculated amounts."
              : "Calculate a bill to see amounts."}
      </p>
      {bill && (
        <>
          <dl className="space-y-2">
            {[
              ["Consultation fee", bill.fee],
              [`Discount (${bill.discountPercent}%)`, -bill.discount],
              ["Subtotal", bill.subtotal],
              ["GST (12%)", bill.gst],
              ["Total", bill.total],
              ["Insurance (90%)", bill.insurance],
              ["Patient co-pay", bill.copay],
            ].map(([label, value]) => (
              <div
                key={label}
                className="flex flex-wrap justify-between gap-2 border-b border-slate-200 py-2"
              >
                <dt>{label}</dt>
                <dd className="font-semibold">
                  {currency.format(Number(value))}
                </dd>
              </div>
            ))}
          </dl>
          <p className="my-3">Prior completed visits: {bill.priorVisits}</p>
          {changed && !done && <p role="status">Recalculate after editing.</p>}
          {staff && !done && (
            <Button disabled={busy || changed} onClick={onComplete}>
              Confirm and complete billing
            </Button>
          )}
          <Button
            className="mt-3 block"
            disabled={busy || resetBlocked}
            onClick={onReset}
          >
            New consultation
          </Button>
        </>
      )}
    </section>
  );
});
