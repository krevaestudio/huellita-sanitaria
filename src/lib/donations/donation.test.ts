import { describe, expect, it } from "vitest";
import { formatDonationAmount, formatDonationDate, parseDonation, toDonationRow } from "./donation";

function form(values: Record<string, string>): FormData {
  const data = new FormData();
  for (const [key, value] of Object.entries(values)) data.set(key, value);
  return data;
}

const valid = { donor_name: "Ana", amount: "5000", currency: "ARS", donated_on: "2026-12-01" };

describe("parseDonation", () => {
  it("accepts a named donation", () => {
    expect(parseDonation(form(valid))).toEqual({
      ok: true,
      value: { donorName: "Ana", amount: 5000, currency: "ARS", donatedOn: "2026-12-01" },
    });
  });

  it("stores a blank name as anonymous (null) and trims names", () => {
    expect(parseDonation(form({ ...valid, donor_name: "   " }))).toMatchObject({ ok: true, value: { donorName: null } });
    expect(parseDonation(form({ ...valid, donor_name: "  Ana  " }))).toMatchObject({ ok: true, value: { donorName: "Ana" } });
  });

  it("accepts a decimal comma or dot, up to two decimals", () => {
    expect(parseDonation(form({ ...valid, amount: "1500,50" }))).toMatchObject({ ok: true, value: { amount: 1500.5 } });
    expect(parseDonation(form({ ...valid, amount: "10.25" }))).toMatchObject({ ok: true, value: { amount: 10.25 } });
  });

  it("rejects a missing, zero, negative or malformed amount", () => {
    for (const amount of ["", "0", "-5", "5.000,00", "1,234", "abc"]) {
      expect(parseDonation(form({ ...valid, amount }))).toEqual({ ok: false, error: "invalidAmount" });
    }
  });

  it("uppercases the currency and rejects anything but a three-letter code", () => {
    expect(parseDonation(form({ ...valid, currency: "usd" }))).toMatchObject({ ok: true, value: { currency: "USD" } });
    expect(parseDonation(form({ ...valid, currency: "pesos" }))).toEqual({ ok: false, error: "invalidCurrency" });
  });

  it("requires a real date", () => {
    expect(parseDonation(form({ ...valid, donated_on: "" }))).toEqual({ ok: false, error: "invalidDate" });
    expect(parseDonation(form({ ...valid, donated_on: "2026-02-30" }))).toEqual({ ok: false, error: "invalidDate" });
  });

  it("rejects a name longer than 80 characters", () => {
    expect(parseDonation(form({ ...valid, donor_name: "a".repeat(81) }))).toEqual({ ok: false, error: "nameTooLong" });
  });
});

describe("formatDonationAmount", () => {
  it("formats with the currency code", () => {
    expect(formatDonationAmount(5000, "ARS", "es")).toMatch(/5\.000/);
    expect(formatDonationAmount(10.5, "USD", "en")).toMatch(/10\.50/);
  });
});

describe("formatDonationDate", () => {
  it("shows the calendar date as entered, whatever the server time zone", () => {
    expect(formatDonationDate("2026-12-01", "es")).toBe("1/12/2026");
    expect(formatDonationDate("2026-12-01", "en")).toBe("12/1/2026");
  });
});

describe("toDonationRow", () => {
  it("maps the parsed form to the table columns the admin may write", () => {
    expect(toDonationRow({ donorName: null, amount: 10.5, currency: "USD", donatedOn: "2026-12-02" })).toEqual({
      donor_name: null,
      amount: 10.5,
      currency: "USD",
      donated_on: "2026-12-02",
    });
  });
});
