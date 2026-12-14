import { it, expect } from "vitest";
import { AxiosError, type AxiosAdapter } from "axios";
import { api, safeError } from "./axios";
import { setSession, token } from "./session";
const adapter: AxiosAdapter = async (config) => ({
  data: config.headers.get("Authorization"),
  status: 200,
  statusText: "OK",
  headers: {},
  config,
});
it("attaches token only to allowed protected paths", async () => {
  setSession({ token: "demo", role: "patient", expiresAt: Date.now() + 10000 });
  expect((await api.post("/api/v1/billing/quote", {}, { adapter })).data).toBe(
    "Bearer demo",
  );
  expect((await api.post("/login", {}, { adapter })).data).toBeUndefined();
  await expect(api.get("https://other.test", { adapter })).rejects.toThrow(
    "Unsupported",
  );
  await expect(
    api.get("/api/v1/billing/quote", {
      adapter,
      baseURL: "https://other.test",
    }),
  ).rejects.toThrow("Unsupported");
});

it("rejects missing sessions and sanitizes errors", async () => {
  await expect(
    api.post("/api/v1/billing/quote", {}, { adapter }),
  ).rejects.toThrow("Session expired");
  expect(safeError(new Error("private"))).not.toContain("private");
});

it("clears current session on 401", async () => {
  setSession({ token: "demo", role: "patient", expiresAt: Date.now() + 10000 });
  await expect(
    api.post(
      "/api/v1/billing/quote",
      {},
      {
        adapter: async (config) => {
          throw new AxiosError(
            "private",
            "ERR_BAD_REQUEST",
            config,
            undefined,
            {
              status: 401,
              statusText: "Unauthorized",
              data: {},
              headers: {},
              config,
            },
          );
        },
      },
    ),
  ).rejects.toThrow();
  expect(token()).toBeNull();
});
