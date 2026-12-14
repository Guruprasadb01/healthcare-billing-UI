import { describe, it, expect } from "vitest";
import { schema, validDate, years, emptyRequest } from "./schema";
describe("billing validation", () => {
  it("rejects impossible and future dates", () => {
    expect(validDate("2024-02-30")).toBe(false);
    expect(validDate("2999-01-01")).toBe(false);
    expect(validDate("2024-02-29")).toBe(true);
    expect(validDate("bad")).toBe(false);
  });
  it("calculates completed years", () => {
    expect(years("2000-12-20", new Date(2026, 11, 13))).toBe(25);
    expect(years("2000-12-20", new Date(2026, 11, 20))).toBe(26);
  });
  it("rejects empty and accepts valid requests", () => {
    expect(schema.safeParse(emptyRequest()).success).toBe(false);
    expect(
      schema.safeParse({
        patient: {
          firstName: "Demo",
          lastName: "Patient",
          dob: "1990-01-01",
          bin: "123456",
          pcn: "TEST",
          memberId: "DEMO-003",
        },
        doctor: {
          firstName: "Demo",
          lastName: "Doctor",
          npi: "1234567890",
          specialty: "ORTHO",
          practiceStartDate: "2000-01-01",
        },
      }).success,
    ).toBe(true);
  });
});
