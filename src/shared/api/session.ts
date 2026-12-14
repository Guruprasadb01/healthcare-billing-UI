export type Role = "billing_staff" | "patient";
export type Session = { token: string; role: Role; expiresAt: number };
let current: Session | null = null;
const listeners = new Set<() => void>();
let timer: ReturnType<typeof setTimeout> | undefined;
export function clearSession() {
  clearTimeout(timer);
  current = null;
  listeners.forEach((fn) => fn());
}
export function setSession(value: Session) {
  clearTimeout(timer);
  current = value;
  timer = setTimeout(clearSession, Math.max(0, value.expiresAt - Date.now()));
  listeners.forEach((fn) => fn());
}
export const getSession = () => current;
export const subscribe = (fn: () => void) => {
  listeners.add(fn);
  return () => {
    listeners.delete(fn);
  };
};
export function token() {
  return current && current.expiresAt > Date.now() ? current.token : null;
}
