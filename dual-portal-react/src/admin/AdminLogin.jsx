import { useState } from "react";
import { useNavigate } from "react-router";
import { useAdmin } from "./AdminContext.jsx";
import { AdminLogo } from "./AdminLayout.jsx";
import { btnPri, inputCls } from "./AdminForms.jsx";
import { validateLogin } from "./adminValidation.js";

export default function AdminLogin() {
  const { signIn, errorMessage } = useAdmin();
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [pw, setPw] = useState("");
  const [errors, setErrors] = useState({});
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    const found = validateLogin({ email, password: pw });
    setErrors(found);
    if (Object.keys(found).length) return;

    setErr("");
    setBusy(true);
    try {
      await signIn(email.trim(), pw);
      navigate("/admin/dashboard", { replace: true });
    } catch (error) {
      setErr(errorMessage(error));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="theme-admin grid min-h-screen bg-page text-ink lg:grid-cols-2">
      <aside className="flex flex-col justify-between gap-10 bg-chrome p-12 text-chrome-ink max-lg:hidden">
        <AdminLogo sub="Staff only" />
        <div>
          <h1 className="text-5xl leading-[1.05] font-extrabold tracking-tight">
            Manage every client account from one console.
          </h1>
          <p className="mt-3.5 max-w-[40ch] text-chrome-mute">
            Create users, add to balances, lock accounts. Changes reach the Client App the moment you save.
          </p>
        </div>
        
      </aside>

      <form onSubmit={submit} noValidate className="grid w-[min(420px,100%)] content-center justify-self-center gap-4 p-8">
        <h2 className="text-[26px] font-extrabold">Sign in</h2>
        <p className="m-0 text-mute">Super Admin and Admin accounts only.</p>
        {err && <div role="alert" className="rounded-[10px] bg-bad-soft px-3.5 py-2.5 text-sm font-semibold text-bad">{err}</div>}
        <label className="grid gap-1.5 text-[13px] font-bold">
          Email
          <input type="email" autoComplete="username" value={email} onChange={(e) => setEmail(e.target.value)} className={inputCls} />
          {errors.email && <span className="text-xs font-semibold text-bad">{errors.email}</span>}
        </label>
        <label className="grid gap-1.5 text-[13px] font-bold">
          Password
          <input type="password" autoComplete="current-password" value={pw} onChange={(e) => setPw(e.target.value)} className={inputCls} />
          {errors.password && <span className="text-xs font-semibold text-bad">{errors.password}</span>}
        </label>
        <button className={`${btnPri} min-h-[46px]`} disabled={busy}>Sign in</button>
      </form>
    </div>
  );
}
