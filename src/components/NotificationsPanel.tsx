import React from 'react';
import { Bell, CheckCheck, MapPin, X } from 'lucide-react';
import { useApp } from '../store/AppContext';
import { formatRelativeTime } from '../services/format';
import { FocusTrapOverlay } from './FocusTrapOverlay';

export function NotificationsPanel() {
  const {
    notifications,
    markAllNotificationsRead,
    setNotificationsOpen,
    focusMapAt,
    reducedMotion,
  } = useApp();

  const close = () => setNotificationsOpen(false);

  return (
    <FocusTrapOverlay variant="drawer" ariaLabel="Panel notifikasi dan alert intel" onClose={close} reduced={reducedMotion}>
      <div className="modal-header">
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <Bell size={18} style={{ color: 'var(--accent)' }} />
          <h2 className="card-title">Notifikasi & Alert Live</h2>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          <button type="button" className="btn btn-sm btn-ghost" onClick={markAllNotificationsRead}>
            <CheckCheck size={14} /> Tandai dibaca
          </button>
          <button type="button" className="icon-btn" onClick={close} aria-label="Tutup notifikasi">
            <X size={18} />
          </button>
        </div>
      </div>

      <div className="modal-body" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
        {notifications.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '40px 16px', color: 'var(--text-muted)' }}>
            Belum ada notifikasi baru.
          </div>
        ) : (
          notifications.map((n) => (
            <div
              key={n.id}
              className="surface-card"
              style={{
                padding: 14,
                background: n.read ? 'var(--bg-surface)' : 'var(--bg-surface-alt)',
                borderColor: n.read ? 'var(--border-subtle)' : 'var(--border-accent)',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 8 }}>
                <div style={{ fontWeight: 700, fontSize: '0.88rem', color: 'var(--text-primary)' }}>{n.title}</div>
                <span style={{ fontSize: '0.73rem', color: 'var(--text-muted)', whiteSpace: 'nowrap' }}>
                  {formatRelativeTime(n.time)}
                </span>
              </div>
              <p style={{ fontSize: '0.82rem', color: 'var(--text-secondary)', marginTop: 4 }}>{n.detail}</p>
              {typeof n.lat === 'number' && typeof n.lng === 'number' && (
                <button
                  type="button"
                  className="btn btn-sm btn-secondary"
                  style={{ marginTop: 10 }}
                  onClick={() => {
                    close();
                    focusMapAt(n.lat as number, n.lng as number, 9, n.title);
                  }}
                >
                  <MapPin size={13} /> Fokus di Peta
                </button>
              )}
            </div>
          ))
        )}
      </div>
    </FocusTrapOverlay>
  );
}
