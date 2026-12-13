import { useState } from "react";
import { useNavigate } from "react-router";
import Logo from "./Logo.jsx";
import { clearClientNotice, clientApi, errorMessage, getClientNotice, saveClientToken } from "./clientApi.js";
import { validateLogin } from "./clientValidation.js";

const inputClass =
  "h-12 rounded-[10px] border border-line bg-sunk px-3.5 text-base font-medium outline-none transition focus:border-acc focus:bg-card focus:ring-4 focus:ring-acc-soft";

export default function ClientLogin() {
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [errors, setErrors] = useState({});
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  // Shown once after a forced logout (locked account or ended session).
  const notice = getClientNotice();

  const handleLogin = async (e) => {
    e.preventDefault();
    const found = validateLogin({ email, password });
    setErrors(found);
    if (Object.keys(found).length) return;

    clearClientNotice();
    setError("");
    setBusy(true);
    try {
      const token = await clientApi.login(email.trim(), password);
      saveClientToken(token);
      navigate("/dashboard", { replace: true });
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  const shownError = error || notice;

  return (
    <div className="grid min-h-screen grid-rows-[auto_1fr]">
      <header className="bg-chrome px-4 pt-5 pb-30 text-chrome-ink sm:px-12">
        <Logo />
        <h1 className="mt-10 max-w-[16ch] text-4xl font-extrabold tracking-tight animate-fade-up sm:text-5xl">
          Your balance, always up to date.
        </h1>
        <p className="mt-3 max-w-[44ch] opacity-85 animate-fade-up">
          Sign in to see your account. Credits show up the moment they're added.
        </p>
      </header>

      <form
        onSubmit={handleLogin}
        noValidate
        className="mx-auto -mt-20 mb-10 grid w-[min(440px,calc(100%-32px))] content-start gap-4 self-start rounded-2xl border border-line bg-card p-7 animate-fade-up"
      >
        <h2 className="text-2xl font-extrabold">Sign in</h2>
        {shownError && (
          <div role="alert" className="rounded-[10px] bg-bad-soft px-3.5 py-3 text-sm font-semibold text-bad">
            {shownError}
          </div>
        )}
        <label className="grid gap-1.5 text-sm font-bold">
          Email
          <input type="email" autoComplete="username" value={email} onChange={(e) => setEmail(e.target.value)} className={inputClass} />
          {errors.email && <span className="text-xs font-semibold text-bad">{errors.email}</span>}
        </label>
        <label className="grid gap-1.5 text-sm font-bold">
          Password
          <input type="password" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} className={inputClass} />
          {errors.password && <span className="text-xs font-semibold text-bad">{errors.password}</span>}
        </label>
        <button
          disabled={busy}
          className="inline-flex h-[50px] items-center justify-center rounded-[10px] border border-acc bg-acc font-bold text-on-acc transition hover:-translate-y-px hover:brightness-105 active:scale-95"
        >
          Sign in
        </button>
      </form>
    </div>
  );
}
