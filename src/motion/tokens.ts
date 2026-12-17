export const MOTION_DURATION = {
  instant: 0.08,
  fast: 0.18,
  base: 0.3,
  slow: 0.48,
  chart: 0.75,
  counter: 0.65,
} as const;

export const MOTION_EASE = {
  out: 'power3.out',
  inOut: 'power2.inOut',
  expo: 'expo.out',
  back: 'back.out(1.25)',
  linear: 'none',
} as const;

export const MOTION_STAGGER = {
  tight: 0.025,
  base: 0.045,
  relaxed: 0.07,
} as const;

export const MOTION_LIMITS = {
  maxMagneticPx: 6,
  maxTiltDeg: 7,
  maxStaggerItems: 18,
} as const;
