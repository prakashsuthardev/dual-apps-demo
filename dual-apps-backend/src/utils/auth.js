// Reads the token from "Authorization: Bearer <token>". Returns null when absent.
export function bearerToken(req) {
  const header = req.headers.authorization ?? "";
  return header.startsWith("Bearer ") ? header.slice(7) : null;
}
