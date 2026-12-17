import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { formatNumber } from '../services/format';
import { MOTION_DURATION, MOTION_EASE, MOTION_STAGGER } from '../motion/tokens';

interface CountUpProps {
  value: number;
  reduced: boolean;
  suffix?: string;
  prefix?: string;
}

export function CountUpNumber({ value, reduced, suffix = '', prefix = '' }: CountUpProps) {
  const [display, setDisplay] = useState(value);
  const prevRef = useRef(0);

  useEffect(() => {
    if (reduced) {
      prevRef.current = value;
      setDisplay(value);
      return;
    }
    const obj = { n: prevRef.current };
    const tween = gsap.to(obj, {
      n: value,
      duration: MOTION_DURATION.counter,
      ease: MOTION_EASE.out,
      onUpdate: () => setDisplay(Math.round(obj.n)),
      onComplete: () => {
        prevRef.current = value;
        setDisplay(value);
      },
    });
    return () => {
      tween.kill();
    };
  }, [value, reduced]);

  return (
    <span className="tabular-nums">
      {prefix}
      {formatNumber(display)}
      {suffix}
    </span>
  );
}

export interface BarDatum {
  label: string;
  value: number;
  color?: string;
}

interface BarChartProps {
  data: BarDatum[];
  height?: number;
  reduced: boolean;
  ariaLabel: string;
}

export function BarChart({ data, height = 220, reduced, ariaLabel }: BarChartProps) {
  const svgRef = useRef<SVGSVGElement | null>(null);
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);

  const maxVal = Math.max(1, ...data.map((d) => d.value));
  const width = 560;
  const padL = 42;
  const padR = 14;
  const padT = 16;
  const padB = 34;
  const innerW = width - padL - padR;
  const innerH = height - padT - padB;
  const slotW = data.length ? innerW / data.length : innerW;
  const barW = Math.max(14, Math.min(44, slotW * 0.56));

  useLayoutEffect(() => {
    const svg = svgRef.current;
    if (!svg || reduced || data.length === 0) return;
    const bars = svg.querySelectorAll('.svg-bar-rect');
    if (bars.length === 0) return;
    const ctx = gsap.context(() => {
      gsap.fromTo(
        bars,
        { scaleY: 0, transformOrigin: '50% 100%' },
        {
          scaleY: 1,
          duration: MOTION_DURATION.chart,
          stagger: MOTION_STAGGER.tight,
          ease: MOTION_EASE.out,
        }
      );
    }, svg);
    return () => ctx.revert();
  }, [data, reduced]);

  const hovered = hoverIdx !== null ? data[hoverIdx] : null;
  const ticks = [0, 0.25, 0.5, 0.75, 1];

  return (
    <div className="chart-wrap">
      <svg
        ref={svgRef}
        viewBox={`0 0 ${width} ${height}`}
        width="100%"
        height={height}
        role="img"
        aria-label={ariaLabel}
        style={{ overflow: 'visible' }}
      >
        {ticks.map((t) => {
          const y = padT + innerH * (1 - t);
          return (
            <g key={t}>
              <line
                x1={padL}
                x2={width - padR}
                y1={y}
                y2={y}
                stroke="var(--border-subtle)"
                strokeDasharray={t === 0 ? undefined : '3 4'}
              />
              <text
                x={padL - 8}
                y={y + 4}
                textAnchor="end"
                fontSize="10.5"
                fill="var(--text-muted)"
                className="tabular-nums"
              >
                {formatNumber(maxVal * t)}
              </text>
            </g>
          );
        })}

        {data.map((d, i) => {
          const bh = Math.max(3, (d.value / maxVal) * innerH);
          const x = padL + i * slotW + (slotW - barW) / 2;
          const y = padT + innerH - bh;
          const isHovered = hoverIdx === i;
          return (
            <g
              key={d.label}
              tabIndex={0}
              role="button"
              aria-label={`${d.label}: ${formatNumber(d.value)}`}
              onMouseEnter={() => setHoverIdx(i)}
              onMouseLeave={() => setHoverIdx(null)}
              onFocus={() => setHoverIdx(i)}
              onBlur={() => setHoverIdx(null)}
              style={{ cursor: 'pointer', outline: 'none' }}
            >
              <rect
                className="svg-bar-rect"
                x={x}
                y={y}
                width={barW}
                height={bh}
                rx={6}
                fill={d.color || 'var(--accent)'}
                opacity={hoverIdx === null || isHovered ? 1 : 0.45}
              />
              <text
                x={x + barW / 2}
                y={height - 10}
                textAnchor="middle"
                fontSize="10.5"
                fill={isHovered ? 'var(--text-primary)' : 'var(--text-muted)'}
                fontWeight={isHovered ? 700 : 500}
              >
                {d.label.length > 10 ? `${d.label.slice(0, 9)}…` : d.label}
              </text>
            </g>
          );
        })}
      </svg>

      {hovered && hoverIdx !== null && (
        <div
          className="chart-tooltip"
          style={{
            left: `${((padL + hoverIdx * slotW + slotW / 2) / width) * 100}%`,
            top: '28px',
          }}
        >
          <strong>{hovered.label}</strong>: <span className="tabular-nums">{formatNumber(hovered.value)}</span>
        </div>
      )}
    </div>
  );
}

export interface DonutDatum {
  label: string;
  value: number;
  color: string;
}

interface DonutChartProps {
  data: DonutDatum[];
  size?: number;
  reduced: boolean;
  centerLabel: string;
  centerValue: string;
  ariaLabel: string;
}

export function DonutChart({ data, size = 188, reduced, centerLabel, centerValue, ariaLabel }: DonutChartProps) {
  const svgRef = useRef<SVGSVGElement | null>(null);
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);

  const total = Math.max(1, data.reduce((s, d) => s + d.value, 0));
  const stroke = 20;
  const radius = (size - stroke) / 2;
  const circ = 2 * Math.PI * radius;

  let acc = 0;
  const segments = data.map((d) => {
    const frac = d.value / total;
    const len = frac * circ;
    const offset = -acc * circ;
    acc += frac;
    return { ...d, len, offset, pct: Math.round(frac * 100) };
  });

  useLayoutEffect(() => {
    const svg = svgRef.current;
    if (!svg || reduced || data.length === 0) return;
    const segs = svg.querySelectorAll('.svg-donut-seg');
    if (segs.length === 0) return;
    const ctx = gsap.context(() => {
      gsap.fromTo(
        segs,
        { strokeDashoffset: circ },
        {
          strokeDashoffset: (_i: number, el: Element) => Number(el.getAttribute('data-offset') || 0),
          duration: MOTION_DURATION.chart,
          stagger: 0.05,
          ease: MOTION_EASE.out,
        }
      );
    }, svg);
    return () => ctx.revert();
  }, [data, circ, reduced]);

  const active = hoverIdx !== null ? segments[hoverIdx] : null;

  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 20, flexWrap: 'wrap' }}>
      <div style={{ position: 'relative', width: size, height: size, flexShrink: 0 }}>
        <svg ref={svgRef} width={size} height={size} viewBox={`0 0 ${size} ${size}`} role="img" aria-label={ariaLabel}>
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="none"
            stroke="var(--border-subtle)"
            strokeWidth={stroke}
          />
          <g transform={`rotate(-90 ${size / 2} ${size / 2})`}>
            {segments.map((seg, i) => (
              <circle
                key={seg.label}
                className="svg-donut-seg"
                data-offset={seg.offset}
                cx={size / 2}
                cy={size / 2}
                r={radius}
                fill="none"
                stroke={seg.color}
                strokeWidth={hoverIdx === i ? stroke + 3 : stroke}
                strokeDasharray={`${Math.max(2, seg.len - 2)} ${circ}`}
                strokeDashoffset={seg.offset}
                strokeLinecap="butt"
                opacity={hoverIdx === null || hoverIdx === i ? 1 : 0.45}
                style={{ cursor: 'pointer', transition: 'opacity 150ms ease, stroke-width 150ms ease' }}
                onMouseEnter={() => setHoverIdx(i)}
                onMouseLeave={() => setHoverIdx(null)}
              />
            ))}
          </g>
        </svg>
        <div
          style={{
            position: 'absolute',
            inset: 0,
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            textAlign: 'center',
            pointerEvents: 'none',
          }}
        >
          <span className="tabular-nums" style={{ fontSize: '1.25rem', fontWeight: 800, color: 'var(--text-primary)' }}>
            {active ? `${active.pct}%` : centerValue}
          </span>
          <span style={{ fontSize: '0.73rem', color: 'var(--text-muted)' }}>
            {active ? active.label : centerLabel}
          </span>
        </div>
      </div>

      <div style={{ flex: 1, minWidth: 160, display: 'flex', flexDirection: 'column', gap: 8 }}>
        {segments.map((seg, i) => (
          <button
            key={seg.label}
            type="button"
            onMouseEnter={() => setHoverIdx(i)}
            onMouseLeave={() => setHoverIdx(null)}
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: 10,
              padding: '4px 6px',
              borderRadius: 6,
              background: hoverIdx === i ? 'var(--bg-surface-hover)' : 'transparent',
              textAlign: 'left',
              fontSize: '0.82rem',
            }}
          >
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8, color: 'var(--text-secondary)' }}>
              <span className="chart-legend-swatch" style={{ background: seg.color }} />
              {seg.label}
            </span>
            <span className="tabular-nums" style={{ fontWeight: 700, color: 'var(--text-primary)' }}>
              {formatNumber(seg.value)} <span style={{ color: 'var(--text-muted)', fontWeight: 500 }}>({seg.pct}%)</span>
            </span>
          </button>
        ))}
      </div>
    </div>
  );
}

export interface LineSeriesPoint {
  label: string;
  primary: number;
  secondary?: number;
}

interface LineAreaChartProps {
  data: LineSeriesPoint[];
  primaryLabel: string;
  secondaryLabel?: string;
  height?: number;
  reduced: boolean;
  ariaLabel: string;
}

export function LineAreaChart({
  data,
  primaryLabel,
  secondaryLabel,
  height = 210,
  reduced,
  ariaLabel,
}: LineAreaChartProps) {
  const svgRef = useRef<SVGSVGElement | null>(null);
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);

  const width = 620;
  const padL = 40;
  const padR = 16;
  const padT = 16;
  const padB = 30;
  const innerW = width - padL - padR;
  const innerH = height - padT - padB;

  const maxVal = Math.max(
    1,
    ...data.flatMap((d) => [d.primary, d.secondary ?? 0])
  );

  const ptsPrimary = data.map((d, i) => ({
    x: padL + (data.length > 1 ? (i / (data.length - 1)) * innerW : innerW / 2),
    y: padT + innerH - (d.primary / maxVal) * innerH,
    d,
  }));

  const ptsSecondary = secondaryLabel
    ? data.map((d, i) => ({
        x: padL + (data.length > 1 ? (i / (data.length - 1)) * innerW : innerW / 2),
        y: padT + innerH - ((d.secondary ?? 0) / maxVal) * innerH,
      }))
    : [];

  const pathFrom = (pts: Array<{ x: number; y: number }>) => {
    if (!pts.length) return '';
    return pts.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(' ');
  };

  const linePath = pathFrom(ptsPrimary);
  const areaPath =
    ptsPrimary.length > 1
      ? `${linePath} L ${ptsPrimary[ptsPrimary.length - 1].x.toFixed(1)} ${(padT + innerH).toFixed(1)} L ${ptsPrimary[0].x.toFixed(1)} ${(padT + innerH).toFixed(1)} Z`
      : '';
  const secPath = pathFrom(ptsSecondary);

  useLayoutEffect(() => {
    const svg = svgRef.current;
    if (!svg || reduced) return;
    const ctx = gsap.context(() => {
      svg.querySelectorAll<SVGPathElement>('.svg-draw-line').forEach((p) => {
        const len = p.getTotalLength();
        gsap.fromTo(
          p,
          { strokeDasharray: len, strokeDashoffset: len },
          { strokeDashoffset: 0, duration: MOTION_DURATION.chart, ease: MOTION_EASE.out }
        );
      });
    }, svg);
    return () => ctx.revert();
  }, [data, reduced]);

  const active = hoverIdx !== null ? ptsPrimary[hoverIdx] : null;

  return (
    <div className="chart-wrap">
      <svg ref={svgRef} viewBox={`0 0 ${width} ${height}`} width="100%" height={height} role="img" aria-label={ariaLabel}>
        <defs>
          <linearGradient id="meAreaGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="var(--accent)" stopOpacity="0.24" />
            <stop offset="100%" stopColor="var(--accent)" stopOpacity="0.01" />
          </linearGradient>
        </defs>

        {[0, 0.5, 1].map((t) => {
          const y = padT + innerH * (1 - t);
          return (
            <g key={t}>
              <line x1={padL} x2={width - padR} y1={y} y2={y} stroke="var(--border-subtle)" strokeDasharray={t === 0 ? undefined : '3 4'} />
              <text x={padL - 8} y={y + 4} textAnchor="end" fontSize="10.5" fill="var(--text-muted)" className="tabular-nums">
                {formatNumber(maxVal * t)}
              </text>
            </g>
          );
        })}

        {areaPath && <path d={areaPath} fill="url(#meAreaGrad)" />}
        {linePath && (
          <path
            className="svg-draw-line"
            d={linePath}
            fill="none"
            stroke="var(--accent)"
            strokeWidth="2.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        )}
        {secPath && (
          <path
            className="svg-draw-line"
            d={secPath}
            fill="none"
            stroke="var(--accent-secondary)"
            strokeWidth="2"
            strokeDasharray="5 4"
            strokeLinecap="round"
          />
        )}

        {active && (
          <line
            x1={active.x}
            x2={active.x}
            y1={padT}
            y2={padT + innerH}
            stroke="var(--border-strong)"
            strokeDasharray="2 3"
          />
        )}

        {ptsPrimary.map((p, i) => (
          <g
            key={p.d.label}
            tabIndex={0}
            onMouseEnter={() => setHoverIdx(i)}
            onMouseLeave={() => setHoverIdx(null)}
            onFocus={() => setHoverIdx(i)}
            onBlur={() => setHoverIdx(null)}
            style={{ cursor: 'pointer', outline: 'none' }}
          >
            <circle
              cx={p.x}
              cy={p.y}
              r={hoverIdx === i ? 5.5 : 3.5}
              fill="var(--bg-surface)"
              stroke="var(--accent)"
              strokeWidth="2.2"
            />
            <rect
              x={p.x - 18}
              y={padT}
              width={36}
              height={innerH}
              fill="transparent"
            />
            <text
              x={p.x}
              y={height - 8}
              textAnchor="middle"
              fontSize="10.5"
              fill={hoverIdx === i ? 'var(--text-primary)' : 'var(--text-muted)'}
              fontWeight={hoverIdx === i ? 700 : 500}
            >
              {p.d.label}
            </text>
          </g>
        ))}
      </svg>

      {active && (
        <div
          className="chart-tooltip"
          style={{
            left: `${(active.x / width) * 100}%`,
            top: `${Math.max(24, (active.y / height) * 100)}%`,
          }}
        >
          <div style={{ fontWeight: 700, marginBottom: 2 }}>{active.d.label}</div>
          <div>
            {primaryLabel}: <strong className="tabular-nums">{formatNumber(active.d.primary)}</strong>
          </div>
          {secondaryLabel && active.d.secondary !== undefined && (
            <div>
              {secondaryLabel}: <strong className="tabular-nums">{formatNumber(active.d.secondary)}</strong>
            </div>
          )}
        </div>
      )}

      <div className="chart-legend">
        <span className="chart-legend-item">
          <span className="chart-legend-swatch" style={{ background: 'var(--accent)' }} />
          {primaryLabel}
        </span>
        {secondaryLabel && (
          <span className="chart-legend-item">
            <span className="chart-legend-swatch" style={{ background: 'var(--accent-secondary)' }} />
            {secondaryLabel}
          </span>
        )}
      </div>
    </div>
  );
}

export function Sparkline({ values, color = 'var(--accent)' }: { values: number[]; color?: string }) {
  const w = 96;
  const h = 28;
  const max = Math.max(1, ...values);
  const min = Math.min(...values, 0);
  const span = Math.max(1, max - min);
  const path = values
    .map((v, i) => {
      const x = values.length > 1 ? (i / (values.length - 1)) * w : w / 2;
      const y = h - 3 - ((v - min) / span) * (h - 6);
      return `${i === 0 ? 'M' : 'L'} ${x.toFixed(1)} ${y.toFixed(1)}`;
    })
    .join(' ');

  return (
    <svg width={w} height={h} viewBox={`0 0 ${w} ${h}`} aria-hidden="true">
      <path d={path} fill="none" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
