import crypto from "node:crypto";

const EMAIL = /^\S+@\S+\.\S+$/;
const MOBILE = /^(\+91)?[6-9]\d{9}$/;
const str = (v) => String(v ?? "").trim();

// Returns an error message, or null when name, city, email and mobile are valid.
export function checkPerson(body) {
  if (!str(body.name)) return "name is required";
  if (!str(body.city)) return "city is required";
  if (!EMAIL.test(str(body.email))) return "a valid email is required";
  if (!MOBILE.test(str(body.mobile).replace(/\s/g, ""))) return "mobile must be a 10-digit number";
  return null;
}

export function normalizePerson(body) {
  return {
    name: str(body.name),
    city: str(body.city),
    email: str(body.email).toLowerCase(),
    mobile: str(body.mobile).replace(/\s/g, ""),
  };
}

// Money: a number >= 0 with at most 2 decimals. Returns null when invalid.
export function parseAmount(value) {
  if (value === undefined || value === null || value === "") return null;
  const n = Number(value);
  if (!Number.isFinite(n) || n < 0) return null;
  const cents = Math.round(n * 100);
  if (Math.abs(cents - n * 100) > 1e-6) return null;
  return cents / 100;
}

// Returns an error message when a caller-supplied password is too short; null otherwise.
export function checkPassword(password) {
  if (!password) return null;
  return password.length >= 8 ? null : "password must be at least 8 characters";
}

export const generateTempPassword = () => crypto.randomBytes(9).toString("base64url");
