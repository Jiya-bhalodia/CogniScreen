export const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export function validateEmail(email: string): string | null {
  const v = email.trim();
  if (!v) return "Enter your email address.";
  if (v.length > 255) return "Email must be under 255 characters.";
  if (!EMAIL_RE.test(v)) return "Enter a valid email address, like name@example.com.";
  return null;
}

export const passwordRules = [
  { id: "length", label: "At least 10 characters", test: (p: string) => p.length >= 10 },
  { id: "upper", label: "One uppercase letter", test: (p: string) => /[A-Z]/.test(p) },
  { id: "lower", label: "One lowercase letter", test: (p: string) => /[a-z]/.test(p) },
  { id: "number", label: "One number", test: (p: string) => /\d/.test(p) },
  { id: "symbol", label: "One symbol (e.g. ! ? # @)", test: (p: string) => /[^A-Za-z0-9]/.test(p) },
] as const;

export function passedRules(password: string) {
  return passwordRules.filter((r) => r.test(password)).map((r) => r.id);
}

export function passwordMeetsRules(password: string) {
  return password.length <= 72 && passwordRules.every((r) => r.test(password));
}

export type Strength = { score: 0 | 1 | 2 | 3 | 4; label: "Too weak" | "Weak" | "Fair" | "Good" | "Strong" };

export function passwordStrength(password: string): Strength {
  if (!password) return { score: 0, label: "Too weak" };
  const passed = passedRules(password).length;
  let score = Math.max(0, passed - 1);
  if (password.length >= 14 && passed === passwordRules.length) score += 1;
  const s = Math.min(4, score) as Strength["score"];
  const labels: Strength["label"][] = ["Too weak", "Weak", "Fair", "Good", "Strong"];
  return { score: s, label: labels[s] ?? "Too weak" };
}

/** Usernames: 3–30 lowercase letters, numbers, dots or underscores. */
export const USERNAME_RE = /^[a-z0-9_.]{3,30}$/;
/** Username-only accounts get a private, non-deliverable sign-in address. */
export const USERNAME_EMAIL_DOMAIN = "users.cogniscreen.local";

export function isEmailLike(value: string) {
  return value.includes("@");
}

export function validateIdentifier(value: string): string | null {
  const v = value.trim();
  if (!v) return "Enter your username or email address.";
  if (isEmailLike(v)) return validateEmail(v);
  if (!USERNAME_RE.test(v.toLowerCase())) return "Usernames are 3–30 characters: letters, numbers, dots or underscores.";
  return null;
}

/** Turns what the person typed into the address used to sign in. */
export function identifierToAuthEmail(value: string) {
  const v = value.trim().toLowerCase();
  return isEmailLike(v) ? v : `${v}@${USERNAME_EMAIL_DOMAIN}`;
}
