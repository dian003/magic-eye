import React, { useLayoutEffect, useRef } from 'react';
import gsap from 'gsap';
import { MOTION_DURATION, MOTION_EASE, MOTION_STAGGER } from '../motion/tokens';

interface SplitHeadingProps {
  text: string;
  as?: 'h1' | 'h2' | 'h3';
  className?: string;
  reduced: boolean;
}

export function SplitHeading({ text, as = 'h1', className = 'page-title', reduced }: SplitHeadingProps) {
  const ref = useRef<HTMLHeadingElement | null>(null);
  const words = text.split(' ');

  useLayoutEffect(() => {
    const el = ref.current;
    if (!el || reduced) return;
    const ctx = gsap.context(() => {
      gsap.fromTo(
        el.querySelectorAll('.split-word-inner'),
        { yPercent: 110, opacity: 0 },
        {
          yPercent: 0,
          opacity: 1,
          duration: MOTION_DURATION.slow,
          stagger: MOTION_STAGGER.base,
          ease: MOTION_EASE.expo,
          clearProps: 'transform,opacity',
        }
      );
    }, el);
    return () => ctx.revert();
  }, [text, reduced]);

  const Tag = as;
  return (
    <Tag ref={ref} className={`${className} split-heading`} aria-label={text}>
      {words.map((word, idx) => (
        <React.Fragment key={`${word}-${idx}`}>
          <span className="split-word-mask" aria-hidden="true">
            <span className="split-word-inner">{word}</span>
          </span>
          {idx < words.length - 1 ? ' ' : ''}
        </React.Fragment>
      ))}
    </Tag>
  );
}
