import { useEffect, useState } from 'react';

export type MotionPreference = 'full' | 'calm';

export function prefersSystemReducedMotion(): boolean {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
    return false;
  }
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

export function isPointerFine(): boolean {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
    return false;
  }
  return window.matchMedia('(hover: hover) and (pointer: fine)').matches;
}

export function shouldReduceMotion(pref: MotionPreference, systemReduced: boolean): boolean {
  return systemReduced || pref === 'calm';
}

export function effectiveDuration(seconds: number, reduced: boolean): number {
  if (!reduced) return seconds;
  return Math.min(seconds, 0.06);
}

export function useSystemReducedMotion(): boolean {
  const [reduced, setReduced] = useState<boolean>(() => prefersSystemReducedMotion());

  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const onChange = (e: MediaQueryListEvent) => setReduced(e.matches);
    setReduced(mq.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  return reduced;
}
