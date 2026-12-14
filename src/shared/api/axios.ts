import axios from "axios";
import { clearSession, token } from "./session";
export const api = axios.create({
  baseURL: "/",
  timeout: 15000,
  headers: { Accept: "application/json" },
});
api.interceptors.request.use((config) => {
  const path = config.url ?? "";
  if (!/^\/(login|api\/v1\/billing\/(quote|complete\/[\da-f-]+))$/i.test(path))
    throw new Error("Unsupported API path");
  if (config.baseURL !== "/") throw new Error("Unsupported API origin");
  if (path !== "/login") {
    const value = token();
    if (!value) throw new Error("Session expired");
    config.headers.set("Authorization", `Bearer ${value}`);
  }
  return config;
});
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (
      axios.isAxiosError(error) &&
      error.response?.status === 401 &&
      error.config?.url !== "/login" &&
      error.config?.headers.get("Authorization") === `Bearer ${token()}`
    )
      clearSession();
    return Promise.reject(error);
  },
);
export function safeError(error: unknown) {
  if (axios.isAxiosError(error)) {
    switch (error.response?.status) {
      case 401:
        return "Sign in again.";
      case 403:
        return "You do not have permission for this operation.";
      case 409:
        return "Request conflicts with an existing consultation.";
      case 400:
      case 422:
        return "Check the consultation details.";
      case 429:
        return "Too many requests. Try again later.";
    }
  }
  return "Unable to process the request. Try again.";
}
