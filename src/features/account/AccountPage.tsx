import { useState } from "react";
import { Link, Navigate } from "react-router-dom";

import { useAuth } from "../../app/AuthContext";
import { authErrorMessage } from "../../data/authErrors";
import { Button } from "../../ui/Button";
import { Panel } from "../../ui/Panel";

type Mode = "sign-in" | "create" | "reset";

export function AccountPage() {
  const auth = useAuth();
  const [mode, setMode] = useState<Mode>("sign-in");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  if (!auth.configured) return <Navigate to="/" replace />;
  if (auth.loading) return <p role="status" className="p-8 text-sm text-muted">Checking account…</p>;
  if (auth.user?.emailVerified) return <Navigate to="/" replace />;

  const submit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setBusy(true);
    setMessage("");
    setError("");
    try {
      if (mode === "create") {
        await auth.signUp(email, password);
        setMessage("Account created. Open the verification link we sent, then refresh the status here.");
      } else if (mode === "reset") {
        await auth.sendPasswordReset(email);
        setMessage("If an account uses this address, a reset link has been sent.");
      } else {
        await auth.signIn(email, password);
        const verified = await auth.refreshUser();
        if (!verified) {
          setMessage("Check your email for a verification link, then refresh the status here.");
        }
      }
    } catch (cause) {
      setError(authErrorMessage(cause));
    } finally {
      setBusy(false);
    }
  };

  const signInWithGoogle = async () => {
    setBusy(true);
    setMessage("");
    setError("");
    try {
      await auth.signInWithGoogle();
    } catch (cause) {
      setError(authErrorMessage(cause));
    } finally {
      setBusy(false);
    }
  };

  if (auth.user && !auth.user.emailVerified) {
    return (
      <main className="mx-auto max-w-lg px-4 py-16">
        <p className="text-[11px] uppercase tracking-[0.18em] text-faint">MEENPOCKET account</p>
        <h1 className="mt-2 font-serif text-3xl text-ink">Verify your email</h1>
        <Panel title="One more step" description={`We sent a link to ${auth.user.email ?? "your email"}.`}>
          <div className="space-y-3">
            <Button variant="primary" onClick={() => void auth.refreshUser()}>Refresh verification status</Button>
            <Button variant="secondary" onClick={() => void auth.signOutUser()}>Sign out</Button>
          </div>
        </Panel>
      </main>
    );
  }

  const title = mode === "create" ? "Create your account" : mode === "reset" ? "Reset your password" : "Sign in";
  return (
    <main className="mx-auto max-w-lg px-4 py-16">
      <Link to="/" className="text-sm text-muted underline underline-offset-4">MEENPOCKET</Link>
      <h1 className="mt-3 font-serif text-3xl text-ink">{title}</h1>
      <p className="mt-2 text-sm text-muted">Your financial records belong to your account and stay private.</p>
      <form onSubmit={(event) => void submit(event)} className="mt-6 space-y-4 rounded-lg border border-line bg-surface p-5">
        <label className="block text-sm font-medium text-ink">
          Email
          <input required type="email" autoComplete="email" value={email} onChange={(event) => setEmail(event.target.value)} className="mt-1 block h-10 w-full rounded-md border border-line bg-canvas px-3 text-sm" />
        </label>
        {mode !== "reset" && (
          <label className="block text-sm font-medium text-ink">
            Password
            <input required minLength={8} type="password" autoComplete={mode === "create" ? "new-password" : "current-password"} value={password} onChange={(event) => setPassword(event.target.value)} className="mt-1 block h-10 w-full rounded-md border border-line bg-canvas px-3 text-sm" />
          </label>
        )}
        {message && <p role="status" className="text-sm text-positive">{message}</p>}
        {error && <p role="alert" className="text-sm text-negative">{error}</p>}
        <Button type="submit" variant="primary" disabled={busy}>{busy ? "Please wait…" : title}</Button>
        {mode !== "reset" && (
          <>
            <div className="flex items-center gap-3 text-xs text-faint"><span className="h-px flex-1 bg-line" />OR<span className="h-px flex-1 bg-line" /></div>
            <Button type="button" variant="secondary" disabled={busy} onClick={() => void signInWithGoogle()}>
              {busy ? "Please wait…" : "Continue with Google"}
            </Button>
          </>
        )}
      </form>
      <div className="mt-4 flex flex-wrap gap-x-4 gap-y-2 text-sm text-muted">
        <button type="button" className="underline underline-offset-4" onClick={() => { setMode("sign-in"); setMessage(""); }}>Sign in</button>
        <button type="button" className="underline underline-offset-4" onClick={() => { setMode("create"); setMessage(""); }}>Create account</button>
        <button type="button" className="underline underline-offset-4" onClick={() => { setMode("reset"); setMessage(""); }}>Forgot password?</button>
      </div>
    </main>
  );
}
