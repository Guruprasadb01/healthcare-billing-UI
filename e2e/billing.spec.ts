import { expect, test, type Page, type Route } from "@playwright/test";

const bill = {
  age: 36,
  experience: 14,
  priorVisits: 2,
  fee: 100,
  discountPercent: 10,
  discount: 10,
  subtotal: 90,
  gst: 10.8,
  total: 100.8,
  insurance: 90.72,
  copay: 10.08,
};

const consultation = {
  "Patient first name": "Alex",
  "Patient last name": "Taylor",
  "Date of birth": "1990-04-15",
  "BIN number": "123456",
  "PCN number": "PCN-123",
  "Member ID": "DEMO-003",
  "Doctor first name": "Jordan",
  "Doctor last name": "Lee",
  "NPI number": "1234567890",
  "Practice start date": "2010-01-01",
};

async function stubLogin(
  page: Page,
  options: {
    status?: number;
    body?: {
      access_token?: string;
      expires_in?: number;
      roles?: string[];
    };
  } = {},
) {
  await page.route("**/login", async (route) => {
    if (route.request().method() !== "POST") {
      await route.continue();
      return;
    }

    await route.fulfill({
      status: options.status ?? 200,
      contentType: "application/json",
      json: options.body ?? {
        access_token: "e2e-token",
        expires_in: 600,
        roles: ["billing_staff"],
      },
    });
  });
}

async function signIn(
  page: Page,
  role: "billing_staff" | "patient" = "billing_staff",
  expiresIn = 600,
) {
  await stubLogin(page, {
    body: {
      access_token: "e2e-token",
      expires_in: expiresIn,
      roles: [role],
    },
  });
  await page.goto("/login");
  await page.getByLabel(/Username/).fill("e2e-user");
  await page.getByLabel(/Password/).fill("synthetic-password");
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page).toHaveURL(/\/billing$/);
  await expect(
    page.getByRole("heading", { name: "Consultation billing" }),
  ).toBeVisible();
}

async function fillConsultation(page: Page) {
  for (const [label, value] of Object.entries(consultation)) {
    await page.getByLabel(new RegExp(label)).fill(value);
  }
}

async function stubQuote(page: Page, response: object = bill) {
  await page.route("**/api/v1/billing/quote", async (route) => {
    expect(route.request().headers().authorization).toBe("Bearer e2e-token");
    await route.fulfill({ status: 200, json: response });
  });
}

test("redirects unauthenticated visits to protected billing", async ({
  page,
}) => {
  await page.goto("/billing");

  await expect(page).toHaveURL(/\/login$/);
  await expect(
    page.getByRole("heading", { name: "Sign in to Healthcare Billing" }),
  ).toBeVisible();
});

test("rejects unsuccessful login without retaining a token", async ({
  page,
}) => {
  await stubLogin(page, {
    status: 401,
    body: { message: "Invalid credentials" },
  });
  await page.goto("/login");
  await page.getByLabel(/Username/).fill("wrong-user");
  await page.getByLabel(/Password/).fill("wrong-password");
  await page.getByRole("button", { name: "Sign in" }).click();

  await expect(page.getByRole("alert")).toHaveText(
    "Sign in failed. Check credentials or try again later.",
  );
  await expect(page).toHaveURL(/\/login$/);
  await expect(page.getByLabel(/Password/)).toHaveValue("");
  expect(await page.evaluate(() => localStorage.getItem("token"))).toBeNull();
});

test("rejects a successful response that does not contain a valid session", async ({
  page,
}) => {
  await stubLogin(page, {
    body: { access_token: "bad-token", expires_in: 600, roles: [] },
  });
  await page.goto("/login");
  await page.getByLabel(/Username/).fill("e2e-user");
  await page.getByLabel(/Password/).fill("synthetic-password");
  await page.getByRole("button", { name: "Sign in" }).click();

  await expect(page.getByRole("alert")).toBeVisible();
  await expect(page).toHaveURL(/\/login$/);
  expect(await page.evaluate(() => localStorage.getItem("token"))).toBeNull();
});

test("rejects a session with a non-positive expiration", async ({ page }) => {
  await stubLogin(page, {
    body: {
      access_token: "bad-token",
      expires_in: 0,
      roles: ["billing_staff"],
    },
  });
  await page.goto("/login");
  await page.getByLabel(/Username/).fill("e2e-user");
  await page.getByLabel(/Password/).fill("synthetic-password");
  await page.getByRole("button", { name: "Sign in" }).click();

  await expect(page.getByRole("alert")).toBeVisible();
  await expect(page).toHaveURL(/\/login$/);
});

test("patient can calculate a quote but cannot complete billing", async ({
  page,
}) => {
  await signIn(page, "patient");
  await expect(
    page.getByText("Calculate a quote for your own member ID."),
  ).toBeVisible();
  await stubQuote(page);
  await fillConsultation(page);
  await page.getByRole("button", { name: "Calculate bill" }).click();

  await expect(page.getByText("Review the calculated amounts.")).toBeVisible();
  await expect(
    page.getByRole("button", { name: "Confirm and complete billing" }),
  ).toHaveCount(0);
  await expect(page.getByText("$100.80")).toBeVisible();
});

test("validates required fields and invalid insurance and provider identifiers", async ({
  page,
}) => {
  await signIn(page);
  await page.getByRole("button", { name: "Calculate bill" }).click();
  await expect(page.getByLabel(/Patient first name/)).toHaveAttribute(
    "aria-invalid",
    "true",
  );
  await expect(page.getByText("Required").first()).toBeVisible();

  await fillConsultation(page);
  await page.getByLabel(/BIN number/).fill("123");
  await page.getByLabel(/NPI number/).fill("123");
  await page.getByLabel(/Date of birth/).fill("2099-01-01");
  await page.getByRole("button", { name: "Calculate bill" }).click();

  await expect(page.getByText("Enter six digits")).toBeVisible();
  await expect(page.getByText("Enter ten digits")).toBeVisible();
  await expect(
    page.getByText("Enter a valid date that is not in the future"),
  ).toBeVisible();
});

test("maps backend billing errors to safe user-facing messages", async ({
  page,
}) => {
  await signIn(page);
  const errors = [
    { status: 400, message: "Check the consultation details." },
    { status: 403, message: "You do not have permission for this operation." },
    {
      status: 409,
      message: "Request conflicts with an existing consultation.",
    },
    { status: 422, message: "Check the consultation details." },
    { status: 429, message: "Too many requests. Try again later." },
    { status: 500, message: "Unable to process the request. Try again." },
  ];
  let responseIndex = 0;
  await page.route("**/api/v1/billing/quote", async (route) => {
    const error = errors[responseIndex];
    responseIndex += 1;
    await route.fulfill({
      status: error.status,
      contentType: "application/json",
      json: { message: "private backend diagnostic" },
    });
  });
  await fillConsultation(page);

  for (const error of errors) {
    await page.getByRole("button", { name: "Calculate bill" }).click();
    await expect(page.getByRole("alert")).toHaveText(error.message);
  }
  await expect(page.getByText("private backend diagnostic")).toHaveCount(0);
});

test("shows backend quote errors without leaking raw response details", async ({
  page,
}) => {
  await signIn(page);
  await page.route("**/api/v1/billing/quote", (route) =>
    route.fulfill({
      status: 422,
      contentType: "application/json",
      json: { message: "private backend diagnostic" },
    }),
  );
  await fillConsultation(page);
  await page.getByRole("button", { name: "Calculate bill" }).click();

  await expect(page.getByRole("alert")).toHaveText(
    "Check the consultation details.",
  );
  await expect(page.getByText("private backend diagnostic")).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Sign out" })).toBeVisible();
});

test("staff recalculates changed details, completes billing, then resets a visit", async ({
  page,
}) => {
  await signIn(page);
  let quoteCount = 0;
  const quotePayloads: unknown[] = [];
  await page.route("**/api/v1/billing/quote", async (route) => {
    expect(route.request().headers().authorization).toBe("Bearer e2e-token");
    quoteCount += 1;
    quotePayloads.push(route.request().postDataJSON());
    await route.fulfill({ status: 200, json: bill });
  });
  await fillConsultation(page);
  await page.getByRole("button", { name: "Calculate bill" }).click();
  await expect(page.getByText("$100.80")).toBeVisible();

  await page.getByLabel(/Patient first name/).fill("Updated");
  await expect(page.getByText("Recalculate after editing.")).toBeVisible();
  await expect(
    page.getByRole("button", { name: "Confirm and complete billing" }),
  ).toBeDisabled();
  await page.getByRole("button", { name: "Calculate bill" }).click();
  await expect(
    page.getByRole("button", { name: "Confirm and complete billing" }),
  ).toBeEnabled();
  expect(quoteCount).toBe(2);
  expect(quotePayloads[1]).toMatchObject({
    patient: { firstName: "Updated" },
  });

  let completionUrl = "";
  await page.route("**/api/v1/billing/complete/**", async (route) => {
    expect(route.request().headers().authorization).toBe("Bearer e2e-token");
    completionUrl = new URL(route.request().url()).pathname;
    await route.fulfill({
      status: 200,
      json: { ...bill, priorVisits: 3 },
    });
  });
  await page
    .getByRole("button", { name: "Confirm and complete billing" })
    .click();
  await expect(page.getByText("Billing completed.")).toBeVisible();
  expect(completionUrl).toMatch(
    /^\/api\/v1\/billing\/complete\/[0-9a-f-]{36}$/i,
  );
  await expect(page.getByText("Prior completed visits: 3")).toBeVisible();

  await page.getByRole("button", { name: "New consultation" }).click();
  await expect(page.getByLabel(/Patient first name/)).toHaveValue("");
  await expect(
    page.getByText("Calculate a bill to see amounts."),
  ).toBeVisible();
});

test("retries uncertain completion with the same consultation ID", async ({
  page,
}) => {
  await signIn(page);
  await stubQuote(page);
  await fillConsultation(page);
  await page.getByRole("button", { name: "Calculate bill" }).click();
  await expect(page.getByText("$100.80")).toBeVisible();

  const completionPaths: string[] = [];
  let attempts = 0;
  await page.route("**/api/v1/billing/complete/**", async (route) => {
    completionPaths.push(new URL(route.request().url()).pathname);
    attempts += 1;
    if (attempts === 1) {
      await route.fulfill({
        status: 503,
        contentType: "application/json",
        json: { message: "temporary backend failure" },
      });
      return;
    }
    await route.fulfill({ status: 200, json: bill });
  });

  await page
    .getByRole("button", { name: "Confirm and complete billing" })
    .click();
  await expect(page.getByRole("alert")).toContainText(
    "Retry completion with the same consultation.",
  );
  await expect(
    page.getByRole("button", { name: "New consultation" }),
  ).toBeDisabled();
  await page
    .getByRole("button", { name: "Confirm and complete billing" })
    .click();

  await expect(page.getByText("Billing completed.")).toBeVisible();
  expect(attempts).toBe(2);
  expect(completionPaths[0]).toBe(completionPaths[1]);
});

test("clears the session and returns to login when the API rejects authorization", async ({
  page,
}) => {
  await signIn(page);
  await page.route("**/api/v1/billing/quote", (route) =>
    route.fulfill({
      status: 401,
      contentType: "application/json",
      json: { message: "unauthorized" },
    }),
  );
  await fillConsultation(page);
  await page.getByRole("button", { name: "Calculate bill" }).click();

  await expect(page).toHaveURL(/\/login$/);
  await expect(
    page.getByRole("heading", { name: "Sign in to Healthcare Billing" }),
  ).toBeVisible();
});

test("logout clears the session and redirects to login", async ({ page }) => {
  await signIn(page);
  await page.getByRole("button", { name: "Sign out" }).click();

  await expect(page).toHaveURL(/\/login$/);
  await expect(
    page.getByRole("heading", { name: "Sign in to Healthcare Billing" }),
  ).toBeVisible();
});

test("expired sessions return to login", async ({ page }) => {
  await signIn(page, "billing_staff", 3);

  await expect(page).toHaveURL(/\/login$/, { timeout: 10_000 });
  await expect(
    page.getByRole("heading", { name: "Sign in to Healthcare Billing" }),
  ).toBeVisible();
});

test("duplicate quote requests are prevented while a quote is pending", async ({
  page,
}) => {
  await signIn(page);
  let quoteCount = 0;
  await page.route("**/api/v1/billing/quote", async (route: Route) => {
    quoteCount += 1;
    await new Promise((resolve) => setTimeout(resolve, 300));
    await route.fulfill({ status: 200, json: bill });
  });
  await fillConsultation(page);
  const calculateButton = page.getByRole("button", { name: "Calculate bill" });
  await calculateButton.click();
  await expect(calculateButton).toBeDisabled();
  await expect(page.getByText("Processing…")).toBeVisible();
  await expect(page.getByText("$100.80")).toBeVisible();

  expect(quoteCount).toBe(1);
});
