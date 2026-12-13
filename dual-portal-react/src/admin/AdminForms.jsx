import { useEffect, useState } from "react";
import { inr } from "./AdminContext.jsx";
import { errorMessage } from "./adminApi.js";
import { validateAmount, validatePerson } from "./adminValidation.js";

export const inputCls =
  "h-11 rounded-[10px] border border-line bg-sunk px-3 text-base font-medium outline-none transition focus:border-acc focus:bg-card focus:ring-4 focus:ring-acc-soft";

// Base classes carry no colors. Each variant adds its own background, border and text color,
// so no two background utilities compete on the same element.
const btnBase =
  "inline-flex min-h-10 items-center justify-center gap-1.5 rounded-[10px] border px-3.5 text-sm font-bold transition active:scale-95";
const btnSmBase =
  "inline-flex min-h-9 items-center rounded-[10px] border px-2.5 text-[13px] font-bold transition active:scale-95";

export const btn = `${btnBase} border-line bg-card hover:bg-sunk`;
export const btnPri = `${btnBase} border-acc bg-acc text-on-acc hover:brightness-110`;
export const btnDanger = `${btnBase} border-bad bg-bad text-white hover:brightness-110`;
export const btnOutline = `${btnBase} border-white/20 bg-transparent text-chrome-ink hover:bg-white/10`;
export const btnSm = `${btnSmBase} border-line bg-card hover:bg-sunk`;
export const btnSmPri = `${btnSmBase} border-acc bg-acc text-on-acc hover:brightness-110`;
export const btnGhost =
  "inline-flex min-h-9 items-center rounded-[10px] border border-transparent px-2.5 text-[13px] font-bold transition hover:bg-acc-soft active:scale-95";

export function Modal({ title, onClose, children }) {
  useEffect(() => {
    const onKey = (e) => e.key === "Escape" && onClose();
    addEventListener("keydown", onKey);
    return () => removeEventListener("keydown", onKey);
  }, [onClose]);

  return (
    <div
      className="fixed inset-0 z-10 grid place-items-center bg-[#0b0a1a99] p-4"
      onMouseDown={(e) => e.target === e.currentTarget && onClose()}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className="grid max-h-[90vh] w-[min(520px,100%)] gap-4 overflow-auto rounded-2xl border border-line bg-card p-6"
      >
        <h2 className="text-xl font-extrabold">{title}</h2>
        {children}
      </div>
    </div>
  );
}

// Validates before onSave runs. onSave is async; a server error is shown on the form.
export function PersonForm({ initial, withAmount = false, note, submitLabel, onSave, onCancel }) {
  const [f, setF] = useState(initial);
  const [errs, setErrs] = useState({});
  const [serverErr, setServerErr] = useState("");
  const [busy, setBusy] = useState(false);

  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });

  const submit = async (e) => {
    e.preventDefault();
    const found = validatePerson(f);
    if (withAmount && f.amount !== "") {
      const amountErr = validateAmount(f.amount, { allowZero: true });
      if (amountErr) found.amount = amountErr;
    }
    setErrs(found);
    setServerErr("");
    if (Object.keys(found).length) return;

    setBusy(true);
    try {
      await onSave(f);
    } catch (err) {
      setServerErr(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  const field = (k, label, type = "text", wide = false) => (
    <label className={`grid gap-1.5 text-[13px] font-bold ${wide ? "sm:col-span-2" : ""}`}>
      {label}
      <input type={type} value={f[k]} onChange={set(k)} className={inputCls} />
      {errs[k] && <span className="text-xs font-semibold text-bad">{errs[k]}</span>}
    </label>
  );

  return (
    <form onSubmit={submit} noValidate className="grid gap-4">
      {serverErr && <div role="alert" className="rounded-[10px] bg-bad-soft px-3.5 py-2.5 text-sm font-semibold text-bad">{serverErr}</div>}
      <div className="grid gap-3.5 sm:grid-cols-2">
        {field("name", "Name", "text", true)}
        {field("city", "City")}
        {field("mobile", "Mobile", "tel")}
        {field("email", "Email", "email", true)}
        {withAmount && field("amount", "Opening amount (₹)", "text", true)}
      </div>
      {note && <p className="m-0 text-xs text-mute">{note}</p>}
      <div className="flex flex-wrap justify-end gap-2">
        {onCancel && <button type="button" className={btn} onClick={onCancel}>Cancel</button>}
        <button className={btnPri} disabled={busy}>{submitLabel}</button>
      </div>
    </form>
  );
}

export function AmountForm({ user, onSave, onCancel }) {
  const [v, setV] = useState("");
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  const n = Number(v);
  const ok = v !== "" && validateAmount(v) === null;

  const submit = async (e) => {
    e.preventDefault();
    const problem = validateAmount(v);
    if (problem) {
      setErr(problem);
      return;
    }
    setErr("");
    setBusy(true);
    try {
      await onSave(n);
    } catch (x) {
      setErr(errorMessage(x));
    } finally {
      setBusy(false);
    }
  };

  return (
    <form onSubmit={submit} className="grid gap-4">
      {err && <div role="alert" className="rounded-[10px] bg-bad-soft px-3.5 py-2.5 text-sm font-semibold text-bad">{err}</div>}
      <label className="grid gap-1.5 text-[13px] font-bold">
        Amount to add (₹)
        <input autoFocus inputMode="decimal" value={v} onChange={(e) => setV(e.target.value)} placeholder="e.g. 2500" className={inputCls} />
      </label>
      <div className="flex flex-wrap gap-2">
        {[500, 1000, 5000, 10000].map((x) => (
          <button key={x} type="button" className={btnSm} onClick={() => setV(String(x))}>+{inr(x)}</button>
        ))}
      </div>
      <div className="grid grid-cols-[1fr_auto] gap-x-4 gap-y-1.5 rounded-xl bg-sunk p-3.5 font-mono text-sm">
        <span className="text-mute">Current balance</span><span>{inr(user.amount)}</span>
        <span className="text-mute">Adding</span><span>+ {inr(ok ? n : 0)}</span>
        <span className="border-t border-line pt-2 text-lg font-semibold text-acc">New balance</span>
        <span className="border-t border-line pt-2 text-lg font-semibold text-acc">{inr(user.amount + (ok ? n : 0))}</span>
      </div>
      <div className="flex flex-wrap justify-end gap-2">
        <button type="button" className={btn} onClick={onCancel}>Cancel</button>
        <button className={`${btnPri} ${ok ? "" : "opacity-50"}`} disabled={!ok || busy}>Add to balance</button>
      </div>
    </form>
  );
}
