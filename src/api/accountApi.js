import { apiBase, ApiError, requestJson } from "./client.js";
import { isValidEmail } from "../utils/formValidation.js";

const sessionKey = apiBase ? "shop.session:" + apiBase : "shop.session";
const accountsKey = "shop.accounts";
const sessionDuration = 60 * 60 * 1000;

function readAccounts() {
  return JSON.parse(localStorage.getItem(accountsKey) ?? "[]");
}

function authError(status, message) {
  return new ApiError(status, { message });
}

async function hashPassword(password, salt) {
  const key = await crypto.subtle.importKey(
    "raw", new TextEncoder().encode(password), "PBKDF2", false, ["deriveBits"],
  );
  const bits = await crypto.subtle.deriveBits({
    name: "PBKDF2",
    salt: new Uint8Array(salt),
    iterations: 600_000,
    hash: "SHA-256",
  }, key, 256);

  return Array.from(new Uint8Array(bits), (byte) => byte.toString(16).padStart(2, "0")).join("");
}

export function readSession() {
  try {
    const session = JSON.parse(sessionStorage.getItem(sessionKey));
    if (Date.parse(session?.expiresAt) > Date.now()) return session;
  } catch {
    // The account form remains available when session storage cannot be read.
  }
  return null;
}

export function saveSession(session) {
  if (session) sessionStorage.setItem(sessionKey, JSON.stringify(session));
  else sessionStorage.removeItem(sessionKey);
}

export async function authenticate(mode, input) {
  const email = input.email.trim().toLowerCase();
  const { password } = input;
  if (!isValidEmail(email)) throw authError(422, "Введите корректный e-mail.");
  if (password.length < 8 || password.length > 128) {
    throw authError(422, "Пароль должен содержать от 8 до 128 символов.");
  }

  if (apiBase) {
    return requestJson(apiBase + "/auth/" + mode, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, password }),
    });
  }

  let account = readAccounts().find((entry) => entry.email === email);
  if (mode === "register") {
    if (account) throw authError(409, "Аккаунт с таким e-mail уже существует.");

    const salt = Array.from(crypto.getRandomValues(new Uint8Array(16)));
    const passwordHash = await hashPassword(password, salt);
    const accounts = readAccounts();
    if (accounts.some((entry) => entry.email === email)) {
      throw authError(409, "Аккаунт с таким e-mail уже существует.");
    }
    account = { id: crypto.randomUUID(), email, salt, passwordHash };
    localStorage.setItem(accountsKey, JSON.stringify([...accounts, account]));
  } else if (!account || await hashPassword(password, account.salt) !== account.passwordHash) {
    throw authError(401, "Неверный e-mail или пароль.");
  }

  return {
    accessToken: crypto.randomUUID(),
    expiresAt: new Date(Date.now() + sessionDuration).toISOString(),
    user: { id: account.id, email: account.email, role: "customer" },
  };
}

export function authorizationHeader(session) {
  if (!session) return {};
  if (!(Date.parse(session.expiresAt) > Date.now())) {
    throw authError(401, "Сеанс завершён. Войдите в аккаунт снова.");
  }
  return { Authorization: "Bearer " + session.accessToken };
}
