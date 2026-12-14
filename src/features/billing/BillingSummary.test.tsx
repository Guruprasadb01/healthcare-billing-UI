import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { it, expect, vi } from "vitest";
import { BillingSummary } from "./BillingSummary";
const bill = {
  age: 30,
  experience: 20,
  priorVisits: 0,
  fee: 1000,
  discountPercent: 0,
  discount: 0,
  subtotal: 1000,
  gst: 120,
  total: 1120,
  insurance: 1008,
  copay: 112,
};
it("shows quote and restricts patient completion", () => {
  render(
    <BillingSummary
      bill={bill}
      busy={false}
      done={false}
      changed={false}
      staff={false}
      onComplete={vi.fn()}
      onReset={vi.fn()}
    />,
  );
  expect(screen.getByText("$112.00")).toBeVisible();
  expect(screen.queryByRole("button", { name: /confirm/i })).toBeNull();
});
it("requires current quote and supports staff confirmation", async () => {
  const fn = vi.fn();
  const props = {
    bill,
    busy: false,
    done: false,
    staff: true,
    onComplete: fn,
    onReset: vi.fn(),
  };
  const { rerender } = render(<BillingSummary {...props} changed />);
  expect(screen.getByRole("button", { name: /confirm/i })).toBeDisabled();
  rerender(<BillingSummary {...props} changed={false} />);
  await userEvent.click(screen.getByRole("button", { name: /confirm/i }));
  expect(fn).toHaveBeenCalledOnce();
});
