import React, { useCallback, useRef, useState } from 'react';
import gsap from 'gsap';
import { Play, RotateCw, Snowflake, Radio, MapPin, ShieldCheck } from 'lucide-react';
import type { Camera } from '../store/types';
import { formatCoords, getPrimaryProtocol, isJaktimCamera } from '../services/format';
import { isPointerFine } from '../motion/reducedMotion';
import { MOTION_LIMITS } from '../motion/tokens';

interface CameraCard3DProps {
  camera: Camera;
  reduced: boolean;
  frozen?: boolean;
  onPlay?: (cam: Camera) => void;
  onInspect?: (cam: Camera) => void;
  compact?: boolean;
}

function resolveCardVariant(cam: Camera): string {
  if (isJaktimCamera(cam)) return 'jaktim';
  if (cam.category === 'Tol') return 'tol';
  if (cam.category === 'Nusantara') return 'nusantara';
  if (cam.category === 'Dunia') return 'dunia';
  return 'jakarta';
}

export function CameraCard3D({
  camera,
  reduced,
  frozen = false,
  onPlay,
  onInspect,
  compact = false,
}: CameraCard3DProps) {
  const cardRef = useRef<HTMLDivElement | null>(null);
  const [flipped, setFlipped] = useState(false);

  const handleMouseMove = useCallback(
    (e: React.MouseEvent<HTMLDivElement>) => {
      if (reduced || frozen || flipped || !isPointerFine()) return;
      const el = cardRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const px = (e.clientX - rect.left) / rect.width;
      const py = (e.clientY - rect.top) / rect.height;
      const rx = (0.5 - py) * MOTION_LIMITS.maxTiltDeg * 2;
      const ry = (px - 0.5) * MOTION_LIMITS.maxTiltDeg * 2;

      el.style.setProperty('--gx', `${(px * 100).toFixed(1)}%`);
      el.style.setProperty('--gy', `${(py * 100).toFixed(1)}%`);

      gsap.to(el, {
        rotateX: rx,
        rotateY: ry,
        duration: 0.28,
        ease: 'power2.out',
        overwrite: 'auto',
      });
    },
    [reduced, frozen, flipped]
  );

  const handleMouseLeave = useCallback(() => {
    const el = cardRef.current;
    if (!el || flipped) return;
    gsap.to(el, {
      rotateX: 0,
      rotateY: 0,
      duration: 0.45,
      ease: 'power3.out',
      overwrite: 'auto',
    });
  }, [flipped]);

  const toggleFlip = (e: React.MouseEvent) => {
    e.stopPropagation();
    const el = cardRef.current;
    if (el) {
      gsap.set(el, { clearProps: 'transform' });
    }
    setFlipped((f) => !f);
  };

  const protocol = getPrimaryProtocol(camera);
  const variant = resolveCardVariant(camera);
  const shortCode = String(camera.id ?? '0000').slice(-4).toUpperCase();

  return (
    <div
      className="cam3d-scene"
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
    >
      <div
        ref={cardRef}
        className={`cam3d-card ${flipped ? 'is-flipped' : ''}`}
        data-variant={variant}
      >
        {/* Front face */}
        <div className="cam3d-face cam3d-face-front">
          <div className="cam3d-holo" aria-hidden="true" />
          <div className="cam3d-glare" aria-hidden="true" />

          {frozen && (
            <div className="cam3d-frost">
              <span className="cam3d-frost-badge">
                <Snowflake size={14} /> Stream Dijeda
              </span>
            </div>
          )}

          <div className="cam3d-content">
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
              <div style={{ display: 'inline-flex', alignItems: 'center', gap: 7, fontSize: '0.74rem', fontWeight: 700, letterSpacing: '0.04em', opacity: 0.92 }}>
                <Radio size={14} />
                <span>MAGIC EYE · {camera.category.toUpperCase()}</span>
              </div>
              <button
                type="button"
                onClick={toggleFlip}
                aria-label={`Balik kartu spesifikasi ${camera.name}`}
                style={{
                  color: '#f8fafc',
                  background: 'rgba(255,255,255,0.14)',
                  borderRadius: 8,
                  padding: '4px 8px',
                  fontSize: '0.72rem',
                  fontWeight: 600,
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 4,
                }}
              >
                <RotateCw size={12} /> Info
              </button>
            </div>

            <div style={{ margin: 'auto 0' }}>
              <div
                style={{
                  fontFamily: 'var(--font-heading)',
                  fontSize: compact ? '0.98rem' : '1.12rem',
                  fontWeight: 800,
                  lineHeight: 1.2,
                  letterSpacing: '-0.015em',
                  textShadow: '0 1px 10px rgba(0,0,0,0.28)',
                }}
              >
                {camera.name}
              </div>
              <div style={{ fontSize: '0.77rem', opacity: 0.84, marginTop: 4 }}>
                {camera.region || camera.category} · {camera.srcName || camera.src.toUpperCase()}
              </div>
            </div>

            <div style={{ display: 'flex', alignItems: 'flex-end', justifyContent: 'space-between', gap: 8 }}>
              <div>
                <div className="mono" style={{ fontSize: '0.72rem', opacity: 0.78 }}>
                  CAM •••• {shortCode}
                </div>
                <div style={{ fontSize: '0.74rem', opacity: 0.9, marginTop: 2 }}>
                  {protocol} · {camera.channels?.length || 1} sudut
                </div>
              </div>

              {onPlay && (
                <button
                  type="button"
                  disabled={frozen}
                  onClick={(e) => {
                    e.stopPropagation();
                    onPlay(camera);
                  }}
                  aria-label={`Tonton live ${camera.name}`}
                  style={{
                    background: 'rgba(255,255,255,0.94)',
                    color: '#0f172a',
                    borderRadius: 10,
                    padding: '6px 12px',
                    fontSize: '0.78rem',
                    fontWeight: 700,
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 5,
                    boxShadow: '0 4px 12px rgba(0,0,0,0.22)',
                  }}
                >
                  <Play size={13} fill="currentColor" /> Live
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Back face (technical metadata & telemetry spec) */}
        <div className="cam3d-face cam3d-face-back">
          <div className="cam3d-content">
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: '0.75rem', fontWeight: 700, color: '#5eead4' }}>
                <ShieldCheck size={14} /> Spesifikasi Feed
              </span>
              <button
                type="button"
                onClick={toggleFlip}
                aria-label={`Kembali ke sisi depan ${camera.name}`}
                style={{
                  color: '#f8fafc',
                  background: 'rgba(255,255,255,0.14)',
                  borderRadius: 8,
                  padding: '4px 8px',
                  fontSize: '0.72rem',
                  fontWeight: 600,
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 4,
                }}
              >
                <RotateCw size={12} /> Depan
              </button>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10, fontSize: '0.75rem', margin: 'auto 0' }}>
              <div>
                <div style={{ opacity: 0.65 }}>ID Node</div>
                <div className="mono" style={{ fontWeight: 600 }}>{camera.id}</div>
              </div>
              <div>
                <div style={{ opacity: 0.65 }}>Protokol</div>
                <div style={{ fontWeight: 600 }}>{protocol} ({camera.channels?.length || 1} ch)</div>
              </div>
              <div style={{ gridColumn: '1 / -1' }}>
                <div style={{ opacity: 0.65 }}>Koordinat</div>
                <div className="mono" style={{ fontWeight: 600 }}>{formatCoords(camera.lat, camera.lng)}</div>
              </div>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
              <span style={{ fontSize: '0.72rem', opacity: 0.72, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                {camera.desc || camera.srcName || 'Sumber Publik Resmi'}
              </span>
              {onInspect && (
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onInspect(camera);
                  }}
                  style={{
                    color: '#5eead4',
                    fontSize: '0.75rem',
                    fontWeight: 700,
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 4,
                    flexShrink: 0,
                  }}
                >
                  <MapPin size={12} /> Detail
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
