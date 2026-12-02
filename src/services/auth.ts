const ACCOUNTS_KEY = "cogniscreen-local-accounts";
const SESSION_KEY = "cogniscreen-local-session";
const AUTH_EVENT = "cogniscreen-auth-change";
const PBKDF2_ITERATIONS = 100_000;

export type AppRole = "older_adult" | "family_member" | "care_professional";
export type AccountType = "independent" | "with_family" | "professional_care";

export type AppUser = {
  id: string;
  name: string;
  email: string;
  onboarded: boolean;
  role: AppRole | null;
  accountType: AccountType | null;
  organization: string | null;
};

export const accountTypeLabels: Record<AccountType, string> = {
  independent: "Independent older adult",
  with_family: "Older adult with family",
  professional_care: "Older adult receiving professional care",
};

export const roleLabels: Record<AppRole, string> = {
  older_adult: "Older adult",
  family_member: "Family member",
  care_professional: "Care professional",
};

type StoredAccount = {
  id: string;
  name: string;
  email: string;
  salt: string;
  passwordHash: string;
  onboarded: boolean;
  role: AppRole | null;
  accountType: AccountType | null;
  organization: string | null;
};

type Session = Pick<AppUser, "id" | "name" | "email">;
type AuthEvent = "SIGNED_IN" | "SIGNED_OUT" | "USER_UPDATED";
type AuthListener = (event: AuthEvent, user: AppUser | null) => void;
const listeners = new Set<AuthListener>();

function storage(): Storage | null {
  return typeof window === "undefined" ? null : window.localStorage;
}

function read<T>(key: string, fallback: T): T {
  try {
    const value = storage()?.getItem(key);
    return value ? (JSON.parse(value) as T) : fallback;
  } catch {
    return fallback;
  }
}

function write<T>(key: string, value: T) {
  storage()?.setItem(key, JSON.stringify(value));
}

function remove(key: string) {
  storage()?.removeItem(key);
}

function randomId() {
  return (
    globalThis.crypto?.randomUUID?.() ?? `${Date.now()}-${Math.random().toString(36).slice(2)}`
  );
}

function bytesToBase64(bytes: Uint8Array) {
  let binary = "";
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary);
}

function base64ToBytes(value: string) {
  const binary = atob(value);
  return Uint8Array.from(binary, (character) => character.charCodeAt(0));
}

async function hashPassword(password: string, salt: Uint8Array) {
  if (!globalThis.crypto?.subtle)
    throw new Error("Secure password storage is unavailable in this browser.");
  const key = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(password),
    "PBKDF2",
    false,
    ["deriveBits"],
  );
  const bits = await crypto.subtle.deriveBits(
    {
      name: "PBKDF2",
      salt: salt as unknown as BufferSource,
      iterations: PBKDF2_ITERATIONS,
      hash: "SHA-256",
    },
    key,
    256,
  );
  return bytesToBase64(new Uint8Array(bits));
}

async function verifyPassword(password: string, account: StoredAccount) {
  const candidate = await hashPassword(password, base64ToBytes(account.salt));
  return candidate === account.passwordHash;
}

function accounts() {
  return read<StoredAccount[]>(ACCOUNTS_KEY, []);
}

function toUser(account: StoredAccount): AppUser {
  return {
    id: account.id,
    name: account.name,
    email: account.email,
    onboarded: account.onboarded,
    role: account.role,
    accountType: account.accountType,
    organization: account.organization,
  };
}

function sessionUser(user: AppUser): Session {
  return { id: user.id, name: user.name, email: user.email };
}

function emit(event: AuthEvent, user: AppUser | null) {
  for (const listener of listeners) listener(event, user);
  if (typeof window !== "undefined") window.dispatchEvent(new Event(AUTH_EVENT));
}

function currentAccount() {
  const session = read<Session | null>(SESSION_KEY, null);
  return session ? (accounts().find((account) => account.id === session.id) ?? null) : null;
}

export async function getCurrentUser(): Promise<AppUser | null> {
  const account = currentAccount();
  return account ? toUser(account) : null;
}

export function onAuthStateChange(listener: AuthListener) {
  listeners.add(listener);
  const handleStorage = (event: StorageEvent) => {
    if (event.key === SESSION_KEY)
      void getCurrentUser().then((user) => listener(user ? "SIGNED_IN" : "SIGNED_OUT", user));
  };
  window.addEventListener("storage", handleStorage);
  return {
    unsubscribe() {
      listeners.delete(listener);
      window.removeEventListener("storage", handleStorage);
    },
  };
}

export type SignUpInput = {
  name: string;
  email: string;
  password: string;
  role: AppRole;
  accountType?: AccountType | undefined;
  organization?: string | undefined;
};

export async function signIn(email: string, password: string): Promise<void> {
  const normalizedEmail = email.trim().toLowerCase();
  const account = accounts().find((candidate) => candidate.email === normalizedEmail);
  if (!account || !(await verifyPassword(password, account))) {
    throw new Error("Email or password is incorrect");
  }
  const user = toUser(account);
  write(SESSION_KEY, sessionUser(user));
  emit("SIGNED_IN", user);
}

export async function signUp(input: SignUpInput): Promise<"signed-in"> {
  const name = input.name.trim();
  const email = input.email.trim().toLowerCase();
  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) {
    throw new Error("Enter a valid email address, like name@example.com.");
  }
  if (input.password.length < 8) throw new Error("Your password must be at least 8 characters.");
  if (accounts().some((account) => account.email === email)) {
    throw new Error("An account with this email already exists. Sign in instead.");
  }
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const account: StoredAccount = {
    id: randomId(),
    name: name || "Friend",
    email,
    salt: bytesToBase64(salt),
    passwordHash: await hashPassword(input.password, salt),
    onboarded: false,
    role: input.role ?? null,
    accountType: input.accountType ?? null,
    organization: input.organization?.trim() || null,
  };
  write(ACCOUNTS_KEY, [...accounts(), account]);
  const user = toUser(account);
  write(SESSION_KEY, sessionUser(user));
  emit("SIGNED_IN", user);
  return "signed-in";
}

export async function signInWithProvider(_provider: "google" | "apple") {
  throw new Error("Social sign-in is unavailable while local authentication is enabled.");
}

export async function signOut() {
  remove(SESSION_KEY);
  emit("SIGNED_OUT", null);
}

export async function sendPasswordReset(_email: string) {
  throw new Error("Password reset will be available soon. No email was sent.");
}

export async function updatePassword(password: string) {
  if (password.length < 8) throw new Error("Your password must be at least 8 characters.");
  const account = currentAccount();
  if (!account) throw new Error("Sign in before changing your password.");
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const updated = {
    ...account,
    salt: bytesToBase64(salt),
    passwordHash: await hashPassword(password, salt),
  };
  write(
    ACCOUNTS_KEY,
    accounts().map((candidate) => (candidate.id === account.id ? updated : candidate)),
  );
  emit("USER_UPDATED", toUser(updated));
}

export async function chooseAccount(
  role: AppRole,
  accountType: AccountType | null,
  name: string,
  organization?: string,
) {
  const account = currentAccount();
  if (!account) throw new Error("Sign in before choosing an account type.");
  const updated = {
    ...account,
    role,
    accountType,
    name: name.trim() || account.name,
    organization: organization?.trim() || null,
  };
  write(
    ACCOUNTS_KEY,
    accounts().map((candidate) => (candidate.id === account.id ? updated : candidate)),
  );
  write(SESSION_KEY, sessionUser(toUser(updated)));
  emit("USER_UPDATED", toUser(updated));
}

export async function markOnboarded(user: AppUser, name?: string): Promise<AppUser> {
  const account = accounts().find((candidate) => candidate.id === user.id);
  if (!account) throw new Error("Your local account could not be found.");
  const updated = {
    ...account,
    onboarded: true,
    name: name?.trim() ? name.trim().slice(0, 100) : account.name,
  };
  write(
    ACCOUNTS_KEY,
    accounts().map((candidate) => (candidate.id === account.id ? updated : candidate)),
  );
  const nextUser = toUser(updated);
  write(SESSION_KEY, sessionUser(nextUser));
  emit("USER_UPDATED", nextUser);
  return nextUser;
}

/** Only same-origin relative paths are allowed as post-auth destinations. */
export function safeNext(next: unknown): string | undefined {
  return typeof next === "string" && next.startsWith("/") && !next.startsWith("//")
    ? next
    : undefined;
}
