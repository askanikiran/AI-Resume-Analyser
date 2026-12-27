import { useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowRight,
  Check,
  ShieldCheck,
  Settings,
  LogOut,
  Sun,
  Moon,
  KeyRound,
  LockKeyhole,
  FileText,
  UserRound,
} from "lucide-react";
import { toast } from "sonner";
import { useAuth } from "../context/authContextValue";
import { useTheme } from "../context/useTheme";
import api, { getApiError } from "../services/api";
import { forgotPassword } from "../services/authService";
import "../styles/account.css";

function Profile() {
  const { user, refreshSession } = useAuth();
  const [name, setName] = useState(user?.name ?? ""),
    [role, setRole] = useState(user?.targetRole ?? ""),
    [busy, setBusy] = useState(false);
  if (!user) return null;
  const changed =
    name.trim() !== user.name || role.trim() !== (user.targetRole ?? "");
  async function save() {
    if (busy || !changed) return;
    setBusy(true);
    try {
      await api.post("/auth/profile", {
        name: name.trim(),
        targetRole: role.trim(),
      });
      toast.success("Profile updated");
      await refreshSession();
    } catch (e) {
      toast.error(getApiError(e));
    } finally {
      setBusy(false);
    }
  }
  return (
    <section className="account-page">
      <header>
        <h1>My profile</h1>
        <Link className="ctl" to="/settings">
          <Settings />
          Settings
        </Link>
      </header>
      <article className="tile account-identity">
        <div className="account-avatar">
          {user.name
            .trim()
            .split(/\s+/)
            .slice(0, 2)
            .map((v) => v[0]?.toUpperCase())
            .join("")}
        </div>
        <div>
          <h2>{user.name}</h2>
          <p>{user.email}</p>
        </div>
        {user.emailVerified && (
          <span className="account-status">
            <ShieldCheck />
            Verified
          </span>
        )}
      </article>
      <article className="tile account-panel">
        <h2>
          <UserRound />
          Personal information
        </h2>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            void save();
          }}
        >
          <div className="account-fields">
            <label>
              Full name
              <input
                autoComplete="name"
                value={name}
                minLength={2}
                maxLength={80}
                required
                onChange={(e) => setName(e.target.value)}
              />
            </label>
            <label>
              Email address
              <input type="email" readOnly value={user.email} />
              <small>Your verified sign-in address.</small>
            </label>
            <label>
              Target job role
              <input
                value={role}
                maxLength={100}
                placeholder="e.g. Software Developer"
                onChange={(e) => setRole(e.target.value)}
              />
            </label>
          </div>
          <div className="account-save">
            <button
              className="ctl primary"
              disabled={busy || !changed || name.trim().length < 2}
            >
              <Check />
              {busy ? "Saving…" : "Save changes"}
            </button>
          </div>
        </form>
      </article>
      <Link to="/reports" className="tile account-link">
        <FileText />
        <span>
          My reports<small>Manage your analyses and versions</small>
        </span>
        <ArrowRight />
      </Link>
    </section>
  );
}

function AccountSettings({
  signOut,
  busyLogout,
}: {
  signOut: () => Promise<void>;
  busyLogout: boolean;
}) {
  const { user } = useAuth(),
    { theme, toggleTheme } = useTheme();
  const [sending, setSending] = useState(false),
    [sent, setSent] = useState(false);
  async function reset() {
    if (!user || sending) return;
    setSending(true);
    try {
      await forgotPassword(user.email);
      setSent(true);
      toast.success("Check your inbox for a password reset link.");
    } catch (e) {
      toast.error(getApiError(e));
    } finally {
      setSending(false);
    }
  }
  return (
    <section className="account-page">
      <header>
        <h1>Settings</h1>
        <Link to="/profile" className="ctl">
          <UserRound />
          Profile
        </Link>
      </header>
      <article className="tile account-panel">
        <h2>Appearance</h2>
        <p>Choose a theme for this device.</p>
        <div className="theme-options">
          {(["light", "dark"] as const).map((v) => (
            <button
              key={v}
              className={"theme-option " + (theme === v ? "selected" : "")}
              aria-pressed={theme === v}
              onClick={() => {
                if (theme !== v) void toggleTheme();
              }}
            >
              <div className={"theme-mini " + v}>
                <i />
                <div>
                  <b />
                  <span />
                  <span />
                </div>
              </div>
              <span>
                {v === "light" ? <Sun /> : <Moon />}
                {v === "light" ? "Light" : "Dark"}
                {theme === v && <Check />}
              </span>
            </button>
          ))}
        </div>
      </article>
      <article className="tile account-panel">
        <h2>Security</h2>
        <div className="account-action">
          <KeyRound />
          <div>
            <b>Password reset</b>
            <p>
              {sent
                ? "A reset link was requested. Check your inbox."
                : "Request a link to update your password."}
            </p>
          </div>
          <button
            className="ctl"
            disabled={sending || sent}
            onClick={() => void reset()}
          >
            {sending ? "Sending…" : sent ? "Link requested" : "Send reset link"}
          </button>
        </div>
        <div className="account-action">
          <LogOut />
          <div>
            <b>Sign out</b>
            <p>End this device's session.</p>
          </div>
          <button
            className="ctl"
            disabled={busyLogout}
            onClick={() => void signOut()}
          >
            Sign out
          </button>
        </div>
      </article>
      <article className="tile account-panel">
        <h2>Privacy</h2>
        <div className="account-action">
          <LockKeyhole />
          <div>
            <b>Saved information</b>
            <p>Delete reports and their drafts in My reports.</p>
          </div>
          <Link to="/reports" className="ctl">
            Manage reports <ArrowRight />
          </Link>
        </div>
      </article>
    </section>
  );
}
export { Profile, AccountSettings };
