import React from 'react';
import { CheckCircle2, AlertTriangle, Info, X } from 'lucide-react';
import { useApp } from '../store/AppContext';

export function ToastStack() {
  const { toasts, dismissToast } = useApp();
  if (!toasts.length) return null;

  return (
    <div className="toast-stack" role="status" aria-live="polite">
      {toasts.map((t) => {
        const icon =
          t.tone === 'ok' ? (
            <CheckCircle2 size={16} style={{ color: 'var(--status-ok)', flexShrink: 0 }} />
          ) : t.tone === 'danger' || t.tone === 'warn' ? (
            <AlertTriangle size={16} style={{ color: 'var(--status-warn)', flexShrink: 0 }} />
          ) : (
            <Info size={16} style={{ color: 'var(--accent)', flexShrink: 0 }} />
          );

        return (
          <div key={t.id} className="toast-item">
            {icon}
            <span style={{ flex: 1 }}>{t.message}</span>
            <button
              type="button"
              onClick={() => dismissToast(t.id)}
              aria-label="Tutup pesan"
              style={{ color: 'var(--text-muted)', padding: 2 }}
            >
              <X size={14} />
            </button>
          </div>
        );
      })}
    </div>
  );
}
