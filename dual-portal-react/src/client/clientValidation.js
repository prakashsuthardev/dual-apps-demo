// Client-side check before POST /api/client/login. The server still validates.
const EMAIL = /^\S+@\S+\.\S+$/;

export function validateLogin({ email, password }) {
  const e = {};
  if (!EMAIL.test(email.trim())) e.email = "Enter a valid email";
  if (!password) e.password = "Password is required";
  return e;
}
