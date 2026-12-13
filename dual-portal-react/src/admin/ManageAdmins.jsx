import { useState } from "react";
import { Navigate } from "react-router";
import { ROLE_LABEL, useAdmin } from "./AdminContext.jsx";
import AdminLayout from "./AdminLayout.jsx";
import { PersonForm, Modal, btnGhost, btnPri } from "./AdminForms.jsx";
import { adminRole } from "./adminApi.js";

const pick = (s) => ({ id: s.id, name: s.name, city: s.city, email: s.email, mobile: s.mobile });

export default function ManageAdmins() {
  const { me, ready, staff, saveStaff } = useAdmin();
  const [modal, setModal] = useState(null); // {} = new admin, { id } = edit

  if (!ready) return <p className="theme-admin p-10 text-mute">Loading…</p>;
  if (!me) return <Navigate to="/admin" replace />;
  // Only Super Admins can reach this page; everyone else goes back to the dashboard.
  if (adminRole() !== "SUPER_ADMIN") return <Navigate to="/admin/dashboard" replace />;

  const close = () => setModal(null);
  const target = modal?.id ? staff.find((s) => s.id === modal.id) : null;

  return (
    <AdminLayout active="admins">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-3xl font-extrabold tracking-tight">Admins</h1>
          <p className="mt-1.5 text-mute">Stored in the admin database. Only Super Admins see this page.</p>
        </div>
        <button className={btnPri} onClick={() => setModal({})}>
          + New admin
        </button>
      </div>

      <section className="overflow-x-auto rounded-2xl border border-line bg-card">
        <table className="w-full min-w-[640px] border-collapse text-sm">
          <thead>
            <tr>
              {["Name", "Role", "Email", "Mobile", "City"].map((h) => (
                <th key={h} className="bg-sunk px-3 py-2.5 text-left text-xs font-bold text-mute">{h}</th>
              ))}
              <th className="bg-sunk px-3 py-2.5 text-right text-xs font-bold text-mute">Actions</th>
            </tr>
          </thead>
          <tbody>
            {staff.map((s) => (
              <tr key={s.id}>
                <td className="border-t border-line px-3 py-3 font-bold">
                  {s.name}
                  {s.id === me.id && <span className="font-normal text-mute"> (you)</span>}
                </td>
                <td className="border-t border-line px-3 py-3">
                  <span className="rounded-full bg-acc-soft px-2.5 py-0.5 text-xs font-bold text-acc">{ROLE_LABEL[s.role]}</span>
                </td>
                <td className="border-t border-line px-3 py-3">{s.email}</td>
                <td className="border-t border-line px-3 py-3 font-mono">{s.mobile}</td>
                <td className="border-t border-line px-3 py-3">{s.city}</td>
                <td className="border-t border-line px-3 py-3 text-right">
                  {s.role === "ADMIN" && (
                    <button className={btnGhost} onClick={() => setModal({ id: s.id })}>View &amp; edit</button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>

      {modal && (
        <Modal title={target ? "Admin profile" : "New admin"} onClose={close}>
          <PersonForm
            initial={target ? pick(target) : { name: "", city: "", email: "", mobile: "" }}
            note={target ? "Role: Admin" : "Role: Admin. Super Admin accounts cannot be created from the portal."}
            submitLabel={target ? "Save changes" : "Create admin"}
            onCancel={close}
            onSave={async (f) => {
              await saveStaff(f, target?.id);
              close();
            }}
          />
        </Modal>
      )}
    </AdminLayout>
  );
}
