import jwt from "jsonwebtoken";
import clientDb from "../db/clientDb.js";
import { bearerToken } from "../utils/auth.js";

// Shared by HTTP routes and Socket.IO. Throws an error with a `status` when access is refused.
export async function checkClientToken(token) {
  const refuse = (status, message) => Object.assign(new Error(message), { status });

  let payload;
  try {
    payload = jwt.verify(token, process.env.CLIENT_JWT_SECRET);
  } catch {
    throw refuse(401, "Unauthorized");
  }

  // Check the live lock state on every request, not only the token.
  const [rows] = await clientDb.execute("SELECT locked FROM users WHERE id = ?", [payload.sub]);
  if (!rows[0]) throw refuse(401, "Unauthorized");
  if (rows[0].locked) throw refuse(403, "Account is locked");

  return { id: payload.sub };
}

// Express middleware: sets req.client = { id } for an unlocked client.
export async function verifyClient(req, res, next) {
  try {
    req.client = await checkClientToken(bearerToken(req));
  } catch (err) {
    if (err.status) return res.status(err.status).json({ message: err.message });
    console.error("verifyClient error:", err.message);
    return res.status(500).json({ message: "Server error" });
  }
  next();
}
