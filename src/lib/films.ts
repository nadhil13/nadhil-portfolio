import { useSyncExternalStore } from 'react';
import { isReducedMotion } from './motionLoop';

/**
 * One switch for all project films: a visitor can pause them all, and an open popup holds them
 * so that only the film in front is playing.
 */
let paused = false;
let held = false;
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((fn) => fn());
const subscribe = (fn: () => void) => {
  listeners.add(fn);
  return () => listeners.delete(fn);
};

export function toggleFilms() {
  paused = !paused;
  emit();
}

export function holdFilms(on: boolean) {
  held = on;
  emit();
}

export const useFilmsPaused = () => useSyncExternalStore(subscribe, () => paused, () => false);
export const useFilmsHeld = () => useSyncExternalStore(subscribe, () => held, () => false);

/** Films never start by themselves with reduced motion, Save-Data or on a device that struggles */
export function filmsMayPlay(): boolean {
  return !isReducedMotion() && !document.documentElement.classList.contains('lite');
}
