import { useEffect, useLayoutEffect, useRef } from 'react';
import type { RefObject } from 'react';
import gsap from 'gsap';
import { MOTION_DURATION, MOTION_EASE, MOTION_LIMITS, MOTION_STAGGER } from './tokens';
import { effectiveDuration, isPointerFine } from './reducedMotion';

/**
 * Coordinates GSAP entrance choreography on route change with automatic cleanup
 * and rapid-click cancellation via gsap.context().
 */
export function useRouteEnter(
  containerRef: RefObject<HTMLElement | null>,
  routeKey: string,
  reduced: boolean
) {
  useLayoutEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    const ctx = gsap.context(() => {
      const dur = effectiveDuration(MOTION_DURATION.base, reduced);
      if (reduced) {
        gsap.fromTo(el, { opacity: 0.7 }, { opacity: 1, duration: dur, ease: 'none', clearProps: 'opacity' });
        return;
      }

      gsap.fromTo(
        el,
        { opacity: 0, y: 10 },
        {
          opacity: 1,
          y: 0,
          duration: dur,
          ease: MOTION_EASE.out,
          clearProps: 'transform,opacity',
        }
      );

      const staggerTargets = el.querySelectorAll<HTMLElement>('[data-stagger]');
      if (staggerTargets.length > 0) {
        const capped = Array.from(staggerTargets).slice(0, MOTION_LIMITS.maxStaggerItems);
        gsap.fromTo(
          capped,
          { opacity: 0, y: 14 },
          {
            opacity: 1,
            y: 0,
            duration: MOTION_DURATION.base,
            stagger: MOTION_STAGGER.base,
            ease: MOTION_EASE.out,
            delay: 0.04,
            clearProps: 'transform,opacity',
          }
        );
      }
    }, el);

    return () => ctx.revert();
  }, [containerRef, routeKey, reduced]);
}

/**
 * Slides an active indicator smoothly along X (tabs) or Y (sidebar nav)
 * using GPU-accelerated transform + width/height.
 */
export function useSlidingIndicator(
  listRef: RefObject<HTMLElement | null>,
  indicatorRef: RefObject<HTMLElement | null>,
  activeKey: string,
  axis: 'x' | 'y',
  reduced: boolean
) {
  const hasInitialized = useRef(false);

  useLayoutEffect(() => {
    const list = listRef.current;
    const indicator = indicatorRef.current;
    if (!list || !indicator) return;

    const update = (immediate: boolean) => {
      const activeEl = list.querySelector<HTMLElement>(`[data-active-key="${CSS.escape(activeKey)}"]`);
      if (!activeEl) return;

      const dur = immediate || reduced ? 0 : MOTION_DURATION.fast;
      if (axis === 'x') {
        const x = activeEl.offsetLeft;
        const width = activeEl.offsetWidth;
        gsap.to(indicator, {
          x,
          width,
          opacity: 1,
          duration: dur,
          ease: MOTION_EASE.out,
          overwrite: 'auto',
        });
      } else {
        const y = activeEl.offsetTop;
        const height = activeEl.offsetHeight;
        gsap.to(indicator, {
          y,
          height,
          opacity: 1,
          duration: dur,
          ease: MOTION_EASE.out,
          overwrite: 'auto',
        });
      }
    };

    update(!hasInitialized.current);
    hasInitialized.current = true;

    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(() => update(true)) : null;
    ro?.observe(list);
    return () => ro?.disconnect();
  }, [listRef, indicatorRef, activeKey, axis, reduced]);
}

/**
 * Subtle magnetic hover offset (max ±6px) using gsap.quickTo on fine pointers only.
 */
export function useMagnetic(ref: RefObject<HTMLElement | null>, reduced: boolean, disabled = false) {
  useEffect(() => {
    const el = ref.current;
    if (!el || reduced || disabled || !isPointerFine()) return;

    const xTo = gsap.quickTo(el, 'x', { duration: 0.25, ease: 'power3.out' });
    const yTo = gsap.quickTo(el, 'y', { duration: 0.25, ease: 'power3.out' });

    const onMove = (e: MouseEvent) => {
      const rect = el.getBoundingClientRect();
      const relX = (e.clientX - rect.left) / rect.width - 0.5;
      const relY = (e.clientY - rect.top) / rect.height - 0.5;
      xTo(relX * MOTION_LIMITS.maxMagneticPx * 2);
      yTo(relY * MOTION_LIMITS.maxMagneticPx * 2);
    };

    const onLeave = () => {
      xTo(0);
      yTo(0);
    };

    el.addEventListener('mousemove', onMove);
    el.addEventListener('mouseleave', onLeave);
    return () => {
      el.removeEventListener('mousemove', onMove);
      el.removeEventListener('mouseleave', onLeave);
      gsap.set(el, { clearProps: 'x,y' });
    };
  }, [ref, reduced, disabled]);
}

/**
 * Modal/Drawer reveal with GSAP and cleanup.
 */
export function useOverlayMotion(
  backdropRef: RefObject<HTMLElement | null>,
  panelRef: RefObject<HTMLElement | null>,
  variant: 'modal' | 'drawer' | 'palette',
  reduced: boolean
) {
  useLayoutEffect(() => {
    const backdrop = backdropRef.current;
    const panel = panelRef.current;
    if (!backdrop || !panel) return;

    const ctx = gsap.context(() => {
      const dur = effectiveDuration(MOTION_DURATION.fast, reduced);
      gsap.fromTo(backdrop, { opacity: 0 }, { opacity: 1, duration: dur, ease: 'power2.out' });

      if (reduced) {
        gsap.fromTo(panel, { opacity: 0.6 }, { opacity: 1, duration: dur, ease: 'none' });
        return;
      }

      if (variant === 'drawer') {
        gsap.fromTo(
          panel,
          { x: 40, opacity: 0 },
          { x: 0, opacity: 1, duration: MOTION_DURATION.base, ease: MOTION_EASE.out, clearProps: 'transform,opacity' }
        );
      } else if (variant === 'palette') {
        gsap.fromTo(
          panel,
          { y: -14, scale: 0.98, opacity: 0 },
          { y: 0, scale: 1, opacity: 1, duration: MOTION_DURATION.fast, ease: MOTION_EASE.out, clearProps: 'transform,opacity' }
        );
      } else {
        gsap.fromTo(
          panel,
          { y: 12, scale: 0.97, opacity: 0 },
          { y: 0, scale: 1, opacity: 1, duration: MOTION_DURATION.base, ease: MOTION_EASE.out, clearProps: 'transform,opacity' }
        );
      }
    });

    return () => ctx.revert();
  }, [backdropRef, panelRef, variant, reduced]);
}
