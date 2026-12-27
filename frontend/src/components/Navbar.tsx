import { useEffect, useRef, useState } from "react";
import { Menu, X, Home, FileText, Info, LogIn } from "lucide-react";
import { motion, AnimatePresence } from "motion/react";

import ThemeToggle from "./ThemeToggle";
import Button from "./Button";

interface NavbarProps {
  onSignIn: () => void;
}

const links = [
  {label:"About",href:"/about",icon:Info},
  {label:"Help & FAQs",href:"/faq",icon:FileText},
  { label: "Home", href: "#home", icon: Home },
  { label: "How it works", href: "#how-it-works", icon: Info },
  { label: "Sample report", href: "#sample-report", icon: FileText },
];

function Navbar({ onSignIn }: NavbarProps) {
  const [open, setOpen] = useState(false);
  const menuRef = useRef<HTMLButtonElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;

    const trigger = menuRef.current;
    closeRef.current?.focus();

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    function handleKey(event: KeyboardEvent) {
      if (event.key === "Escape") setOpen(false);

      if (event.key === "Tab") {
        const items = document.querySelectorAll<HTMLElement>(
          ".navigation-drawer button, .navigation-drawer a"
        );

        const first = items[0];
        const last = items[items.length - 1];

        if (event.shiftKey && document.activeElement === first) {
          event.preventDefault();
          last?.focus();
        } else if (!event.shiftKey && document.activeElement === last) {
          event.preventDefault();
          first?.focus();
        }
      }
    }

    document.addEventListener("keydown", handleKey);

    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener("keydown", handleKey);
      if (trigger?.isConnected) trigger.focus();
    };
  }, [open]);

  return (
    <>
      <header className="navbar">
        <div className="navbar-inner container">
          <div className="navbar-left">
            <button
              ref={menuRef}
              className="icon-button"
              aria-label="Open navigation"
              aria-expanded={open}
              onClick={() => setOpen(true)}
            >
              <Menu size={24} strokeWidth={1.7} />
            </button>

            <a href="#home" className="wordmark">
              resumeai<span>.</span>
            </a>
          </div>

          <div className="navbar-right">
            <ThemeToggle />

            <Button onClick={onSignIn}>
              Sign in
            </Button>
          </div>
        </div>
      </header>

      <AnimatePresence>
        {open && (
          <>
            <motion.div
              className="drawer-overlay"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setOpen(false)}
            />

            <motion.aside
              className="navigation-drawer"
              role="dialog"
              aria-modal="true"
              aria-label="Navigation"
              initial={{ x: "-100%" }}
              animate={{ x: 0 }}
              exit={{ x: "-100%" }}
              transition={{
                duration: 0.55,
                ease: [0.22, 1, 0.36, 1],
              }}
            >
              <div className="drawer-header">
                <a
                  href="#home"
                  className="wordmark"
                  onClick={() => setOpen(false)}
                >
                  resumeai<span>.</span>
                </a>

                <button
                  ref={closeRef}
                  className="icon-button"
                  aria-label="Close navigation"
                  onClick={() => setOpen(false)}
                >
                  <X size={22} strokeWidth={1.7} />
                </button>
              </div>

              <nav className="drawer-links">
                {links.map(({ label, href, icon: Icon }) => (
                  <a
                    key={label}
                    href={href}
                    onClick={() => setOpen(false)}
                  >
                    <Icon size={21} strokeWidth={1.7} />
                    {label}
                  </a>
                ))}
              </nav>

              <div className="drawer-bottom">
                <Button
                  variant="secondary"
                  onClick={() => {
                    setOpen(false);
                    onSignIn();
                  }}
                >
                  <LogIn size={19} strokeWidth={1.7} />
                  Sign in
                </Button>
              </div>
            </motion.aside>
          </>
        )}
      </AnimatePresence>
    </>
  );
}

export default Navbar;