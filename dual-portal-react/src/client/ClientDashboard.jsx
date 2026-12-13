import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router";
import Logo from "./Logo.jsx";
import { clearClientSession, clientApi, errorMessage, getClientToken, setClientNotice } from "./clientApi.js";
import { connectClientSocket } from "./clientSocket.js";

const inr = (n) =>
  new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 2 }).format(n);
const stamp = () =>
  new Date().toLocaleString("en-IN", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });
const when = (iso) =>
  new Date(iso).toLocaleString("en-IN", { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" });

// A credit that arrives live is highlighted with "Just now" for this long.
const FRESH_MS = 60_000;

const btnSecondary =
  "min-h-9 rounded-[10px] border border-white/35 px-3 text-[13px] font-bold transition hover:bg-white/10 active:scale-95";

export default function ClientDashboard() {
  const navigate = useNavigate();
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [updated, setUpdated] = useState("");
  const [bump, setBump] = useState(0);
  const [credits, setCredits] = useState([]); // full history from the API, newest first
  const [fresh, setFresh] = useState(() => new Set()); // ids that arrived live and are still "Just now"
  const [toast, setToast] = useState(null);
  // Socket handlers read the latest values from refs, not from stale closures.
  const userRef = useRef(null);
  const knownIds = useRef(new Set()); // credit ids already on screen
  const timers = useRef([]);

  const applyUser = (next) => {
    userRef.current = next;
    setUser(next);
  };

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 2800);
    return () => clearTimeout(t);
  }, [toast]);

  useEffect(() => {
    const token = getClientToken();
    if (!token) {
      navigate("/", { replace: true });
      return;
    }

    let stopped = false;
    let socket = null;

    // Forced logout: stop the socket, clear the session, show the reason on the login page.
    const leave = (reason) => {
      if (stopped) return;
      stopped = true;
      socket?.disconnect();
      clearClientSession();
      setClientNotice(reason);
      navigate("/", { replace: true });
    };

    // Re-reads history after a live event. Credits not seen before are marked "Just now".
    const refreshCredits = async () => {
      const rows = await clientApi.credits();
      if (stopped) return [];
      const newRows = rows.filter((r) => !knownIds.current.has(r.id));
      newRows.forEach((r) => knownIds.current.add(r.id));
      if (newRows.length) {
        setFresh((prev) => new Set([...prev, ...newRows.map((r) => r.id)]));
        newRows.forEach((r) => {
          const t = setTimeout(() => {
            setFresh((prev) => {
              const next = new Set(prev);
              next.delete(r.id);
              return next;
            });
          }, FRESH_MS);
          timers.current.push(t);
        });
      }
      setCredits(rows);
      return newRows;
    };

    Promise.all([clientApi.me(), clientApi.credits()])
      .then(([profile, history]) => {
        if (stopped) return;
        history.forEach((r) => knownIds.current.add(r.id));
        applyUser(profile);
        setCredits(history);
        setUpdated(stamp());
        setLoading(false);

        socket = connectClientSocket(token);
        socket.on("balance_updated", async ({ amount }) => {
          applyUser({ ...userRef.current, amount });
          setUpdated(stamp());
          setBump((k) => k + 1);
          try {
            const newRows = await refreshCredits();
            if (newRows.length) {
              setToast({ text: `${inr(newRows[0].amount)} added to your balance`, id: Date.now() });
            }
          } catch {
            // The balance is already updated; the history reloads on the next visit.
          }
        });
        socket.on("account_locked", () =>
          leave("Your account was locked by an administrator. Please contact support.")
        );
        socket.on("connect_error", (err) => {
          if (err.message === "Account is locked") {
            leave("Your account is locked. Please contact support.");
          } else if (err.message === "Unauthorized") {
            leave("Your session has ended. Please sign in again.");
          }
        });
      })
      .catch((err) => {
        if (stopped) return;
        setLoading(false);
        setError(errorMessage(err));
      });

    return () => {
      stopped = true;
      socket?.disconnect();
      timers.current.forEach(clearTimeout);
      timers.current = [];
    };
  }, [navigate]);

  const signOut = () => {
    clearClientSession();
    navigate("/", { replace: true });
  };

  if (loading) return <p className="p-10 font-bold">Loading your account…</p>;

  if (!user) {
    return (
      <div className="grid min-h-screen place-items-center p-6">
        <div className="grid max-w-md gap-4 rounded-2xl border border-line bg-card p-6">
          <div role="alert" className="rounded-[10px] bg-bad-soft px-3.5 py-3 text-sm font-semibold text-bad">
            {error || "We couldn't load your account."}
          </div>
          <button onClick={signOut} className="min-h-11 rounded-[10px] border border-line px-4 font-bold">
            Back to sign in
          </button>
        </div>
      </div>
    );
  }

  const first = user.name.split(" ")[0];

  return (
    <>
      <div className="bg-chrome text-chrome-ink">
        <div className="mx-auto flex max-w-[1080px] flex-wrap items-center gap-3.5 px-4 py-3.5 sm:px-8">
          <Logo />
          <div className="ml-auto flex items-center gap-3">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-2.5 py-0.5 text-xs font-bold">
              <i className="size-[7px] animate-pulse rounded-full bg-current" />
              Live
            </span>
            <button onClick={signOut} className={btnSecondary}>Sign out</button>
          </div>
        </div>

        <section className="mx-auto max-w-[1080px] px-4 pt-7 pb-24 sm:px-8">
          <div className="text-lg font-bold opacity-90 animate-fade-up">Hi, {first}</div>
          <div className="mt-6 text-sm font-bold opacity-80">Available balance</div>
          <div
            key={bump}
            aria-live="polite"
            className={`mt-1.5 font-mono text-5xl font-semibold tracking-tight sm:text-7xl ${bump ? "animate-bump" : "animate-fade-up"}`}
          >
            {inr(user.amount)}
          </div>
          <div className="mt-3 text-[13px] opacity-85">Updated {updated}</div>
        </section>
      </div>

      <main className="mx-auto -mt-16 mb-10 grid max-w-[1080px] grid-cols-1 gap-4 px-4 sm:px-8 md:grid-cols-2">
        <section className="rounded-2xl border border-line bg-card p-[22px] animate-fade-up">
          <h2 className="mb-3.5 text-lg font-extrabold">My details</h2>
          <dl>
            {[
              ["Name", user.name],
              ["City", user.city],
              ["Email", user.email],
              ["Mobile", user.mobile],
            ].map(([label, value]) => (
              <div key={label} className="grid grid-cols-[7em_1fr] gap-3 border-t border-line py-3 first:border-t-0">
                <dt className="text-sm font-bold text-mute">{label}</dt>
                <dd className="font-bold break-words">{value}</dd>
              </div>
            ))}
          </dl>
          <p className="mt-3 text-[13px] text-mute">
            Need to change something? Contact support and an administrator will update it.
          </p>
        </section>

        <section className="rounded-2xl border border-line bg-card p-[22px] animate-fade-up">
          <h2 className="mb-3.5 text-lg font-extrabold">Credit history</h2>
          {credits.length ? (
            <ul>
              {credits.map((c) => {
                const isNew = fresh.has(c.id);
                return (
                  <li
                    key={c.id}
                    className={`-mx-2 flex justify-between gap-3 rounded-lg border-t border-line px-2 py-3 first:border-t-0 ${
                      isNew ? "animate-row bg-acc-soft" : ""
                    }`}
                  >
                    <span className={isNew ? "" : "text-mute"}>
                      <span className="flex flex-wrap items-center gap-2 font-bold">
                        Amount added
                        {isNew && (
                          <span className="rounded-full bg-acc px-2 py-0.5 text-[11px] font-extrabold text-on-acc">
                            Just now
                          </span>
                        )}
                      </span>
                      <span className="block text-[13px] text-mute">{when(c.created_at)}</span>
                    </span>
                    <span className={`font-mono font-semibold whitespace-nowrap ${isNew ? "text-ok" : "text-mute"}`}>
                      + {inr(c.amount)}
                    </span>
                  </li>
                );
              })}
            </ul>
          ) : (
            <p className="m-0 text-mute">No credits yet. They'll appear here as soon as they're added.</p>
          )}
        </section>
      </main>

      {toast && (
        <div
          key={toast.id}
          role="status"
          className="fixed bottom-5 left-1/2 max-w-[calc(100%-32px)] -translate-x-1/2 rounded-xl bg-ink px-4 py-3 text-sm font-bold text-page animate-fade-up"
        >
          {toast.text}
        </div>
      )}
    </>
  );
}
