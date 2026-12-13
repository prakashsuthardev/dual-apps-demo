// Client-side checks that run before any POST/PUT. They mirror the backend rules;
// the server still validates everything.
const EMAIL = /^\S+@\S+\.\S+$/;
const MOBILE = /^(\+91)?[6-9]\d{9}$/;

export function validatePerson(f) {
  const e = {};
  if (!f.name.trim()) e.name = "Name is required";
  if (!f.city.trim()) e.city = "City is required";
  if (!EMAIL.test(f.email.trim())) e.email = "Enter a valid email";
  if (!MOBILE.test(f.mobile.trim().replace(/\s/g, ""))) e.mobile = "Enter a 10-digit mobile number";
  return e;
}

// Returns an error message, or null. allowZero permits 0 (opening balance); add-amount needs more than 0.
export function validateAmount(value, { allowZero = false } = {}) {
  if (value === "" || value === null || value === undefined) return "Enter an amount";
  const n = Number(value);
  if (!Number.isFinite(n)) return "Enter a valid number";
  if (n < 0) return "Amount cannot be negative";
  if (!allowZero && n === 0) return "Amount must be greater than 0";
  if (Math.abs(Math.round(n * 100) - n * 100) > 1e-6) return "Use at most 2 decimal places";
  return null;
}

export function validateLogin({ email, password }) {
  const e = {};
  if (!EMAIL.test(email.trim())) e.email = "Enter a valid email";
  if (!password) e.password = "Password is required";
  return e;
}
