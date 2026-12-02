import type { Transition, Variants } from 'motion/react';

// Ported from app-template/src/motion.ts
export const spring: Transition = {
  type: 'spring',
  stiffness: 420,
  damping: 34,
  mass: 0.8,
};

export const ease = [0.22, 1, 0.36, 1] as const;

export const page: Variants = {
  initial: { opacity: 0, y: 10, filter: 'blur(4px)' },
  enter: {
    opacity: 1,
    y: 0,
    filter: 'blur(0px)',
    transition: { duration: 0.32, ease },
  },
  exit: {
    opacity: 0,
    y: -8,
    filter: 'blur(4px)',
    transition: { duration: 0.16 },
  },
};

export const stagger: Variants = {
  initial: {},
  enter: { transition: { staggerChildren: 0.055, delayChildren: 0.08 } },
};

export const rise: Variants = {
  initial: { opacity: 0, y: 16, scale: 0.985 },
  enter: {
    opacity: 1,
    y: 0,
    scale: 1,
    transition: { duration: 0.4, ease },
  },
};
