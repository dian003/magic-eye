import React from 'react';
import {
  Activity,
  ExternalLink,
  Heart,
  MapPin,
  Play,
  Snowflake,
  X,
} from 'lucide-react';
import type { Camera, CameraStatusCheck } from '../store/types';
import { formatCoords, getPrimaryProtocol } from '../services/format';
import { FocusTrapOverlay } from './FocusTrapOverlay';
import { CameraCard3D } from './CameraCard3D';

interface CameraDetailDrawerProps {
  camera: Camera;
  isFavorite: boolean;
  isFrozen: boolean;
  status?: CameraStatusCheck;
  reduced: boolean;
  onPlay: (cam: Camera) => void;
  onToggleFavorite: (id: string) => void;
  onToggleFreeze: (id: string) => void;
  onCheckLive: (cam: Camera) => void;
  onJumpMap: (cam: Camera) => void;
  onClose: () => void;
}

export function CameraDetailDrawer({
  camera,
  isFavorite,
  isFrozen,
  status,
  reduced,
  onPlay,
  onToggleFavorite,
  onToggleFreeze,
  onCheckLive,
  onJumpMap,
  onClose,
}: CameraDetailDrawerProps) {
  const protocol = getPrimaryProtocol(camera);

  return (
    <FocusTrapOverlay variant="drawer" ariaLabel={`Detail kamera ${camera.name}`} onClose={onClose} reduced={reduced}>
      <div className="modal-header">
        <div style={{ minWidth: 0 }}>
          <h2 className="card-title" style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
            {camera.name}
          </h2>
          <div className="meta-inline">
            <span>{camera.category}</span>
            <span>·</span>
            <span>{camera.srcName || camera.src.toUpperCase()}</span>
          </div>
        </div>
        <button type="button" className="icon-btn" onClick={onClose} aria-label="Tutup panel detail kamera">
          <X size={18} />
        </button>
      </div>

      <div className="modal-body" style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
        <CameraCard3D
          camera={camera}
          reduced={reduced}
          frozen={isFrozen}
          onPlay={(c) => {
            onClose();
            onPlay(c);
          }}
        />

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
          <button
            type="button"
            className="btn btn-primary"
            disabled={isFrozen}
            onClick={() => {
              onClose();
              onPlay(camera);
            }}
          >
            <Play size={15} fill="currentColor" /> Tonton Live
          </button>
          <button
            type="button"
            className="btn btn-secondary"
            onClick={() => onToggleFreeze(camera.id)}
          >
            <Snowflake size={15} /> {isFrozen ? 'Aktifkan Lagi' : 'Jeda Kartu'}
          </button>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
          <div className="surface-card" style={{ padding: 12 }}>
            <div style={{ fontSize: '0.73rem', color: 'var(--text-muted)' }}>Wilayah</div>
            <div style={{ fontWeight: 700, fontSize: '0.88rem', marginTop: 2 }}>{camera.region || camera.category}</div>
          </div>
          <div className="surface-card" style={{ padding: 12 }}>
            <div style={{ fontSize: '0.73rem', color: 'var(--text-muted)' }}>Protokol Utama</div>
            <div style={{ fontWeight: 700, fontSize: '0.88rem', marginTop: 2 }}>
              {protocol} · {camera.channels?.length || 1} saluran
            </div>
          </div>
          <div className="surface-card" style={{ padding: 12, gridColumn: '1 / -1' }}>
            <div style={{ fontSize: '0.73rem', color: 'var(--text-muted)' }}>Koordinat Geografis</div>
            <div className="mono" style={{ fontWeight: 600, fontSize: '0.84rem', marginTop: 2 }}>
              {formatCoords(camera.lat, camera.lng)}
            </div>
          </div>
        </div>

        {/* Live probe check */}
        <div className="surface-card" style={{ padding: 14, display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10 }}>
          <div>
            <div style={{ fontSize: '0.8rem', fontWeight: 700 }}>Status Ketersediaan Stream</div>
            <div style={{ fontSize: '0.77rem', color: 'var(--text-muted)', marginTop: 2 }}>
              {status?.state === 'checking'
                ? 'Memeriksa respons stream...'
                : status?.state === 'online'
                ? 'Terverifikasi aktif merespons'
                : status?.state === 'offline'
                ? 'Tidak merespons saat ini (coba Mode Portal)'
                : 'Belum diperiksa pada sesi ini'}
            </div>
          </div>
          <button
            type="button"
            className="btn btn-sm btn-secondary"
            disabled={status?.state === 'checking'}
            onClick={() => onCheckLive(camera)}
          >
            <Activity size={14} /> Cek Live
          </button>
        </div>

        {/* Channel list */}
        <div>
          <div style={{ fontSize: '0.78rem', fontWeight: 700, color: 'var(--text-muted)', marginBottom: 8 }}>
            Saluran & Sudut Kamera ({camera.channels?.length || 0})
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
            {(camera.channels || []).map((ch, idx) => (
              <div
                key={idx}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  padding: '9px 12px',
                  borderRadius: 'var(--radius-sm)',
                  border: '1px solid var(--border-subtle)',
                  background: 'var(--bg-surface-alt)',
                  fontSize: '0.82rem',
                }}
              >
                <span style={{ fontWeight: 600 }}>{ch.label || `Kamera ${idx + 1}`}</span>
                <span className="mono" style={{ fontSize: '0.74rem', color: 'var(--text-muted)' }}>
                  {String(ch.type || 'stream').toUpperCase()}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="modal-footer">
        <button
          type="button"
          className={`btn btn-sm ${isFavorite ? 'btn-primary' : 'btn-secondary'}`}
          onClick={() => onToggleFavorite(camera.id)}
        >
          <Heart size={14} fill={isFavorite ? 'currentColor' : 'none'} />
          {isFavorite ? 'Favorit' : 'Simpan'}
        </button>
        <div style={{ display: 'flex', gap: 8 }}>
          <button
            type="button"
            className="btn btn-sm btn-secondary"
            onClick={() => {
              onClose();
              onJumpMap(camera);
            }}
          >
            <MapPin size={14} /> Fokus Peta
          </button>
          {camera.srcPage && (
            <a href={camera.srcPage} target="_blank" rel="noopener noreferrer" className="btn btn-sm btn-ghost">
              Portal <ExternalLink size={13} />
            </a>
          )}
        </div>
      </div>
    </FocusTrapOverlay>
  );
}
