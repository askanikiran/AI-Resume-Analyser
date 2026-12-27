
import type { Transition, Variants } from "motion/react";

const IOS_EASE = [0.22, 1, 0.36, 1] as const;

const IOS_SPRING: Transition = {
  type: "spring",
  stiffness: 300,
  damping: 28,
  mass: 0.8,
};

const BUTTON_SPRING: Transition = {
  type: "spring",
  stiffness: 400,
  damping: 25,
};

const THEME_DURATION = 650;

const PAGE_TRANSITION: Transition = {
  duration: 0.55,
  ease: IOS_EASE,
};

const FADE_UP: Variants = {
  hidden: {
    opacity: 0,
    y: 18,
  },
  visible: {
    opacity: 1,
    y: 0,
  },
};

const STAGGER_CONTAINER: Variants = {
  hidden: {},
  visible: {
    transition: {
      staggerChildren: 0.07,
    },
  },
};

export {
  IOS_EASE,
  IOS_SPRING,
  BUTTON_SPRING,
  THEME_DURATION,
  PAGE_TRANSITION,
  FADE_UP,
  STAGGER_CONTAINER,
};