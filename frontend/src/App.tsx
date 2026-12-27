import { Link, useLocation } from "react-router-dom";
import Info from "./pages/Info";
import Workspace from "./pages/Workspace";
import { useRef, useState } from "react";
import { X, ArrowRight } from "lucide-react";
import { toast } from "sonner";

import WorkspacePreview from "./pages/WorkspacePreview";
import AuthPage from "./pages/AuthPage";
import LandingPage from "./pages/LandingPage";

import Navbar from "./components/Navbar";
import Button from "./components/Button";

import { useAuth } from "./context/authContextValue";
import { getApiError } from "./services/api";

import "./styles/landing.css";

type AuthMode = "sign-in" | "register";

function App() {
  const { user, loading, sessionError, logout, refreshSession } = useAuth();

  const { pathname } = useLocation();
  const dialogRef = useRef<HTMLDialogElement>(null);

  const [authMode, setAuthMode] = useState<AuthMode | null>(null);

  const [preview, setPreview] = useState(false);

  const [signingOut, setSigningOut] = useState(false);

  function openAuth(): void {
    dialogRef.current?.showModal();
  }

  function closeAuth(): void {
    dialogRef.current?.close();
  }

  function openAuthPage(mode: AuthMode): void {
    closeAuth();
    setAuthMode(mode);
    window.scrollTo(0, 0);
  }

  async function handleLogout(): Promise<void> {
    setSigningOut(true);

    try {
      await logout();

      setAuthMode(null);
      setPreview(false);

      toast.success("Signed out successfully.");
    } catch (error) {
      toast.error(getApiError(error));
    } finally {
      setSigningOut(false);
    }
  }

  if (loading) {
    return (
      <main
        className="container"
        style={{
          minHeight: "100dvh",
          display: "grid",
          placeItems: "center",
        }}
      >
        <p role="status">Loading ResumeAI...</p>
      </main>
    );
  }

  if (user)
    return (
      <Workspace key={user.id} signOut={handleLogout} busyLogout={signingOut} />
    );
  if (["/about", "/faq"].includes(pathname))
    return (
      <div className="studio">
        <main>
          <Link className="ctl" to="/">
            ← Home
          </Link>
          <Info faq={pathname === "/faq"} />
        </main>
      </div>
    );
  if (preview) {
    return (
      <>
        <header className="container" style={{ paddingTop: "16px" }}>
          <Button variant="secondary" onClick={() => setPreview(false)}>
            Back to home
          </Button>

          <p>Guest workspace preview</p>
        </header>

        <WorkspacePreview />
      </>
    );
  }

  if (authMode) {
    return <AuthPage initialMode={authMode} onBack={() => setAuthMode(null)} />;
  }

  return (
    <>
      <Navbar onSignIn={openAuth} />

      {sessionError && (
        <div className="container" role="alert">
          <p>{sessionError}</p>

          <Button variant="secondary" onClick={() => void refreshSession()}>
            Retry connection
          </Button>
        </div>
      )}

      <LandingPage onAnalyse={openAuth} />
      <footer className="container" style={{ paddingBlock: 32 }}>
        <Link to="/about">About ResumeAI</Link> ·{" "}
        <Link to="/faq">Help & FAQs</Link>
      </footer>

      <dialog
        ref={dialogRef}
        className="auth-dialog"
        aria-labelledby="auth-title"
        onClick={(event) => {
          if (event.target === event.currentTarget) {
            closeAuth();
          }
        }}
      >
        <div className="dialog-header">
          <h2 id="auth-title">Welcome to ResumeAI</h2>

          <button
            className="icon-button"
            aria-label="Close"
            onClick={closeAuth}
          >
            <X size={22} strokeWidth={1.7} />
          </button>
        </div>

        <p>
          Sign in or create a free account to analyse your resume and save your
          improvements.
        </p>

        <Button onClick={() => openAuthPage("sign-in")}>
          Sign in
          <ArrowRight size={19} />
        </Button>

        <Button variant="secondary" onClick={() => openAuthPage("register")}>
          Create free account
        </Button>

        <Button
          variant="secondary"
          onClick={() => {
            closeAuth();
            setPreview(true);
            window.scrollTo(0, 0);
          }}
        >
          Preview workspace
        </Button>
      </dialog>
    </>
  );
}

export default App;
