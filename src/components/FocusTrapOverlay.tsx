import React, { useEffect, useRef } from 'react';
import { useOverlayMotion } from '../motion/orchestrator';

interface FocusTrapOverlayProps {
  variant: 'modal' | 'drawer' | 'palette';
  ariaLabel: string;
  onClose: () => void;
  reduced: boolean;
  compact?: boolean;
  children: React.ReactNode;
}

const FOCUSABLE_SEL =
  'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

export function FocusTrapOverlay({
  variant,
  ariaLabel,
  onClose,
  reduced,
  compact = false,
  children,
}: FocusTrapOverlayProps) {
  const backdropRef = useRef<HTMLDivElement | null>(null);
  const panelRef = useRef<HTMLDivElement | null>(null);
  const previousFocusRef = useRef<HTMLElement | null>(null);

  useOverlayMotion(backdropRef, panelRef, variant, reduced);

  useEffect(() => {
    previousFocusRef.current = document.activeElement as HTMLElement | null;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const panel = panelRef.current;
    const focusables = panel?.querySelectorAll<HTMLElement>(FOCUSABLE_SEL);
    if (focusables && focusables.length > 0) {
      focusables[0].focus();
    } else {
      panel?.focus();
    }

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
        return;
      }
      if (e.key === 'Tab' && panel) {
        const list = Array.from(panel.querySelectorAll<HTMLElement>(FOCUSABLE_SEL)).filter(
          (el) => el.offsetParent !== null
        );
        if (!list.length) return;
        const first = list[0];
        const last = list[list.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      document.body.style.overflow = prevOverflow;
      previousFocusRef.current?.focus?.();
    };
  }, [onClose]);

  const panelClass =
    variant === 'drawer'
      ? 'drawer-panel'
      : variant === 'palette'
      ? 'palette-panel'
      : `modal-panel ${compact ? 'is-compact' : ''}`;

  return (
    <div
      ref={backdropRef}
      className={`overlay-backdrop ${variant === 'drawer' ? 'is-drawer' : variant === 'palette' ? 'is-palette' : ''}`}
      onMouseDown={(e) => {
        if (e.target === backdropRef.current) onClose();
      }}
    >
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-label={ariaLabel}
        tabIndex={-1}
        className={panelClass}
      >
        {children}
      </div>
    </div>
  );
}
