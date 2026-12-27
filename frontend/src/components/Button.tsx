import { motion } from "motion/react";
import type { HTMLMotionProps } from "motion/react";
import type { ReactNode } from "react";
import { LoaderCircle } from "lucide-react";

import { BUTTON_SPRING } from "../utils/animation";

interface ButtonProps extends Omit<HTMLMotionProps<"button">, "children"> {
  children?: ReactNode;
  variant?: "primary" | "secondary" | "danger";
  loading?: boolean;
}

function Button({
  children,
  variant = "primary",
  loading = false,
  disabled = false,
  className = "",
  type = "button",
  ...props
}: ButtonProps) {
  const inactive = disabled || loading;

  return (
    <motion.button
      {...props}
      type={type}
      className={`btn btn-${variant} ${className}`}
      disabled={inactive}
      aria-busy={loading}
      whileHover={inactive ? undefined : { y: -2 }}
      whileTap={inactive ? undefined : { scale: 0.94 }}
      transition={BUTTON_SPRING}
    >
      {loading && (
        <motion.span
          style={{ display: "inline-flex" }}
          animate={{ rotate: 360 }}
          transition={{
            duration: 1,
            repeat: Infinity,
            ease: "linear",
          }}
        >
          <LoaderCircle size={19} strokeWidth={1.7} />
        </motion.span>
      )}

      {children}
    </motion.button>
  );
}

export default Button;