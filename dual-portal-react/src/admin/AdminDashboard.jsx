import { useMemo, useState } from "react";
import { Navigate, useLocation } from "react-router";
import { ROLE_LABEL, inr, useAdmin } from "./AdminContext.jsx";
import AdminLayout from "./AdminLayout.jsx";
import { AmountForm, Modal, PersonForm, btn, btnDanger, btnGhost, btnPri, btnSmPri } from "./AdminForms.jsx";

const pick = (u) => ({ id: u.id, name: u.name, city: u.city, email: u.email, mobile: u.mobile });

export default function AdminDashboard() {
  const { me, ready, users, log, can, notify, errorMessage, saveUser, creditUser, toggleLock, deleteUser, saveStaff } = useAdmin();
  const { state } = useLocation();
  const view = state?.view ?? "users";
  const [q, setQ] = useState("");
  const [show, setShow] = useState("all");
  const [modal, setModal] = useState(null); // { type: 'user' | 'amount' | 'delete', id? }

  const rows = useMemo(
    () =>
      users.filter(
        (u) =>
          (show === "all" || (show === "locked") === u.locked) &&
          [u.name, u.city, u.email, u.mobile].join(" ").toLowerCase().includes(q.toLowerCase())
      ),
    [users, q, show]
  );

  if (!ready) return <p className="theme-admin p-10 text-mute">Loading…</p>;
  if (!me) return <Navigate to="/admin" replace />;

  const close = () => setModal(null);
  const target = modal?.id ? users.find((x) => x.id === modal.id) : null;
  const total = users.reduce((s, u) => s + u.amount, 0);

  // Runs a list action and reports any server error as a toast.
  const attempt = async (fn) => {
    try {
      await fn();
    } catch (err) {
      notify(errorMessage(err), 4000);
    }
  };

  let modalBody = null;
  if (modal?.type === "user") {
    modalBody = (
      <Modal title={target ? "Edit user" : "New user"} onClose={close}>
        <PersonForm
          initial={target ? pick(target) : { name: "", city: "", email: "", mobile: "", amount: "" }}
          withAmount={!target}
          submitLabel={target ? "Save changes" : "Create user"}
          onCancel={close}
          onSave={async (f) => {
            await saveUser(f, target?.id);
            close();
          }}
        />
      </Modal>
    );
  }
  if (modal?.type === "amount" && target) {
    modalBody = (
      <Modal title={`Add amount · ${target.name}`} onClose={close}>
        <AmountForm
          user={target}
          onCancel={close}
          onSave={async (a) => {
            await creditUser(target, a);
            close();
          }}
        />
      </Modal>
    );
  }
  if (modal?.type === "delete" && target) {
    modalBody = (
      <Modal title="Delete user?" onClose={close}>
        <p className="m-0">
          {target.name} and their balance of {inr(target.amount)} will be removed from the user database. This can't be undone.
        </p>
        <div className="flex justify-end gap-2">
          <button className={btn} onClick={close}>Cancel</button>
          <button
            className={btnDanger}
            onClick={() =>
              attempt(async () => {
                await deleteUser(target);
                close();
              })
            }
          >
            Delete user
          </button>
        </div>
      </Modal>
    );
  }

  return (
    <AdminLayout active={view}>
      {view === "profile" ? (
        <>
          <div>
            <h1 className="text-3xl font-extrabold tracking-tight">My profile</h1>
            <p className="mt-1.5 text-mute">
              Signed in as <span className="rounded-full bg-acc-soft px-2.5 py-0.5 text-xs font-bold text-acc">{ROLE_LABEL[me.role]}</span>
            </p>
          </div>
          <section className="max-w-[640px] rounded-2xl border border-line bg-card p-6">
            <PersonForm
              key={me.id}
              initial={pick(me)}
              submitLabel="Save profile"
              onSave={(f) => saveStaff(f, me.id)}
            />
          </section>
        </>
      ) : (
        <>
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <h1 className="text-3xl font-extrabold tracking-tight">Users</h1>
              <p className="mt-1.5 text-mute">Stored in the user database. Every change is pushed to the Client App instantly.</p>
            </div>
            {can("user.create") && (
              <button className={btnPri} onClick={() => setModal({ type: "user" })}>
                + New user
              </button>
            )}
          </div>

          <div className="grid grid-cols-[repeat(auto-fit,minmax(170px,1fr))] gap-3">
            <Stat label="Users" value={users.length} />
            <Stat label="Total balance" value={inr(total)} />
            <Stat label="Active" value={users.filter((u) => !u.locked).length} className="text-ok" />
            <Stat label="Locked" value={users.filter((u) => u.locked).length} className="text-bad" />
          </div>

          <div className="grid items-start gap-4 xl:grid-cols-[minmax(0,1fr)_300px]">
            <section className="min-w-0 rounded-2xl border border-line bg-card">
              <div className="flex flex-wrap gap-2.5 border-b border-line p-3.5">
                <input
                  type="search"
                  placeholder="Search name, city, email, mobile"
                  value={q}
                  onChange={(e) => setQ(e.target.value)}
                  aria-label="Search users"
                  className="h-10 min-w-0 flex-[1_1_220px] rounded-[10px] border border-line bg-sunk px-3 text-base outline-none focus:border-acc"
                />
                <div className="flex rounded-[10px] bg-sunk p-0.5" role="group" aria-label="Filter">
                  {["all", "active", "locked"].map((s) => (
                    <button
                      key={s}
                      aria-pressed={show === s}
                      onClick={() => setShow(s)}
                      className={`min-h-9 rounded-lg px-3 text-[13px] font-bold ${
                        show === s ? "bg-card text-ink shadow-[0_0_0_1px_var(--color-line)]" : "text-mute"
                      }`}
                    >
                      {s[0].toUpperCase() + s.slice(1)}
                    </button>
                  ))}
                </div>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full min-w-[760px] border-collapse text-sm">
                  <thead>
                    <tr>
                      {["Name", "City", "Email", "Mobile"].map((h) => (
                        <th key={h} className="bg-sunk px-3 py-2.5 text-left text-xs font-bold text-mute">{h}</th>
                      ))}
                      <th className="bg-sunk px-3 py-2.5 text-right text-xs font-bold text-mute">Amount</th>
                      <th className="bg-sunk px-3 py-2.5 text-left text-xs font-bold text-mute">Status</th>
                      <th className="bg-sunk px-3 py-2.5 text-right text-xs font-bold text-mute">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {rows.map((u) => (
                      <tr key={u.id} className={u.locked ? "text-mute" : ""}>
                        <td className="border-t border-line px-3 py-3 font-bold">{u.name}</td>
                        <td className="border-t border-line px-3 py-3">{u.city}</td>
                        <td className="border-t border-line px-3 py-3">{u.email}</td>
                        <td className="border-t border-line px-3 py-3 font-mono">{u.mobile}</td>
                        <td key={u.amount} className="animate-flash border-t border-line px-3 py-3 text-right font-mono font-semibold">
                          {inr(u.amount)}
                        </td>
                        <td className="border-t border-line px-3 py-3 whitespace-nowrap">
                          {u.locked ? <Pill tone="bad">Locked</Pill> : <Pill tone="ok">Active</Pill>}
                        </td>
                        <td className="border-t border-line px-3 py-3 text-right whitespace-nowrap">
                          <div className="flex flex-nowrap items-center justify-end gap-1">
                            {can("user.credit") && (
                              <button className={`${btnSmPri} w-24 justify-center`} onClick={() => setModal({ type: "amount", id: u.id })}>+ Amount</button>
                            )}
                            {can("user.update") && (
                              <button className={`${btnGhost} w-16 justify-center`} onClick={() => setModal({ type: "user", id: u.id })}>Edit</button>
                            )}
                            {can("user.lock") && (
                              <button className={`${btnGhost} w-20 justify-center`} onClick={() => attempt(() => toggleLock(u))}>
                                {u.locked ? "Unlock" : "Lock"}
                              </button>
                            )}
                            {can("user.delete") && (
                              <button className={`${btnGhost} w-20 justify-center text-bad`} onClick={() => setModal({ type: "delete", id: u.id })}>Delete</button>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              {!rows.length && <div className="p-7 text-center text-mute">No users match.</div>}
            </section>

            <aside className="rounded-2xl border border-line bg-card p-4">
              <h2 className="mb-3 flex items-center gap-2 text-base font-extrabold">
                <Pill tone="ok">
                  <i className="size-[7px] animate-pulse rounded-full bg-current" />
                  Live
                </Pill>
                Activity
              </h2>
              {log.length ? (
                <ol className="m-0 grid max-h-[520px] list-none gap-2.5 overflow-auto p-0">
                  {log.map((l) => (
                    <li key={l.id} className="border-l-2 border-acc-soft pl-3 text-[13px]">
                      <time className="block font-mono text-xs text-mute">{l.t} · {l.by}</time>
                      {l.text}
                    </li>
                  ))}
                </ol>
              ) : (
                <p className="m-0 text-[13px] text-mute">Changes you make in this session appear here.</p>
              )}
            </aside>
          </div>
        </>
      )}
      {modalBody}
    </AdminLayout>
  );
}

function Stat({ label, value, className = "" }) {
  return (
    <div className="rounded-2xl border border-line bg-card p-4">
      <span className="text-[13px] font-bold text-mute">{label}</span>
      <b className={`mt-1 block font-mono text-[26px] font-semibold ${className}`}>{value}</b>
    </div>
  );
}

function Pill({ tone, children }) {
  const cls = tone === "ok" ? "bg-ok-soft text-ok" : tone === "bad" ? "bg-bad-soft text-bad" : "bg-acc-soft text-acc";
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-bold whitespace-nowrap ${cls}`}>
      {children}
    </span>
  );
}
