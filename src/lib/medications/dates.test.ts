import { describe, expect, it } from "vitest";
import { addDays, formatDate, isValidIsoDate, todayIn } from "./dates";

describe("todayIn (Buenos Aires, UTC-3)", () => {
  it("is still the previous day shortly after midnight UTC", () => {
    expect(todayIn(new Date("2026-10-16T02:30:00Z"))).toBe("2026-10-15");
  });
  it("rolls over at 03:00 UTC", () => {
    expect(todayIn(new Date("2026-10-16T03:00:00Z"))).toBe("2026-10-16");
  });
});

describe("addDays", () => {
  it("crosses month and year boundaries", () => {
    expect(addDays("2026-03-01", -1)).toBe("2026-02-28");
    expect(addDays("2024-03-01", -1)).toBe("2024-02-29");
    expect(addDays("2026-12-31", 1)).toBe("2027-01-01");
  });
});

describe("isValidIsoDate", () => {
  it("accepts real dates only", () => {
    expect(isValidIsoDate("2026-02-28")).toBe(true);
    expect(isValidIsoDate("2026-02-30")).toBe(false);
    expect(isValidIsoDate("15/10/2026")).toBe(false);
  });
});

describe("formatting", () => {
  it("formats dates without shifting them", () => {
    expect(formatDate("2026-10-05")).toBe("05/10/2026");
  });
});
