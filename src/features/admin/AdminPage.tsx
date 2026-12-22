import { useEffect, useState } from "react";
import { httpsCallable } from "firebase/functions";

import { useAuth } from "../../app/AuthContext";
import { firebaseFunctions } from "../../lib/firebase";
import { Button } from "../../ui/Button";
import { Panel } from "../../ui/Panel";

export function AdminPage() {
  const { user, configured } = useAuth();
  const [checking, setChecking] = useState(true);
  const [isAdmin, setIsAdmin] = useState(false);
  const [targetUid, setTargetUid] = useState("");
  const [reason, setReason] = useState("");
  const [enabled, setEnabled] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    void user?.getIdTokenResult().then((token) => {
      if (active) setIsAdmin(token.claims.admin === true);
    }).catch(() => {
      if (active) setIsAdmin(false);
    }).finally(() => {
      if (active) setChecking(false);
    });
    if (!user) setChecking(false);
    return () => { active = false; };
  }, [user]);

  const submit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!firebaseFunctions) return;
    setBusy(true);
    setMessage("");
    setError("");
    try {
      const updateAccount = httpsCallable(firebaseFunctions, "setAccountAccess");
      await updateAccount({ targetUid: targetUid.trim(), enabled, reason: reason.trim() });
      setMessage("Account access updated and recorded in the audit log.");
      setTargetUid("");
      setReason("");
    } catch {
      setError("The access change failed. Check the account ID and try again.");
    } finally {
      setBusy(false);
    }
  };

  if (!configured) return <p className="text-sm text-muted">Admin tools appear after Firebase is configured.</p>;
  if (checking) return <p role="status" className="text-sm text-muted">Checking administrator access…</p>;
  if (!isAdmin) return <p role="alert" className="text-sm text-negative">This account does not have administrator access.</p>;

  return (
    <div className="max-w-2xl space-y-6">
      <header>
        <p className="text-[11px] uppercase tracking-[0.18em] text-faint">Administration</p>
        <h1 className="mt-2 font-serif text-3xl text-ink">Account access</h1>
        <p className="mt-2 text-sm leading-6 text-muted">Enable or disable sign-in for one account. This screen does not show financial records.</p>
      </header>
      <Panel title="Update account access" description="Every change stores the administrator, target, action and reason in an audit record.">
        <form className="space-y-4" onSubmit={(event) => void submit(event)}>
          <label className="block text-sm font-medium text-ink">Firebase user ID<input required value={targetUid} onChange={(event) => setTargetUid(event.target.value)} className="mt-1 block h-10 w-full rounded-md border border-line bg-canvas px-3 font-normal" /></label>
          <label className="block text-sm font-medium text-ink">Reason<textarea required minLength={8} maxLength={200} value={reason} onChange={(event) => setReason(event.target.value)} className="mt-1 block min-h-24 w-full rounded-md border border-line bg-canvas px-3 py-2 font-normal" /></label>
          <label className="flex items-center gap-2 text-sm text-ink"><input type="checkbox" checked={enabled} onChange={(event) => setEnabled(event.target.checked)} />Allow this account to sign in</label>
          {message && <p role="status" className="text-sm text-positive">{message}</p>}
          {error && <p role="alert" className="text-sm text-negative">{error}</p>}
          <Button type="submit" variant="primary" disabled={busy}>{busy ? "Saving…" : "Save access change"}</Button>
        </form>
      </Panel>
    </div>
  );
}
