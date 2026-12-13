import { Router } from "express";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import clientDb from "../db/clientDb.js";
import { verifyClient } from "../middleware/verifyClient.js";
import { toUser } from "../utils/format.js";

const router = Router();
const PROFILE_COLS = "id, name, city, email, mobile, amount, locked";

router.post("/login", async (req, res) => {
  const body = req.body ?? {};
  const email = String(body.email ?? "").trim().toLowerCase();
  const password = String(body.password ?? "");

  const [rows] = await clientDb.execute("SELECT id, password_hash, locked FROM users WHERE email = ?", [email]);
  const user = rows[0];
  if (!user || !(await bcrypt.compare(password, user.password_hash))) {
    return res.status(401).json({ message: "Invalid email or password" });
  }
  if (user.locked) return res.status(403).json({ message: "Account is locked" });

  const token = jwt.sign({ sub: user.id }, process.env.CLIENT_JWT_SECRET, { expiresIn: "8h" });
  res.json({ token });
});

router.get("/me", verifyClient, async (req, res) => {
  const [rows] = await clientDb.execute(`SELECT ${PROFILE_COLS} FROM users WHERE id = ?`, [req.client.id]);
  res.json({ user: toUser(rows[0]) });
});

// Credit history for the signed-in client, newest first.
router.get("/credits", verifyClient, async (req, res) => {
  const [rows] = await clientDb.execute(
    "SELECT id, amount, balance_after, created_at FROM credits WHERE user_id = ? ORDER BY id DESC LIMIT 100",
    [req.client.id]
  );
  res.json({ credits: rows });
});

export default router;
