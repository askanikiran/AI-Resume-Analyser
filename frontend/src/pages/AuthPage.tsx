import { useState } from "react";
import type { FormEvent } from "react";

import { ArrowLeft } from "lucide-react";

import Button from "../components/Button";
import ThemeToggle from "../components/ThemeToggle";

import { useAuth } from "../context/authContextValue";
import { getApiError } from "../services/api";

import {
  forgotPassword,
  resendVerification,
} from "../services/authService";

import "../styles/auth.css";

type AuthMode =
  | "sign-in"
  | "register"
  | "forgot-password"
  | "resend-verification";

interface AuthPageProps {
  initialMode: "sign-in" | "register";
  onBack: () => void;
}

function AuthPage({
  initialMode,
  onBack,
}: AuthPageProps) {
  const { login, register } = useAuth();

  const [mode, setMode] =
    useState<AuthMode>(initialMode);

  const [email, setEmail] = useState("");
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const needsPassword =
    mode === "sign-in" || mode === "register";

  const headings: Record<AuthMode, string> = {
    "sign-in": "Welcome back",
    register: "Create your account",
    "forgot-password": "Reset your password",
    "resend-verification": "Verify your email",
  };

  const descriptions: Record<AuthMode, string> = {
    "sign-in": "Sign in to continue improving your resume.",
    register: "Create an account to save your resume improvements.",
    "forgot-password": "Enter your email to receive a password reset link.",
    "resend-verification": "Request a new email verification link.",
  };

  const buttonLabels: Record<AuthMode, string> = {
    "sign-in": "Sign in",
    register: "Create account",
    "forgot-password": "Send reset link",
    "resend-verification": "Send verification email",
  };

  function switchMode(next: AuthMode): void {
    setMode(next);
    setNotice("");
    setError("");
  }

  async function handleSubmit(
    event: FormEvent<HTMLFormElement>
  ): Promise<void> {
    event.preventDefault();

    if (submitting) return;

    setError("");
    setNotice("");

    const data = new FormData(event.currentTarget);

    const password = String(
      data.get("password") ?? ""
    );

    const name = String(
      data.get("name") ?? ""
    ).trim();

    if (mode === "register") {
      if (password !== data.get("confirmPassword")) {
        setError("Passwords do not match.");
        return;
      }

      if (new TextEncoder().encode(password).length > 72) {
        setError("Password is too long.");
        return;
      }
    }

    setSubmitting(true);

    try {
      if (mode === "sign-in") {
        await login({
          email: email.trim(),
          password,
        });
      } else if (mode === "register") {
        const response = await register({
          name,
          email: email.trim(),
          password,
        });

        setMode("sign-in");

        setNotice(
          response.message ??
          "Check your email to verify your account."
        );
      } else if (mode === "forgot-password") {
        const response = await forgotPassword(
          email.trim()
        );

        setNotice(
          response.message ??
          "Check your email for a reset link."
        );
      } else {
        const response = await resendVerification(
          email.trim()
        );

        setNotice(
          response.message ??
          "Check your email for a verification link."
        );
      }
    } catch (requestError) {
      setError(getApiError(requestError));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <main className="auth-page">
      <header className="auth-page-header">
        <button
          className="auth-back"
          type="button"
          onClick={onBack}
          disabled={submitting}
        >
          <ArrowLeft size={18} />
          Back to home
        </button>

        <ThemeToggle />
      </header>

      <section
        className="auth-panel"
        aria-labelledby="auth-heading"
      >
        <a
          className="wordmark"
          href="#home"
          onClick={(event) => {
            event.preventDefault();
            if (!submitting) onBack();
          }}
        >
          resumeai<span>.</span>
        </a>

        <h1 id="auth-heading">
          {headings[mode]}
        </h1>

        <p className="auth-intro">
          {descriptions[mode]}
        </p>

        <form
          key={mode}
          onSubmit={handleSubmit}
        >
          {mode === "register" && (
            <label>
              Full name

              <input
                name="name"
                autoComplete="name"
                minLength={2}
                maxLength={80}
                disabled={submitting}
                required
              />
            </label>
          )}

          <label>
            Email address

            <input
              name="email"
              type="email"
              autoComplete="email"
              value={email}
              onChange={(event) =>
                setEmail(event.target.value)
              }
              maxLength={254}
              disabled={submitting}
              required
            />
          </label>

          {needsPassword && (
            <label>
              Password

              <input
                name="password"
                type="password"
                autoComplete={
                  mode === "sign-in"
                    ? "current-password"
                    : "new-password"
                }
                minLength={
                  mode === "register" ? 12 : 1
                }
                maxLength={72}
                disabled={submitting}
                required
              />
            </label>
          )}

          {mode === "register" && (
            <label>
              Confirm password

              <input
                name="confirmPassword"
                type="password"
                autoComplete="new-password"
                minLength={12}
                maxLength={72}
                disabled={submitting}
                required
              />
            </label>
          )}

          {error && (
            <p
              className="auth-notice"
              role="alert"
              style={{ color: "var(--danger)" }}
            >
              {error}
            </p>
          )}

          {notice && (
            <p
              className="auth-notice"
              role="status"
            >
              {notice}
            </p>
          )}

          <Button
            type="submit"
            loading={submitting}
            disabled={submitting}
          >
            {buttonLabels[mode]}
          </Button>
        </form>

        {mode === "sign-in" && (
          <>
            <p className="auth-switch">
              <button
                type="button"
                disabled={submitting}
                onClick={() =>
                  switchMode("forgot-password")
                }
              >
                Forgot password?
              </button>
            </p>

            <p className="auth-switch">
              <button
                type="button"
                disabled={submitting}
                onClick={() =>
                  switchMode("resend-verification")
                }
              >
                Resend verification email
              </button>
            </p>
          </>
        )}

        <p className="auth-switch">
          {mode === "sign-in"
            ? "New here? "
            : mode === "register"
              ? "Already have an account? "
              : ""}

          <button
            type="button"
            disabled={submitting}
            onClick={() =>
              switchMode(
                mode === "sign-in"
                  ? "register"
                  : "sign-in"
              )
            }
          >
            {mode === "sign-in"
              ? "Create an account"
              : "Sign in"}
          </button>
        </p>
      </section>
    </main>
  );
}

export default AuthPage;