import { it, expect, vi } from "vitest";
import {
  setSession,
  token,
  subscribe,
  clearSession,
  getSession,
} from "./session";
it("notifies and expires in memory", () => {
  vi.useFakeTimers();
  try {
    const listener = vi.fn();
    const unsubscribe = subscribe(listener);
    setSession({
      token: "test",
      role: "patient",
      expiresAt: Date.now() + 1000,
    });
    expect(token()).toBe("test");
    vi.advanceTimersByTime(1000);
    expect(token()).toBeNull();
    expect(getSession()).toBeNull();
    expect(listener).toHaveBeenCalledTimes(2);
    unsubscribe();
    clearSession();
    expect(listener).toHaveBeenCalledTimes(2);
  } finally {
    vi.useRealTimers();
  }
});
