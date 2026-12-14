import { api } from "../../shared/api/axios";
import type { Bill, BillingRequest } from "./schema";
export const quote = async (data: BillingRequest, signal: AbortSignal) =>
  (await api.post<Bill>("/api/v1/billing/quote", data, { signal })).data;
export const complete = async (
  data: BillingRequest,
  id: string,
  signal: AbortSignal,
) =>
  (await api.post<Bill>(`/api/v1/billing/complete/${id}`, data, { signal }))
    .data;
