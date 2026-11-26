import { describe, expect, it } from "vitest";
import { passwordMeetsRules, passwordStrength, validateEmail } from "@/lib/password-rules";

describe("password rules", () => {
  it("rejects passwords shorter than 10 characters", () => {
    expect(passwordMeetsRules("Ab1!efgh")).toBe(false);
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

import { identifierToAuthEmail, validateIdentifier } from "@/lib/password-rules";
describe("username or email", () => {
  it("accepts a username", () => expect(validateIdentifier("Maya_62")).toBeNull());
  it("rejects a too-short username", () => expect(validateIdentifier("ab")).not.toBeNull());
  it("rejects a malformed email", () => expect(validateIdentifier("maya@x")).not.toBeNull());
  it("maps usernames to the private sign-in address", () => expect(identifierToAuthEmail(" Maya_62 ")).toBe("maya_62@users.cogniscreen.local"));
  it("keeps emails as typed (lowercased)", () => expect(identifierToAuthEmail("Maya@Example.com")).toBe("maya@example.com"));
});
