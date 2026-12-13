import { Router } from "express";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import adminDb from "../db/adminDb.js";
import clientDb from "../db/clientDb.js";
import { verifyAdmin, requireRole } from "../middleware/verifyAdmin.js";
import { publishUserEvent } from "../kafka/producer.js";
import { toUser } from "../utils/format.js";
import {
  checkPassword,
  checkPerson,
  generateTempPassword,
  normalizePerson,
  parseAmount,
} from "../utils/validators.js";

const router = Router();
const USER_COLS = "id, name, city, email, mobile, amount, locked";
const STAFF_COLS = "id, name, city, email, mobile, role";

const notFound = (res, what) => res.status(404).json({ message: `${what} not found` });
const isDuplicate = (err) => err?.code === "ER_DUP_ENTRY";

async function findUser(id) {
  const [rows] = await clientDb.execute(`SELECT ${USER_COLS} FROM users WHERE id = ?`, [id]);
  return toUser(rows[0]);
}

async function findStaff(id) {
  const [rows] = await adminDb.execute(`SELECT ${STAFF_COLS} FROM admins WHERE id = ?`, [id]);
  return rows[0] ?? null;
}

// Uses the caller's password, or generates one. Returns tempPassword only when generated.
async function hashPassword(password) {
  const generated = !password;
  const plain = generated ? generateTempPassword() : password;
  return { hash: await bcrypt.hash(plain, 10), tempPassword: generated ? plain : undefined };
}

// ---------- Auth ----------

router.post("/login", async (req, res) => {
  const body = req.body ?? {};
  const email = String(body.email ?? "").trim().toLowerCase();
  const password = String(body.password ?? "");

  const [rows] = await adminDb.execute("SELECT id, password_hash, role FROM admins WHERE email = ?", [email]);
  const admin = rows[0];
  if (!admin || !(await bcrypt.compare(password, admin.password_hash))) {
    return res.status(401).json({ message: "Invalid email or password" });
  }

  const token = jwt.sign({ sub: admin.id, role: admin.role }, process.env.ADMIN_JWT_SECRET, { expiresIn: "8h" });
  res.json({ token, role: admin.role });
});

// Everything below needs a valid admin token.
router.use(verifyAdmin);

// The signed-in admin's own profile.
router.get("/me", async (req, res) => {
  const staff = await findStaff(req.admin.id);
  if (!staff) return res.status(401).json({ message: "Unauthorized" });
  res.json({ staff });
});

// ---------- Users (client database) ----------

router.get("/users", async (req, res) => {
  const [rows] = await clientDb.execute(`SELECT ${USER_COLS} FROM users ORDER BY id DESC`);
  res.json({ users: rows.map(toUser) });
});

router.post("/users", async (req, res) => {
  const body = req.body ?? {};
  const invalid = checkPerson(body) ?? checkPassword(body.password && String(body.password));
  if (invalid) return res.status(400).json({ message: invalid });

  const amount = body.amount === undefined || body.amount === "" ? 0 : parseAmount(body.amount);
  if (amount === null) return res.status(400).json({ message: "amount must be 0 or more, with up to 2 decimals" });

  const { hash, tempPassword } = await hashPassword(body.password && String(body.password));
  const p = normalizePerson(body);

  try {
    const [result] = await clientDb.execute(
      "INSERT INTO users (name, city, email, password_hash, mobile, amount, locked) VALUES (?, ?, ?, ?, ?, ?, FALSE)",
      [p.name, p.city, p.email, hash, p.mobile, amount]
    );
    res.status(201).json({ user: await findUser(result.insertId), ...(tempPassword && { tempPassword }) });
  } catch (err) {
    if (isDuplicate(err)) return res.status(409).json({ message: "Email already in use" });
    throw err;
  }
});

router.put("/users/:id", async (req, res) => {
  const body = req.body ?? {};
  const invalid = checkPerson(body);
  if (invalid) return res.status(400).json({ message: invalid });
  if (!(await findUser(req.params.id))) return notFound(res, "User");

  const p = normalizePerson(body);
  try {
    await clientDb.execute(
      "UPDATE users SET name = ?, city = ?, email = ?, mobile = ? WHERE id = ?",
      [p.name, p.city, p.email, p.mobile, req.params.id]
    );
  } catch (err) {
    if (isDuplicate(err)) return res.status(409).json({ message: "Email already in use" });
    throw err;
  }
  res.json({ user: await findUser(req.params.id) });
});

router.delete("/users/:id", async (req, res) => {
  const [result] = await clientDb.execute("DELETE FROM users WHERE id = ?", [req.params.id]);
  if (result.affectedRows === 0) return notFound(res, "User");
  res.json({ message: "User deleted" });
});

// Atomic: the sum happens in one MySQL statement, so concurrent credits never overwrite each other.
router.patch("/users/:id/add-amount", async (req, res) => {
  const amount = parseAmount((req.body ?? {}).amount);
  if (!amount || amount <= 0) return res.status(400).json({ message: "amount must be greater than 0" });

  // One transaction: the balance change and its history row are saved together or not at all.
  const conn = await clientDb.getConnection();
  let user;
  try {
    await conn.beginTransaction();
    const [result] = await conn.execute("UPDATE users SET amount = amount + ? WHERE id = ?", [amount, req.params.id]);
    if (result.affectedRows === 0) {
      await conn.rollback();
      return notFound(res, "User");
    }
    const [rows] = await conn.execute(`SELECT ${USER_COLS} FROM users WHERE id = ?`, [req.params.id]);
    user = toUser(rows[0]);
    await conn.execute("INSERT INTO credits (user_id, amount, balance_after) VALUES (?, ?, ?)", [user.id, amount, user.amount]);
    await conn.commit();
  } catch (err) {
    await conn.rollback();
    throw err;
  } finally {
    conn.release();
  }

  // Published only after the commit, so a client that refetches history sees the new credit.
  await publishUserEvent({ type: "BALANCE_UPDATED", userId: user.id, amount: user.amount });
  res.json({ user });
});

router.patch("/users/:id/lock", async (req, res) => {
  const locked = (req.body ?? {}).locked;
  if (typeof locked !== "boolean") return res.status(400).json({ message: "locked must be true or false" });
  if (!(await findUser(req.params.id))) return notFound(res, "User");

  await clientDb.execute("UPDATE users SET locked = ? WHERE id = ?", [locked ? 1 : 0, req.params.id]);

  const user = await findUser(req.params.id);
  if (user.locked) {
    await publishUserEvent({ type: "ACCOUNT_LOCKED", userId: user.id, amount: user.amount });
  }
  res.json({ user });
});

// ---------- Staff (admin database) ----------

router.get("/staff", requireRole("SUPER_ADMIN"), async (req, res) => {
  const [rows] = await adminDb.execute(`SELECT ${STAFF_COLS} FROM admins ORDER BY id`);
  res.json({ staff: rows });
});

// Super Admins create Admins only. The role is forced to ADMIN here.
router.post("/staff", requireRole("SUPER_ADMIN"), async (req, res) => {
  const body = req.body ?? {};
  const invalid = checkPerson(body) ?? checkPassword(body.password && String(body.password));
  if (invalid) return res.status(400).json({ message: invalid });

  const { hash, tempPassword } = await hashPassword(body.password && String(body.password));
  const p = normalizePerson(body);

  try {
    const [result] = await adminDb.execute(
      "INSERT INTO admins (name, city, mobile, email, password_hash, role) VALUES (?, ?, ?, ?, ?, 'ADMIN')",
      [p.name, p.city, p.mobile, p.email, hash]
    );
    res.status(201).json({ staff: await findStaff(result.insertId), ...(tempPassword && { tempPassword }) });
  } catch (err) {
    if (isDuplicate(err)) return res.status(409).json({ message: "Email already in use" });
    throw err;
  }
});

// Admins may edit their own profile. Super Admins may also edit Admin accounts. Role never changes here.
router.put("/staff/:id", async (req, res) => {
  const target = await findStaff(req.params.id);
  if (!target) return notFound(res, "Admin");

  const isSelf = target.id === req.admin.id;
  const superEditsAdmin = req.admin.role === "SUPER_ADMIN" && target.role === "ADMIN";
  if (!isSelf && !superEditsAdmin) return res.status(403).json({ message: "Forbidden" });

  const body = req.body ?? {};
  const invalid = checkPerson(body);
  if (invalid) return res.status(400).json({ message: invalid });

  const p = normalizePerson(body);
  try {
    await adminDb.execute(
      "UPDATE admins SET name = ?, city = ?, mobile = ?, email = ? WHERE id = ?",
      [p.name, p.city, p.mobile, p.email, target.id]
    );
  } catch (err) {
    if (isDuplicate(err)) return res.status(409).json({ message: "Email already in use" });
    throw err;
  }
  res.json({ staff: await findStaff(target.id) });
});

export default router;
