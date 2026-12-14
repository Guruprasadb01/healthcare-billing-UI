import { z } from "zod";
export function years(value: string, now = new Date()) {
  const [y, m, d] = value.split("-").map(Number);
  return (
    now.getFullYear() -
    y -
    Number(
      now.getMonth() + 1 < m || (now.getMonth() + 1 === m && now.getDate() < d),
    )
  );
}
export function validDate(value: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(value + "T00:00:00");
  const [y, m, d] = value.split("-").map(Number);
  return (
    y > 0 &&
    date.getFullYear() === y &&
    date.getMonth() + 1 === m &&
    date.getDate() === d &&
    date <= new Date()
  );
}
const required = z.string().trim().min(1, "Required").max(100);
const date = z
  .string()
  .refine(validDate, "Enter a valid date that is not in the future");
export const schema = z.object({
  patient: z.object({
    firstName: required,
    lastName: required,
    dob: date,
    bin: z.string().regex(/^\d{6}$/, "Enter six digits"),
    pcn: required,
    memberId: required,
  }),
  doctor: z.object({
    firstName: required,
    lastName: required,
    npi: z.string().regex(/^\d{10}$/, "Enter ten digits"),
    specialty: z.enum(["ORTHO", "CARDIO"]),
    practiceStartDate: date,
  }),
});
export type BillingRequest = z.infer<typeof schema>;
export type Bill = {
  age: number;
  experience: number;
  priorVisits: number;
  fee: number;
  discountPercent: number;
  discount: number;
  subtotal: number;
  gst: number;
  total: number;
  insurance: number;
  copay: number;
};
export const emptyRequest = (): BillingRequest => ({
  patient: {
    firstName: "",
    lastName: "",
    dob: "",
    bin: "",
    pcn: "",
    memberId: "",
  },
  doctor: {
    firstName: "",
    lastName: "",
    npi: "",
    specialty: "ORTHO",
    practiceStartDate: "",
  },
});
