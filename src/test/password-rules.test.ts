import { describe, expect, it } from "vitest";
import { passwordMeetsRules, passwordStrength, validateEmail } from "@/lib/password-rules";

describe("password rules", () => {
  it("rejects passwords shorter than 8 characters", () => {
    expect(passwordMeetsRules("Ab1!efg")).toBe(false);
  });
  it("requires upper, lower, number and symbol", () => {
    expect(passwordMeetsRules("abcdefghij1!")).toBe(false);
    expect(passwordMeetsRules("ABCDEFGHIJ1!")).toBe(false);
    expect(passwordMeetsRules("Abcdefghij!!")).toBe(false);
    expect(passwordMeetsRules("Abcdefghij12")).toBe(false);
    expect(passwordMeetsRules("Abcdefghij1!")).toBe(true);
  });
  it("rates a long password meeting every rule as strong", () => {
    expect(passwordStrength("Abcdefghijkl1!").label).toBe("Strong");
    expect(passwordStrength("abc").score).toBeLessThan(2);
  });
});

describe("email validation", () => {
  it("accepts a normal address and rejects malformed ones", () => {
    expect(validateEmail("maya@example.com")).toBeNull();
    expect(validateEmail("maya@example")).not.toBeNull();
    expect(validateEmail("")).not.toBeNull();
  });
});

describe("email-only authentication", () => {
  it("accepts a normal email and rejects malformed addresses", () => {
    expect(validateEmail("Maya@Example.com")).toBeNull();
    expect(validateEmail("maya@x")).not.toBeNull();
  });
});
