import { describe, expect, it } from "vitest";
import { mfaErrorKey, passwordChangeErrorKey, passwordResetErrorKey, resetRequestOutcome } from "./account-errors";

describe("passwordChangeErrorKey", () => {
  it.each([
    ["reauthentication_needed", "needsCode"],
    ["reauth_nonce_missing", "needsCode"],
    ["reauthentication_not_valid", "invalidCode"],
    ["same_password", "samePassword"],
    ["weak_password", "weakPassword"],
    ["insufficient_aal", "needsMfa"],
    ["current_password_invalid", "wrongCurrent"],
    ["current_password_required", "currentRequired"],
    ["over_email_send_rate_limit", "rateLimited"],
    [undefined, "failed"],
    ["something_else", "failed"],
  ])("maps %s to %s", (code, key) => {
    expect(passwordChangeErrorKey(code)).toBe(key);
  });
});

describe("passwordResetErrorKey", () => {
  it.each([
    ["same_password", "samePassword"],
    ["weak_password", "weakPassword"],
    ["insufficient_aal", "needsMfa"],
    ["session_not_found", "linkExpired"],
    [undefined, "failed"],
  ])("maps %s to %s", (code, key) => {
    expect(passwordResetErrorKey(code)).toBe(key);
  });
});

describe("mfaErrorKey", () => {
  it.each([
    ["mfa_verification_failed", "invalidCode"],
    ["mfa_challenge_expired", "codeExpired"],
    ["insufficient_aal", "needsMfa"],
    ["mfa_totp_enroll_not_enabled", "unavailable"],
    ["mfa_totp_verify_not_enabled", "unavailable"],
    [undefined, "failed"],
  ])("maps %s to %s", (code, key) => {
    expect(mfaErrorKey(code)).toBe(key);
  });
});

describe("resetRequestOutcome", () => {
  it("answers like a sent link when the per-email limit hits, so it reveals no account", () => {
    expect(resetRequestOutcome("over_email_send_rate_limit")).toBe("sent");
  });

  it.each([
    ["over_request_rate_limit", "rateLimited"],
    [undefined, "failed"],
  ])("maps %s to %s", (code, outcome) => {
    expect(resetRequestOutcome(code)).toBe(outcome);
  });
});
