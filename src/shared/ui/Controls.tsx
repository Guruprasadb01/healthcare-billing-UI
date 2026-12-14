import {
  forwardRef,
  type InputHTMLAttributes,
  type ButtonHTMLAttributes,
} from "react";
export const Button = ({
  className = "",
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement>) => (
  <button
    className={`rounded-lg bg-blue-800 px-4 py-2 font-semibold text-white hover:bg-blue-900 disabled:opacity-60 ${className}`}
    {...props}
  />
);
export const Field = forwardRef<
  HTMLInputElement,
  InputHTMLAttributes<HTMLInputElement> & {
    label: string;
    error?: string;
    hint?: string;
  }
>(({ label, error, hint, id, ...props }, ref) => (
  <div className="min-w-0">
    <label className="block font-medium" htmlFor={id}>
      {label}
      {props.required ? " (required)" : ""}
    </label>
    <input
      {...props}
      id={id}
      ref={ref}
      aria-invalid={!!error}
      aria-describedby={error || hint ? `${id}-description` : undefined}
      className="mt-1 w-full rounded-lg border border-slate-500 bg-white px-3 py-2"
    />
    {(error || hint) && (
      <p
        id={`${id}-description`}
        className={error ? "text-sm text-red-800" : "text-sm text-slate-700"}
      >
        {error || hint}
      </p>
    )}
  </div>
));
Field.displayName = "Field";
export const Loading = () => (
  <p role="status" className="p-6">
    Loading…
  </p>
);
