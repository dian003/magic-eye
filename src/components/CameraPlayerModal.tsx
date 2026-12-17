import React, { useCallback, useEffect, useRef, useState } from 'react';
import Hls from 'hls.js';
import {
  Activity,
  ExternalLink,
  Heart,
  MapPin,
  RefreshCw,
  Timer,
  Tv,
  X,
  AlertTriangle,
} from 'lucide-react';
import type { Camera } from '../store/types';
import { buildProxyUrl } from '../services/api';
import { formatCoords, getPrimaryProtocol } from '../services/format';
import { FocusTrapOverlay } from './FocusTrapOverlay';

interface CameraPlayerModalProps {
  camera: Camera;
  isFavorite: boolean;
  reduced: boolean;
  onToggleFavorite: (id: string) => void;
  onJumpMap: (cam: Camera) => void;
  onClose: () => void;
}

export function CameraPlayerModal({
  camera,
  isFavorite,
  reduced,
  onToggleFavorite,
  onJumpMap,
  onClose,
}: CameraPlayerModalProps) {
  const [channelIdx, setChannelIdx] = useState(0);
  const [playMode, setPlayMode] = useState<'stream' | 'portal'>('stream');
  const [statusText, setStatusText] = useState('Menghubungkan stream...');
  const [streamError, setStreamError] = useState<string | null>(null);
  const [watch30s, setWatch30s] = useState(false);
  const [aiEnabled, setAiEnabled] = useState(false);
  const [aiReport, setAiReport] = useState<string | null>(null);
  const [refreshNonce, setRefreshNonce] = useState(0);

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const aiCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const prevFrameRef = useRef<Uint8ClampedArray | null>(null);

  const channels = camera.channels?.length ? camera.channels : [];
  const activeChannel = channels[channelIdx] || channels[0];
  const hasPortal = Boolean(activeChannel?.portal || camera.srcPage);
  const effectiveType = activeChannel?.type || 'frame';

  const forceReload = useCallback(() => {
    setStreamError(null);
    setStatusText('Memuat ulang stream...');
    setRefreshNonce((n) => n + 1);
  }, []);

  // Reset channel index when switching camera
  useEffect(() => {
    setChannelIdx(0);
    setPlayMode('stream');
    setStreamError(null);
    setAiEnabled(false);
    setAiReport(null);
  }, [camera.id]);

  // Attach HLS.js or native MP4 when in stream mode
  useEffect(() => {
    if (playMode !== 'stream' || !activeChannel) return;
    const video = videoRef.current;
    if (!video) return;

    let hls: Hls | null = null;
    setStreamError(null);

    if (effectiveType === 'hls' && activeChannel.hls) {
      const proxied = buildProxyUrl(activeChannel.hls);
      setStatusText('Menghubungkan HLS via proxy lokal...');
      if (Hls.isSupported()) {
        hls = new Hls({
          enableWorker: true,
          lowLatencyMode: true,
          maxBufferLength: 15,
          manifestLoadingTimeOut: 12000,
        });
        hls.loadSource(proxied);
        hls.attachMedia(video);
        hls.on(Hls.Events.MANIFEST_PARSED, () => {
          setStatusText('Stream HLS live aktif');
          video.play().catch(() => {});
        });
        hls.on(Hls.Events.ERROR, (_ev, data) => {
          if (data.fatal) {
            setStreamError('Sumber HLS tidak merespons atau dibatasi server asal.');
            setStatusText('Stream terputus');
          }
        });
      } else if (video.canPlayType('application/vnd.apple.mpegurl')) {
        video.src = proxied;
        video.play().catch(() => {});
        setStatusText('Stream HLS native aktif');
      }
    } else if (effectiveType === 'mp4' && activeChannel.mp4) {
      video.src = buildProxyUrl(activeChannel.mp4);
      video.play().catch(() => {});
      setStatusText('Stream MP4 aktif');
    }

    return () => {
      if (hls) {
        hls.destroy();
      }
      if (video) {
        video.pause();
        video.removeAttribute('src');
        video.load();
      }
    };
  }, [activeChannel, effectiveType, playMode, refreshNonce]);

  // Watch 30s auto-refresh timer
  useEffect(() => {
    if (!watch30s) return;
    const id = window.setInterval(() => {
      forceReload();
    }, 30000);
    return () => window.clearInterval(id);
  }, [watch30s, forceReload]);

  // Real canvas motion analyzer on video frames (preserved Magic Eye AI feature)
  useEffect(() => {
    const canvas = aiCanvasRef.current;
    if (!aiEnabled || !canvas) {
      prevFrameRef.current = null;
      if (canvas) {
        const ctx = canvas.getContext('2d');
        ctx?.clearRect(0, 0, canvas.width, canvas.height);
      }
      return;
    }

    const off = document.createElement('canvas');
    off.width = 160;
    off.height = 90;
    const offCtx = off.getContext('2d', { willReadFrequently: true });

    const interval = window.setInterval(() => {
      const video = videoRef.current;
      const ctx = canvas.getContext('2d');
      if (!video || !ctx || !offCtx || video.readyState < 2) {
        setAiReport('Menunggu frame video siap untuk analisis gerakan...');
        return;
      }

      canvas.width = 640;
      canvas.height = 360;
      ctx.clearRect(0, 0, canvas.width, canvas.height);

      try {
        offCtx.drawImage(video, 0, 0, off.width, off.height);
        const frame = offCtx.getImageData(0, 0, off.width, off.height).data;
        const prev = prevFrameRef.current;
        prevFrameRef.current = new Uint8ClampedArray(frame);

        if (!prev) {
          setAiReport('Kalibrasi frame dasar...');
          return;
        }

        // Compute motion intensity across a 8x5 grid
        const cols = 8;
        const rows = 5;
        const cellW = off.width / cols;
        const cellH = off.height / rows;
        let activeZones = 0;
        let totalEnergy = 0;

        for (let r = 0; r < rows; r++) {
          for (let c = 0; c < cols; c++) {
            let diff = 0;
            let samples = 0;
            const x0 = Math.floor(c * cellW);
            const y0 = Math.floor(r * cellH);
            for (let y = y0; y < y0 + cellH; y += 2) {
              for (let x = x0; x < x0 + cellW; x += 2) {
                const idx = (y * off.width + x) * 4;
                const d =
                  Math.abs(frame[idx] - prev[idx]) +
                  Math.abs(frame[idx + 1] - prev[idx + 1]) +
                  Math.abs(frame[idx + 2] - prev[idx + 2]);
                diff += d / 3;
                samples++;
              }
            }
            const avg = samples ? diff / samples : 0;
            totalEnergy += avg;
            if (avg > 14) {
              activeZones++;
              const sx = (c / cols) * canvas.width;
              const sy = (r / rows) * canvas.height;
              const sw = canvas.width / cols;
              const sh = canvas.height / rows;
              ctx.strokeStyle = '#2dd4bf';
              ctx.lineWidth = 2;
              ctx.strokeRect(sx + 4, sy + 4, sw - 8, sh - 8);
              ctx.fillStyle = 'rgba(15, 118, 110, 0.78)';
              ctx.fillRect(sx + 4, sy + 4, 54, 16);
              ctx.fillStyle = '#ffffff';
              ctx.font = '600 10px "IBM Plex Mono", monospace';
              ctx.fillText(`MOV ${Math.round(avg)}`, sx + 8, sy + 15);
            }
          }
        }

        const avgEnergy = totalEnergy / (cols * rows);
        const density =
          activeZones >= 14 ? 'Padat / Pergerakan Tinggi' : activeZones >= 5 ? 'Ramai Lancar' : 'Lancar / Tenang';
        setAiReport(`Analisis Gerak: ${density} · ${activeZones} zona aktif · skor ${avgEnergy.toFixed(1)}`);
      } catch {
        setAiReport('Analisis frame tidak tersedia untuk mode embed portal (CORS).');
      }
    }, 800);

    return () => window.clearInterval(interval);
  }, [aiEnabled]);

  const portalUrl = activeChannel?.portal || activeChannel?.frame || camera.srcPage || '';
  const imageUrl = activeChannel?.frame ? `${buildProxyUrl(activeChannel.frame)}&_t=${refreshNonce}` : '';

  return (
    <FocusTrapOverlay variant="modal" ariaLabel={`Pemutar Live ${camera.name}`} onClose={onClose} reduced={reduced}>
      <div className="modal-header">
        <div style={{ minWidth: 0 }}>
          <h2 className="card-title" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <Tv size={18} style={{ color: 'var(--accent)', flexShrink: 0 }} />
            <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{camera.name}</span>
          </h2>
          <div className="meta-inline" style={{ marginTop: 2 }}>
            <span>{camera.region || camera.category}</span>
            <span>·</span>
            <span>{camera.srcName || camera.src.toUpperCase()}</span>
            <span>·</span>
            <span className="mono">{formatCoords(camera.lat, camera.lng)}</span>
          </div>
        </div>
        <button type="button" className="icon-btn" onClick={onClose} aria-label="Tutup pemutar kamera">
          <X size={18} />
        </button>
      </div>

      <div className="modal-body" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
        {/* Channel tabs & mode switcher */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10, flexWrap: 'wrap' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
            {channels.map((ch, idx) => (
              <button
                key={`${ch.label || idx}-${idx}`}
                type="button"
                className={`btn btn-sm ${idx === channelIdx ? 'btn-primary' : 'btn-secondary'}`}
                onClick={() => {
                  setChannelIdx(idx);
                  setStreamError(null);
                }}
              >
                {ch.label || `Sudut ${idx + 1}`}
              </button>
            ))}
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            <button
              type="button"
              className={`btn btn-sm ${playMode === 'stream' ? 'btn-primary' : 'btn-secondary'}`}
              onClick={() => setPlayMode('stream')}
            >
              Mode {getPrimaryProtocol(camera)}
            </button>
            {hasPortal && (
              <button
                type="button"
                className={`btn btn-sm ${playMode === 'portal' ? 'btn-primary' : 'btn-secondary'}`}
                onClick={() => setPlayMode('portal')}
              >
                Mode Portal
              </button>
            )}
          </div>
        </div>

        {/* Video / Frame Stage */}
        <div className="player-stage" data-testid="camera-player-stage">
          {playMode === 'portal' && portalUrl ? (
            <iframe
              key={`${portalUrl}-${refreshNonce}`}
              src={portalUrl}
              title={`Portal CCTV ${camera.name}`}
              allow="autoplay; fullscreen"
              referrerPolicy="no-referrer"
            />
          ) : effectiveType === 'hls' || effectiveType === 'mp4' ? (
            <>
              <video ref={videoRef} controls autoPlay muted playsInline />
              <canvas ref={aiCanvasRef} className="player-ai-canvas" aria-hidden="true" />
            </>
          ) : effectiveType === 'mjpeg' || effectiveType === 'image' ? (
            <img
              key={imageUrl}
              src={imageUrl}
              alt={`Tangkapan langsung ${camera.name}`}
              onLoad={() => setStatusText('Snapshot / MJPEG live aktif')}
              onError={() => setStreamError('Gambar tidak dapat dimuat dari sumber kamera.')}
            />
          ) : portalUrl ? (
            <iframe
              key={`${portalUrl}-${refreshNonce}`}
              src={portalUrl}
              title={`Stream CCTV ${camera.name}`}
              allow="autoplay; fullscreen"
              referrerPolicy="no-referrer"
            />
          ) : (
            <div style={{ color: '#cbd5e1', textAlign: 'center', padding: 24 }}>
              URL stream tidak tersedia untuk saluran ini.
            </div>
          )}

          {streamError && playMode === 'stream' && (
            <div
              style={{
                position: 'absolute',
                inset: 0,
                background: 'rgba(11, 17, 22, 0.88)',
                color: '#f8fafc',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center',
                gap: 10,
                padding: 24,
                textAlign: 'center',
              }}
            >
              <AlertTriangle size={28} style={{ color: '#fbbf24' }} />
              <div style={{ fontWeight: 700 }}>{streamError}</div>
              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', justifyContent: 'center' }}>
                <button type="button" className="btn btn-primary btn-sm" onClick={forceReload}>
                  <RefreshCw size={14} /> Coba Ulang
                </button>
                {hasPortal && (
                  <button type="button" className="btn btn-secondary btn-sm" onClick={() => setPlayMode('portal')}>
                    Buka Mode Portal
                  </button>
                )}
              </div>
            </div>
          )}
        </div>

        {/* Status & AI Analyzer bar */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 12,
            flexWrap: 'wrap',
            fontSize: '0.8rem',
            color: 'var(--text-secondary)',
          }}
        >
          <span>{aiEnabled && aiReport ? aiReport : statusText}</span>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
            <button
              type="button"
              className={`btn btn-sm ${aiEnabled ? 'btn-primary' : 'btn-secondary'}`}
              onClick={() => setAiEnabled((v) => !v)}
            >
              <Activity size={14} /> {aiEnabled ? 'AI Gerak Aktif' : 'Analisis Gerak'}
            </button>
            <button
              type="button"
              className={`btn btn-sm ${watch30s ? 'btn-primary' : 'btn-secondary'}`}
              onClick={() => setWatch30s((v) => !v)}
            >
              <Timer size={14} /> {watch30s ? 'Auto 30dtk On' : 'Pantau 30dtk'}
            </button>
            <button type="button" className="btn btn-sm btn-secondary" onClick={forceReload}>
              <RefreshCw size={14} /> Segarkan
            </button>
          </div>
        </div>
      </div>

      <div className="modal-footer">
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
          <button
            type="button"
            className={`btn btn-sm ${isFavorite ? 'btn-primary' : 'btn-secondary'}`}
            onClick={() => onToggleFavorite(camera.id)}
          >
            <Heart size={14} fill={isFavorite ? 'currentColor' : 'none'} />
            {isFavorite ? 'Tersimpan di Favorit' : 'Simpan Favorit'}
          </button>
          <button
            type="button"
            className="btn btn-sm btn-secondary"
            onClick={() => {
              onClose();
              onJumpMap(camera);
            }}
          >
            <MapPin size={14} /> Lihat di Peta
          </button>
        </div>
        {camera.srcPage && (
          <a
            href={camera.srcPage}
            target="_blank"
            rel="noopener noreferrer"
            className="btn btn-sm btn-ghost"
          >
            Sumber Asli <ExternalLink size={13} />
          </a>
        )}
      </div>
    </FocusTrapOverlay>
  );
}
