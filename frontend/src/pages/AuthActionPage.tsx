import Button from "../components/Button";
import { useState } from "react";
import type { FormEvent } from "react";
import { resetPassword, verifyEmail } from "../services/authService";
import { getApiError } from "../services/api";
import ThemeToggle from "../components/ThemeToggle";
import "../styles/auth.css";

function AuthActionPage() {
    const isReset = window.location.pathname === "/reset-password";
    const [token] = useState(() => window.location.hash.slice(1));
    const [password, setPassword] = useState("");
    const [confirmation, setConfirmation] = useState("");
    const [busy, setBusy] = useState(false);
    const validLink = /^[a-f0-9]{64}$/.test(token);
    const [done, setDone] = useState(() =>
        !token && window.history.state?.completedAction === window.location.pathname
    );
    const [message, setMessage] = useState("");
    const [error, setError] = useState("");
    async function handleSubmit(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        if (busy || done || !validLink) return;
        if (isReset && (password.length < 12 || new TextEncoder().encode(password).length > 72)) { setError("Use at least 12 characters and at most 72 UTF-8 bytes."); return; }
        if (isReset && password !== confirmation) { setError("Passwords do not match."); return; }
        setError(""); setBusy(true);
        try {
            const response = isReset
                ? await resetPassword(token, password)
                : await verifyEmail(token);
            setMessage(response.message ?? "Done. Please sign in.");
            setDone(true);
            setPassword("");
            setConfirmation("");
            // Keep only a display flag on this history entry. Remove the token.
            const path = window.location.pathname;
            window.history.replaceState(
                { ...window.history.state, completedAction: path }, "", path
            );
        } catch (err) {
            setError(getApiError(err));
        } finally {
            setBusy(false);
        }
    }
    return (
        <main className="auth-page">
            <header className="auth-page-header"><a className="auth-back" href="/">Back to home</a><ThemeToggle /></header>
            <section className="auth-panel" aria-labelledby="action-heading">
                <a className="wordmark" href="/">resumeai<span>.</span></a>
                {done ? (
                    <>
                        <h1 id="action-heading">{isReset ? "Password updated" : "Email verified"}</h1>
                        <p className="auth-notice" role="status">{message || "You can now sign in."}</p>
                        <a href="/">Return to sign in</a>
                    </>
                ) : !validLink ? (
                    <>
                        <h1 id="action-heading">Invalid or missing link</h1>
                        <p className="auth-error" role="alert">Open the complete link from your email or request a new one.</p>
                        <a href="/">Return home</a>
                    </>
                ) : (
                    <>
                    <h1 id="action-heading">{isReset ? "Reset your password" : "Verify your email"}</h1>
                    <p className="auth-intro">{isReset ? "Choose a new password." : "Confirm your email address to sign in."}</p>
                    {error && <p className="auth-error" role="alert">{error}</p>}
                    <form className="auth-form" onSubmit={handleSubmit}>
                    <div style={{ display: isReset ? undefined : "none" }}>
                        <label htmlFor="new-password">New password</label>
                        <input id="new-password" type="password" autoComplete="new-password" value={password} onChange={(event) => setPassword(event.target.value)} required={isReset} disabled={busy || !isReset} minLength={12} />
                        <label htmlFor="confirm-password">Confirm password</label>
                        <input id="confirm-password" type="password" autoComplete="new-password" value={confirmation} onChange={(event) => setConfirmation(event.target.value)} required={isReset} disabled={busy || !isReset} />
                    </div>
                    <Button type="submit" loading={busy} disabled={busy}>{isReset ? "Reset password" : "Verify email"}</Button>
                    </form>
                    </>
                )}
            </section>
        </main>

    );
}
export default AuthActionPage;