import { createContext, useCallback, useContext, useEffect, useState } from "react";
import {
  adminApi,
  clearAdminSession,
  errorMessage,
  hasAdminSession,
  saveAdminSession,
} from "./adminApi.js";

export const inr = (n) =>
  new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 2 }).format(n);
const clock = () => new Date().toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit", second: "2-digit" });
const uid = (p) => p + Math.random().toString(36).slice(2, 8);

export const ROLE_LABEL = { SUPER_ADMIN: "Super Admin", ADMIN: "Admin" };
// UI gating only. The backend enforces the same rules.
const PERMS = {
  SUPER_ADMIN: ["user.create", "user.update", "user.delete", "user.lock", "user.credit", "admin.view", "admin.create", "admin.update"],
  ADMIN: ["user.create", "user.update", "user.delete", "user.lock", "user.credit"],
};

const AdminContext = createContext(null);

// Holds the signed-in admin and the data loaded from the REST API.
export function AdminProvider({ children }) {
  const [me, setMe] = useState(null);
  const [ready, setReady] = useState(false);
  const [users, setUsers] = useState([]);
  const [staff, setStaff] = useState([]);
  const [log, setLog] = useState([]);
  const [toast, setToast] = useState(null);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), toast.ms);
    return () => clearTimeout(t);
  }, [toast]);

  const notify = (m, ms = 2600) => setToast({ m, id: Date.now(), ms });
  const record = (text) =>
    setLog((l) => [{ id: uid("l"), t: clock(), by: me?.name ?? "", text }, ...l].slice(0, 40));
  const can = (perm) => !!me && PERMS[me.role].includes(perm);

  const loadUsers = useCallback(async () => setUsers(await adminApi.listUsers()), []);
  const loadStaff = useCallback(async () => setStaff(await adminApi.listStaff()), []);

  // On page load, restore the session if a token is stored.
  useEffect(() => {
    let cancelled = false;
    async function restore() {
      try {
        if (hasAdminSession()) {
          const profile = await adminApi.me();
          if (cancelled) return;
          setMe(profile);
          await loadUsers();
          if (profile.role === "SUPER_ADMIN") await loadStaff();
        }
      } catch {
        // A 401 is handled by the API client, which returns the admin to sign-in.
      } finally {
        if (!cancelled) setReady(true);
      }
    }
    restore();
    return () => {
      cancelled = true;
    };
  }, [loadUsers, loadStaff]);

  const signIn = async (email, password) => {
    const { token, role } = await adminApi.login(email, password);
    saveAdminSession({ token, role });
    const profile = await adminApi.me();
    setMe(profile);
    await loadUsers();
    if (profile.role === "SUPER_ADMIN") await loadStaff();
  };

  const logout = () => {
    clearAdminSession();
    setMe(null);
    setUsers([]);
    setStaff([]);
    setLog([]);
  };

  // An amount added by an admin is summed with the existing balance (done in MySQL).
  const creditUser = async (user, amount) => {
    const updated = await adminApi.addAmount(user.id, amount);
    record(`Added ${inr(amount)} to ${updated.name} → ${inr(updated.amount)}`);
    notify(`${inr(amount)} added to ${updated.name}`);
    await loadUsers();
  };

  const saveUser = async (f, id) => {
    const body = { name: f.name, city: f.city, email: f.email, mobile: f.mobile };
    if (id) {
      const updated = await adminApi.updateUser(id, body);
      record(`Updated ${updated.name}'s profile`);
      notify("User updated");
    } else {
      const { user, tempPassword } = await adminApi.createUser({ ...body, amount: f.amount || 0 });
      record(`Created user ${user.name} with ${inr(user.amount)}`);
      notify(tempPassword ? `User created · temporary password ${tempPassword}` : "User created", tempPassword ? 20000 : 2600);
    }
    await loadUsers();
  };

  const toggleLock = async (user) => {
    const updated = await adminApi.setLock(user.id, !user.locked);
    record(`${updated.locked ? "Locked" : "Unlocked"} ${updated.name}${updated.locked ? " — sign-in blocked" : ""}`);
    notify(updated.locked ? "User locked" : "User unlocked");
    await loadUsers();
  };

  const deleteUser = async (user) => {
    await adminApi.deleteUser(user.id);
    record(`Deleted user ${user.name}`);
    notify("User deleted");
    await loadUsers();
  };

  const saveStaff = async (f, id) => {
    const body = { name: f.name, city: f.city, email: f.email, mobile: f.mobile };
    if (id) {
      const updated = await adminApi.updateStaff(id, body);
      if (me && id === me.id) setMe(updated);
      record(`Updated ${me && id === me.id ? "own" : `${updated.name}'s`} profile`);
      notify("Profile saved");
    } else {
      const { staff: created, tempPassword } = await adminApi.createStaff(body);
      record(`Created admin ${created.name}`);
      notify(tempPassword ? `Admin created · temporary password ${tempPassword}` : "Admin created", tempPassword ? 20000 : 2600);
    }
    await loadStaff();
  };

  return (
    <AdminContext.Provider
      value={{
        me, ready, users, staff, log, toast, can, notify,
        signIn, logout, saveUser, creditUser, toggleLock, deleteUser, saveStaff,
        errorMessage,
      }}
    >
      {children}
    </AdminContext.Provider>
  );
}

export function useAdmin() {
  const ctx = useContext(AdminContext);
  if (!ctx) throw new Error("useAdmin must be used inside AdminProvider");
  return ctx;
}
