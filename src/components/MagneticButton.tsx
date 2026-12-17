import React, { useRef } from 'react';
import { useMagnetic } from '../motion/orchestrator';

interface MagneticButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'ghost' | 'danger';
  size?: 'md' | 'sm';
  reduced: boolean;
}

export function MagneticButton({
  variant = 'secondary',
  size = 'md',
  reduced,
  className = '',
  disabled,
  children,
  ...rest
}: MagneticButtonProps) {
  const ref = useRef<HTMLButtonElement | null>(null);
  useMagnetic(ref, reduced, Boolean(disabled));

  const classes = [
    'btn',
    `btn-${variant}`,
    size === 'sm' ? 'btn-sm' : '',
    className,
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <button ref={ref} type={rest.type || 'button'} className={classes} disabled={disabled} {...rest}>
      {children}
    </button>
  );
}
