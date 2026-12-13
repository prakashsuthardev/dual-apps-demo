import { useNavigate } from "react-router";
import { ROLE_LABEL, useAdmin } from "./AdminContext.jsx";
import { btnOutline } from "./AdminForms.jsx";

export function AdminLogo({ sub }) {
  return (
    <div className="flex items-center gap-2.5 text-[17px] font-extrabold">
      <svg width="32" height="32" viewBox="0 0 32 32" aria-hidden="true">
        <rect width="32" height="32" rx="9" fill="#8b8cf8" />
        <path d="M16 7l7 3v5c0 5-3 8.5-7 10-4-1.5-7-5-7-10v-5z" fill="#1b1840" />
        <path d="M13 16l2.2 2.2L19.5 14" stroke="#e9e8ff" strokeWidth="2" fill="none" strokeLinecap="round" />
      </svg>
      <div>
        Admin Portal
        {sub && <div className="text-xs font-semibold text-chrome-mute">{sub}</div>}
      </div>
    </div>
  );
}

// Shared shell for the signed-in admin screens: sidebar nav, profile box, toast.
export default function AdminLayout({ active, children }) {
  const { me, can, logout, toast } = useAdmin();
  const navigate = useNavigate();

  const items = [
    { key: "users", label: "Users", to: "/admin/dashboard", state: { view: "users" }, d: "M4 20c0-4 3.6-6 8-6s8 2 8 6M12 11a4 4 0 100-8 4 4 0 000 8z" },
    ...(can("admin.view")
      ? [{ key: "admins", label: "Admins", to: "/admin/staff", d: "M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z" }]
      : []),
    { key: "profile", label: "My profile", to: "/admin/dashboard", state: { view: "profile" }, d: "M5 21v-1a7 7 0 0114 0v1M12 12a4.5 4.5 0 100-9 4.5 4.5 0 000 9z" },
  ];

  const signOut = () => {
    logout();
    navigate("/admin", { replace: true });
  };

  return (
    <div className="theme-admin flex min-h-screen flex-col bg-page text-ink md:flex-row">
      <aside className="flex w-full shrink-0 flex-col gap-5 bg-chrome p-5 text-chrome-ink md:sticky md:top-0 md:h-screen md:w-[248px]">
        <AdminLogo sub={ROLE_LABEL[me.role]} />

        <nav aria-label="Main" className="grid gap-1">
          {items.map((it) => (
            <button
              key={it.key}
              aria-current={active === it.key ? "page" : undefined}
              onClick={() => navigate(it.to, it.state ? { state: it.state } : undefined)}
              className={`flex min-h-11 items-center gap-2.5 rounded-[10px] px-3 text-left font-bold transition ${
                active === it.key
                  ? "bg-white/15 text-white shadow-[inset_3px_0_0_#8b8cf8]"
                  : "text-chrome-mute hover:bg-white/10 hover:text-chrome-ink"
              }`}
            >
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d={it.d} />
              </svg>
              {it.label}
            </button>
          ))}
        </nav>

        <div className="mt-auto grid gap-2.5 rounded-xl bg-white/5 p-3">
          <div>
            <b className="block">{me.name}</b>
            <span className="text-xs text-chrome-mute">{me.email}</span>
          </div>
          <button onClick={signOut} className={btnOutline}>
            Sign out
          </button>
        </div>
      </aside>

      <main className="grid min-w-0 flex-1 content-start gap-5 p-6 md:p-9">
        {children}
        <p className="m-0 text-xs text-mute">Sample data, kept in memory for this demo. Reloading resets it.</p>
      </main>

      {toast && (
        <div
          key={toast.id}
          role="status"
          className="fixed bottom-5 left-1/2 z-20 max-w-[calc(100%-32px)] -translate-x-1/2 rounded-xl bg-ink px-4 py-3 text-sm font-bold text-page animate-fade-up"
        >
          {toast.m}
        </div>
      )}
    </div>
  );
}
