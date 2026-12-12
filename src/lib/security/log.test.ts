import { describe, expect, it } from "vitest";
import { errorSummary } from "./log";

describe("errorSummary", () => {
  it("keeps only the code of a database error, never its message or details", () => {
    const pg = {
      code: "23514",
      message: 'new row for relation "pets" violates check constraint',
      details: "Failing row contains (Duque, private notes)",
      hint: null,
    };
    const summary = errorSummary(pg);
    expect(summary).toBe("code=23514");
    expect(summary).not.toContain("Duque");
  });

  it("keeps name and status of a storage or auth error, dropping paths in the message", () => {
    const storage = Object.assign(new Error("Object not found: user-1/pet-2/report.pdf"), {
      name: "StorageApiError",
      status: 404,
      statusCode: "404",
    });
    const summary = errorSummary(storage);
    expect(summary).toBe("name=StorageApiError status=404");
    expect(summary).not.toContain("report.pdf");
    expect(errorSummary({ name: "AuthApiError", code: "over_request_rate_limit", status: 429 })).toBe(
      "code=over_request_rate_limit name=AuthApiError status=429",
    );
  });

  it("keeps the digest Next.js attaches to server errors", () => {
    const err = Object.assign(new Error("secret"), { digest: "2817364921" });
    expect(errorSummary(err)).toBe("name=Error digest=2817364921");
  });

  it("does not echo arbitrary strings or unsafe code values", () => {
    expect(errorSummary(new Error("ana@example.com"))).toBe("name=Error");
    expect(errorSummary("leaked path a/b.pdf")).toBe("unknown error");
    expect(errorSummary(null)).toBe("unknown error");
    expect(errorSummary({ code: "a/b c.pdf" })).toBe("unknown error");
  });
});
