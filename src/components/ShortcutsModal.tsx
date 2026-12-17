import React from 'react';
import { Keyboard, X } from 'lucide-react';
import { useApp } from '../store/AppContext';
import { FocusTrapOverlay } from './FocusTrapOverlay';

const SHORTCUTS = [
  { keys: 'Ctrl / ⌘ + K', desc: 'Buka Pencarian Global (5.470 kamera, RECON, aksi)' },
  { keys: 'O', desc: 'Peta Live: Buka / tutup OI Command Bar' },
  { keys: 'F / E / S / D', desc: 'Peta Live: Toggle Penerbangan, Gempa, Satelit, Siang/Malam' },
  { keys: '?', desc: 'Tampilkan atau tutup daftar pintasan keyboard' },
  { keys: 'Esc', desc: 'Tutup modal, drawer, pemutar kamera, atau pencarian' },
  { keys: '← / →', desc: 'Navigasi antar tab kategori & tab analitik' },
];

export function ShortcutsModal() {
  const { setShortcutsOpen, reducedMotion } = useApp();
  const close = () => setShortcutsOpen(false);

  return (
    <FocusTrapOverlay variant="modal" compact ariaLabel="Pintasan Keyboard" onClose={close} reduced={reducedMotion}>
      <div className="modal-header">
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <Keyboard size={18} style={{ color: 'var(--accent)' }} />
          <h2 className="card-title">Pintasan Keyboard</h2>
        </div>
        <button type="button" className="icon-btn" onClick={close} aria-label="Tutup pintasan keyboard">
          <X size={18} />
        </button>
      </div>

      <div className="modal-body" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
        {SHORTCUTS.map((s) => (
          <div
            key={s.keys}
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: 14,
              padding: '10px 12px',
              borderRadius: 'var(--radius-sm)',
              background: 'var(--bg-surface-alt)',
              border: '1px solid var(--border-subtle)',
            }}
          >
            <span style={{ fontSize: '0.86rem', color: 'var(--text-secondary)' }}>{s.desc}</span>
            <kbd className="kbd-hint" style={{ marginLeft: 0, whiteSpace: 'nowrap' }}>
              {s.keys}
            </kbd>
          </div>
        ))}
      </div>
    </FocusTrapOverlay>
  );
}
