import type { Transition } from 'framer-motion';

/** Crisp institutional detent, near-zero overshoot */
export const TERMINAL_SPRING: Transition = {
  type: 'spring',
  stiffness: 440,
  damping: 34,
  mass: 0.8,
};

/** Tactile hardware switch physics */
export const SWITCH_SPRING: Transition = {
  type: 'spring',
  stiffness: 520,
  damping: 32,
  mass: 0.7,
};

/** Institutional weighted cubic-bezier */
export const SHARP_EASE: [number, number, number, number] = [0.22, 1, 0.36, 1];

export const SHARP_TRANSITION: Transition = {
  duration: 0.18,
  ease: SHARP_EASE,
};

export const POPOVER_TRANSITION: Transition = {
  duration: 0.16,
  ease: SHARP_EASE,
};

export const SKELETON_CROSSFADE: Transition = {
  duration: 0.2,
  ease: SHARP_EASE,
};
