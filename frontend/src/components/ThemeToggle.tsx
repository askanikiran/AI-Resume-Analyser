
import { Sun, Moon } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useTheme } from "../context/useTheme";
import { IOS_SPRING } from "../utils/animation";

function ThemeToggle() {
  const { theme, toggleTheme } = useTheme();

  return (
    <motion.button
      type="button"
      className="icon-button"
      onClick={toggleTheme}
      whileTap={{ scale: 0.88 }}
      transition={IOS_SPRING}
      aria-label={
        theme === "dark"
          ? "Switch to light mode"
          : "Switch to dark mode"
      }
    >
      <AnimatePresence mode="wait" initial={false}>
        <motion.span
          key={theme}
          initial={{ rotate: -90, scale: 0.5, opacity: 0 }}
          animate={{ rotate: 0, scale: 1, opacity: 1 }}
          exit={{ rotate: 90, scale: 0.5, opacity: 0 }}
          transition={IOS_SPRING}
          style={{ display: "inline-flex" }}
        >
          {theme === "dark" ? (
            <Sun size={22} strokeWidth={1.7} />
          ) : (
            <Moon size={22} strokeWidth={1.7} />
          )}
        </motion.span>
      </AnimatePresence>
    </motion.button>
  );
}

export default ThemeToggle;
