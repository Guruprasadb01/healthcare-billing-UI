import { useState, useRef, useSyncExternalStore, type FormEvent } from "react";
import { Navigate } from "react-router-dom";
import { api } from "../../shared/api/axios";
import {
  getSession,
  setSession,
  subscribe,
  type Role,
} from "../../shared/api/session";
import { Button, Field } from "../../shared/ui/Controls";
export default function LoginPage() {
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const lock = useRef(false);
  const session = useSyncExternalStore(subscribe, getSession);
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (lock.current) return;
    lock.current = true;
    setBusy(true);
    setError("");
    const form = e.currentTarget;
    const values = new FormData(form);
    try {
      const { data } = await api.post<{
        access_token: string;
        expires_in: number;
        roles: Role[];
      }>("/login", {
        username: values.get("username"),
        password: values.get("password"),
      });
      const role = data.roles?.includes("billing_staff")
        ? "billing_staff"
        : data.roles?.includes("patient")
          ? "patient"
          : null;
      if (
        !role ||
        !data.access_token ||
        !Number.isFinite(data.expires_in) ||
        data.expires_in <= 0
      )
        throw new Error("Invalid session");
      setSession({
        token: data.access_token,
        role,
        expiresAt: Date.now() + data.expires_in * 1000,
      });
    } catch {
      setError("Sign in failed. Check credentials or try again later.");
    } finally {
      form.reset();
      lock.current = false;
      setBusy(false);
    }
  }
  if (session) return <Navigate to="/billing" replace />;

  return (
    <section className="mx-auto max-w-md rounded-xl border border-slate-300 bg-white p-6">
      <h1 className="text-2xl font-bold">Sign in to Healthcare Billing</h1>
      <form className="mt-6 space-y-4" onSubmit={submit}>
        <Field
          id="username"
          name="username"
          label="Username"
          autoComplete="username"
          required
          maxLength={100}
        />
        <Field
          id="password"
          name="password"
          label="Password"
          type="password"
          autoComplete="current-password"
          required
          maxLength={72}
        />
        {error && (
          <p role="alert" className="text-red-800">
            {error}
          </p>
        )}
        <Button disabled={busy} type="submit">
          {busy ? "Signing in…" : "Sign in"}
        </Button>
      </form>
    </section>
  );
}
