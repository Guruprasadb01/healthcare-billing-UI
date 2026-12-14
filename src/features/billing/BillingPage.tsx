import { useCallback, useEffect, useRef, useState } from "react";
import { Controller, type FieldPath, useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";

import { safeError } from "../../shared/api/axios";
import { getSession } from "../../shared/api/session";
import { Button, Field } from "../../shared/ui/Controls";
import { complete, quote } from "./billingApi";
import {
  emptyRequest,
  schema,
  validDate,
  years,
  type Bill,
  type BillingRequest,
} from "./schema";
import { BillingSummary } from "./BillingSummary";

const groups: {
  title: string;
  fields: {
    name: FieldPath<BillingRequest>;
    label: string;
    type?: string;
    digits?: number;
  }[];
}[] = [
  {
    title: "Patient information",
    fields: [
      { name: "patient.firstName", label: "Patient first name" },
      { name: "patient.lastName", label: "Patient last name" },
      { name: "patient.dob", label: "Date of birth", type: "date" },
    ],
  },
  {
    title: "Insurance information",
    fields: [
      { name: "patient.bin", label: "BIN number", digits: 6 },
      { name: "patient.pcn", label: "PCN number" },
      { name: "patient.memberId", label: "Member ID" },
    ],
  },
  {
    title: "Doctor information",
    fields: [
      { name: "doctor.firstName", label: "Doctor first name" },
      { name: "doctor.lastName", label: "Doctor last name" },
      { name: "doctor.npi", label: "NPI number", digits: 10 },
      {
        name: "doctor.practiceStartDate",
        label: "Practice start date",
        type: "date",
      },
    ],
  },
];

export default function BillingPage() {
  const staff = getSession()?.role === "billing_staff";
  const { control, handleSubmit, reset } = useForm<BillingRequest>({
    resolver: zodResolver(schema),
    defaultValues: emptyRequest(),
  });
  const values = useWatch({ control });
  const [bill, setBill] = useState<Bill>();
  const [snapshot, setSnapshot] = useState<BillingRequest>();
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState("");
  const pending = useRef<AbortController | null>(null);
  const id = useRef("");
  const completionAttempted = useRef(false);
  const parsed = schema.safeParse(values);
  const changed =
    !parsed.success || JSON.stringify(parsed.data) !== JSON.stringify(snapshot);

  useEffect(() => () => pending.current?.abort(), []);

  const run = useCallback(
    async (
      action: (signal: AbortSignal) => Promise<Bill>,
      success: (result: Bill) => void,
    ) => {
      if (pending.current) return;

      const controller = new AbortController();
      pending.current = controller;
      setBusy(true);
      setError("");

      try {
        const result = await action(controller.signal);
        if (!controller.signal.aborted) success(result);
      } catch (e) {
        if (!controller.signal.aborted) setError(safeError(e));
      } finally {
        pending.current = null;
        if (!controller.signal.aborted) setBusy(false);
      }
    },
    [],
  );

  const calculate = handleSubmit((data) => {
    if (completionAttempted.current || pending.current) return;

    setBill(undefined);
    setSnapshot(undefined);
    void run(
      (signal) => quote(data, signal),
      (result) => {
        setBill(result);
        setSnapshot(data);
        id.current = crypto.randomUUID();
      },
    );
  });

  const finish = useCallback(() => {
    if (!staff || !snapshot || changed || done || pending.current) return;

    completionAttempted.current = true;
    void run(
      (signal) => complete(snapshot, id.current, signal),
      (result) => {
        setBill(result);
        setDone(true);
      },
    );
  }, [staff, snapshot, changed, done, run]);

  const newVisit = useCallback(() => {
    if (pending.current || (completionAttempted.current && !done)) return;

    completionAttempted.current = false;
    reset(emptyRequest());
    setBill(undefined);
    setSnapshot(undefined);
    setDone(false);
    setError("");
    id.current = "";
  }, [reset, done]);

  return (
    <>
      <h1 className="text-3xl font-bold">Consultation billing</h1>
      <p className="my-3 text-slate-700">
        {staff
          ? "Calculate and complete a consultation."
          : "Calculate a quote for your own member ID."}
      </p>

      <div className="grid items-start gap-6 lg:grid-cols-[2fr_1fr]">
        <form noValidate onSubmit={calculate} className="space-y-4">
          <fieldset
            disabled={busy || done || completionAttempted.current}
            className="space-y-4"
          >
            <legend className="sr-only">Consultation details</legend>

            {groups.map((group) => (
              <fieldset
                key={group.title}
                className="rounded-xl border border-slate-300 bg-white p-5"
              >
                <legend className="px-2 text-lg font-bold">
                  {group.title}
                </legend>

                <div className="grid gap-4 sm:grid-cols-2">
                  {group.fields.map((item) => (
                    <Controller
                      key={item.name}
                      control={control}
                      name={item.name}
                      render={({ field, fieldState }) => (
                        <Field
                          id={item.name}
                          label={item.label}
                          required
                          type={item.type ?? "text"}
                          inputMode={item.digits ? "numeric" : undefined}
                          maxLength={item.digits ?? 100}
                          error={fieldState.error?.message}
                          name={field.name}
                          value={
                            typeof field.value === "string" ? field.value : ""
                          }
                          onChange={field.onChange}
                          onBlur={field.onBlur}
                          ref={field.ref}
                          hint={
                            item.type === "date"
                              ? "Use your browser date format (MM/DD/YYYY in US locale)."
                              : undefined
                          }
                        />
                      )}
                    />
                  ))}

                  {group.title === "Patient information" && (
                    <p>
                      Age:{" "}
                      {validDate(values.patient?.dob ?? "")
                        ? years(values.patient!.dob!)
                        : "—"}
                    </p>
                  )}

                  {group.title === "Doctor information" && (
                    <>
                      <Controller
                        control={control}
                        name="doctor.specialty"
                        render={({ field }) => (
                          <div>
                            <label
                              htmlFor="specialty"
                              className="block font-medium"
                            >
                              Specialty
                            </label>
                            <select
                              {...field}
                              id="specialty"
                              className="w-full rounded-lg border border-slate-500 p-2"
                            >
                              <option value="ORTHO">Orthopedic</option>
                              <option value="CARDIO">Cardiology</option>
                            </select>
                          </div>
                        )}
                      />
                      <p>
                        Experience:{" "}
                        {validDate(values.doctor?.practiceStartDate ?? "")
                          ? years(values.doctor!.practiceStartDate!)
                          : "—"}{" "}
                        years
                      </p>
                    </>
                  )}
                </div>
              </fieldset>
            ))}

            <Button type="submit">Calculate bill</Button>
          </fieldset>

          {error && (
            <p role="alert" className="text-red-800">
              {error}
              {completionAttempted.current && !done
                ? " Retry completion with the same consultation."
                : ""}
            </p>
          )}
        </form>

        <BillingSummary
          bill={bill}
          busy={busy}
          done={done}
          changed={changed}
          staff={staff}
          onComplete={finish}
          onReset={newVisit}
          resetBlocked={completionAttempted.current && !done}
        />
      </div>
    </>
  );
}
