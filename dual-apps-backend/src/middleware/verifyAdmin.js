import jwt from "jsonwebtoken";
import { bearerToken } from "../utils/auth.js";

// Accepts only tokens signed with ADMIN_JWT_SECRET, and sets req.admin = { id, role }.
export function verifyAdmin(req, res, next) {
  try {
    const payload = jwt.verify(bearerToken(req), process.env.ADMIN_JWT_SECRET);
    req.admin = { id: Number(payload.sub), role: payload.role };
  } catch {
    return res.status(401).json({ message: "Unauthorized" });
  }
  next();
}

// Use after verifyAdmin: only the listed roles may continue.
export function requireRole(...roles) {
  return (req, res, next) =>
    roles.includes(req.admin.role) ? next() : res.status(403).json({ message: "Forbidden" });
}
