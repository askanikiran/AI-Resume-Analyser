import { ThemeContext, type Theme } from "./useTheme";
import {
  useEffect,
  useState,
  useRef,
} from "react";

import type { ReactNode } from "react";
import { flushSync } from "react-dom";
import { THEME_DURATION } from "../utils/animation";

function getInitialTheme(): Theme {
  try {
    const saved = localStorage.getItem("resumeai-theme");

    if (saved === "light" || saved === "dark") {
      return saved;
    }
  } catch {
    // Storage may be unavailable.
  }

  return window.matchMedia("(prefers-color-scheme: dark)").matches
    ? "dark"
    : "light";
}

function ThemeProvider({ children }: { children: ReactNode }) {
  const [theme, setTheme] = useState<Theme>(getInitialTheme);
  const transitioning = useRef(false);

  useEffect(() => {
    document.documentElement.dataset.theme = theme;

    try {
      localStorage.setItem("resumeai-theme", theme);
    } catch {
      // Theme still works without persistent storage.
    }
  }, [theme]);

  async function toggleTheme() {
    if (transitioning.current) return;

    const nextTheme: Theme =
      theme === "light" ? "dark" : "light";

    const updateTheme = () => {
      flushSync(() => {
        setTheme(nextTheme);
        document.documentElement.dataset.theme = nextTheme;
      });
    };

    const reducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;

    if (!document.startViewTransition || reducedMotion) {
      updateTheme();
      return;
    }

    transitioning.current = true;

    try {
      const transition =
        document.startViewTransition(updateTheme);

      await transition.ready;

      document.documentElement.animate(
        {
          clipPath: [
            "polygon(0 0, 0 0, 0 0, 0 0)",
            "polygon(0 0, 100% 0, 100% 100%, 0 100%)",
          ],
        },
        {
          duration: THEME_DURATION,
          easing: "cubic-bezier(0.22, 1, 0.36, 1)",
          pseudoElement: "::view-transition-new(root)",
        }
      );

      await transition.finished;
    } catch {
      updateTheme();
    } finally {
      transitioning.current = false;
    }
  }

  return (
    <ThemeContext.Provider value={{ theme, toggleTheme }}>
      {children}
    </ThemeContext.Provider>
  );
}

export { ThemeProvider };
