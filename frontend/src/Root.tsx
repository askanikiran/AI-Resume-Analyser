import { lazy, Suspense } from "react";
import { MotionConfig } from "motion/react";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import { Toaster } from "sonner";
import { useTheme } from "./context/useTheme";
import { AuthProvider } from "./context/AuthContext";

const App = lazy(() => import("./App"));
const AuthActionPage = lazy(() => import("./pages/AuthActionPage"));

function Root() {
  const { theme } = useTheme();
  return (
    <MotionConfig reducedMotion="user">
      <BrowserRouter>
        <AuthProvider>
          <Suspense fallback={<p role="status">Loading ResumeAI…</p>}>
            <Routes>
              <Route path="/verify-email" element={<AuthActionPage />} />
              <Route path="/reset-password" element={<AuthActionPage />} />
              <Route path="*" element={<App />} />
            </Routes>
          </Suspense>
        </AuthProvider>
        <Toaster
          theme={theme}
          position="bottom-right"
          toastOptions={{
            style: {
              borderRadius: "16px",
              fontFamily: "var(--font)",
            },
          }}
        />
      </BrowserRouter>
    </MotionConfig>
  );
}

export default Root;
