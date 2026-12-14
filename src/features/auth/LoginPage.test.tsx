import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { it, expect, vi } from "vitest";
import axe from "axe-core";
import LoginPage from "./LoginPage";
import { api } from "../../shared/api/axios";
import { clearSession, getSession } from "../../shared/api/session";
it("provides accessible sign-in and stores session in memory", async () => {
  clearSession();
  const spy = vi.spyOn(api, "post").mockResolvedValueOnce({
    data: { access_token: "demo", expires_in: 600, roles: ["billing_staff"] },
  });
  try {
    const { container } = render(
      <MemoryRouter initialEntries={["/login"]}>
        <Routes>
          <Route path="/login" element={<LoginPage />} />
          <Route path="/billing" element={<h1>Billing page</h1>} />
        </Routes>
      </MemoryRouter>,
    );
    expect(
      (
        await axe.run(container, {
          rules: {
            "color-contrast": { enabled: false },
            region: { enabled: false },
          },
        })
      ).violations,
    ).toEqual([]);
    await userEvent.type(screen.getByLabelText(/username/i), "billinguser");
    await userEvent.type(screen.getByLabelText(/password/i), "demo");
    await userEvent.click(screen.getByRole("button", { name: "Sign in" }));
    expect(getSession()?.role).toBe("billing_staff");
    expect(localStorage.getItem("token")).toBeNull();
    expect(
      await screen.findByRole("heading", { name: "Billing page" }),
    ).toBeVisible();
  } finally {
    spy.mockRestore();
    clearSession();
  }
});
