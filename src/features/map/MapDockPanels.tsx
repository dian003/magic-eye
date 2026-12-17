import React from 'react';
import {
  Camera as CameraIcon,
  Compass,
  Crosshair,
  Download,
  MapPin,
  Navigation,
  Pentagon,
  Plane,
  Radar,
  Route,
  Ruler,
  Save,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import type { Camera } from '../../store/types';
import type { ProximityContact, ProximityRosterResult } from '../../services/spatial';
import { compassLabel, computeBearingDeg, computePolylineDistanceKm } from '../../services/spatial';
import type { RouteDirectionsResult } from '../../services/api';
import { formatCoords } from '../../services/format';
import {
  PRESET_AREAS,
  computePolygonAreaKm2,
  type LatLngTuple,
  type OiCommandAction,
  type SavedArea,
} from '../../services/osiris';

export const PROXIMITY_RADII = [5, 25, 100, 250, 500, 1000] as const;

export interface RoutePreset {
  id: string;
  label: string;
  from: { name: string; lat: number; lng: number };
  to: { name: string; lat: number; lng: number };
}

export const ROUTE_PRESETS: RoutePreset[] = [
  {
    id: 'pasarrebo-hi',
    label: 'Pasar Rebo → Bundaran HI',
    from: { name: 'Pasar Rebo', lat: -6.308, lng: 106.8685 },
    to: { name: 'Bundaran HI', lat: -6.195, lng: 106.823 },
  },
  {
    id: 'bekasi-semanggi',
    label: 'Bekasi Barat → Semanggi',
    from: { name: 'Bekasi Barat', lat: -6.2485, lng: 106.9905 },
    to: { name: 'Simpang Semanggi', lat: -6.2216, lng: 106.8141 },
  },
  {
    id: 'tangerang-monas',
    label: 'Tangerang → Monas',
    from: { name: 'Kota Tangerang', lat: -6.1783, lng: 106.6319 },
    to: { name: 'Monas Jakarta', lat: -6.1754, lng: 106.8272 },
  },
];

interface ProximityPanelProps {
  center: { lat: number; lng: number };
  radiusKm: number;
  onRadiusChange: (km: number) => void;
  roster: ProximityRosterResult;
  onScanHere: () => void;
  onSelectContact: (contact: ProximityContact) => void;
}

export function ProximityPanel({
  center,
  radiusKm,
  onRadiusChange,
  roster,
  onScanHere,
  onSelectContact,
}: ProximityPanelProps) {
  const kindMeta: Record<ProximityContact['kind'], { label: string; color: string }> = {
    camera: { label: 'CCTV', color: 'var(--accent)' },
    flight: { label: 'Sipil', color: '#0284c7' },
    milFlight: { label: 'Militer', color: '#dc2626' },
    quake: { label: 'Gempa', color: '#d97706' },
    bus: { label: 'Bus TJ', color: '#0369a1' },
    wildlife: { label: 'Satwa', color: '#15803d' },
    alert: { label: 'Alert', color: '#7c3aed' },
  };

  return (
    <div style={{ flex: 1, overflowY: 'auto', padding: '10px 12px', display: 'flex', flexDirection: 'column', gap: 10 }}>
      <div
        style={{
          padding: '10px 12px',
          borderRadius: 'var(--radius-sm)',
          background: 'var(--bg-surface)',
          border: '1px solid var(--border-subtle)',
          display: 'flex',
          flexDirection: 'column',
          gap: 8,
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <span style={{ fontWeight: 700, fontSize: '0.82rem', display: 'inline-flex', alignItems: 'center', gap: 6 }}>
            <Radar size={14} style={{ color: 'var(--accent)' }} /> Radar Proksimitas
          </span>
          <button type="button" className="btn btn-sm btn-secondary" onClick={onScanHere} style={{ height: 26, fontSize: '0.72rem' }}>
            <Crosshair size={12} /> Pusat Peta
          </button>
        </div>

        <div className="mono" style={{ fontSize: '0.71rem', color: 'var(--text-muted)' }}>
          Pusat: {formatCoords(center.lat, center.lng)}
        </div>

        <div style={{ display: 'flex', gap: 4, flexWrap: 'wrap' }}>
          {PROXIMITY_RADII.map((km) => (
            <button
              key={km}
              type="button"
              className={`btn btn-sm ${radiusKm === km ? 'btn-primary' : 'btn-ghost'}`}
              style={{ height: 26, padding: '0 8px', fontSize: '0.72rem' }}
              onClick={() => onRadiusChange(km)}
            >
              {km} km
            </button>
          ))}
        </div>

        <div className="meta-inline" style={{ fontSize: '0.72rem', gap: 8 }}>
          <span><strong>{roster.byKind.camera}</strong> CCTV</span>
          <span>·</span>
          <span><strong>{roster.byKind.flight + roster.byKind.milFlight}</strong> Pesawat</span>
          <span>·</span>
          <span><strong>{roster.byKind.quake}</strong> Gempa</span>
          <span>·</span>
          <span><strong>{roster.byKind.bus}</strong> TJ</span>
        </div>
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: 5 }}>
        {roster.contacts.length === 0 ? (
          <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)', padding: '14px 4px', textAlign: 'center' }}>
            Tidak ada kontak aktif dalam radius {radiusKm} km. Perbesar radius atau geser peta.
          </div>
        ) : (
          roster.contacts.slice(0, 40).map((c) => {
            const meta = kindMeta[c.kind];
            return (
              <button
                key={c.id}
                type="button"
                onClick={() => onSelectContact(c)}
                style={{
                  textAlign: 'left',
                  padding: '8px 10px',
                  borderRadius: 'var(--radius-sm)',
                  background: 'var(--bg-surface)',
                  border: '1px solid var(--border-subtle)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: 8,
                }}
              >
                <div style={{ minWidth: 0 }}>
                  <div style={{ fontSize: '0.8rem', fontWeight: 700, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                    {c.title}
                  </div>
                  <div style={{ fontSize: '0.71rem', color: 'var(--text-muted)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                    <span style={{ color: meta.color, fontWeight: 700 }}>{meta.label}</span> · {c.subtitle}
                  </div>
                </div>
                <span className="mono tabular-nums" style={{ fontSize: '0.72rem', color: 'var(--text-secondary)', flexShrink: 0 }}>
                  {c.distanceKm < 10 ? c.distanceKm.toFixed(1) : Math.round(c.distanceKm)} km
                </span>
              </button>
            );
          })
        )}
      </div>
    </div>
  );
}

interface RoutePanelProps {
  fromText: string;
  toText: string;
  onFromTextChange: (v: string) => void;
  onToTextChange: (v: string) => void;
  onRunRoute: (e: React.FormEvent) => void;
  onSelectPreset: (preset: RoutePreset) => void;
  onClearRoute: () => void;
  loading: boolean;
  routeResult: RouteDirectionsResult | null;
  routeCameras: Array<{ camera: Camera; distanceKm: number }>;
  onOpenCamera: (cam: Camera) => void;
}

export function RoutePanel({
  fromText,
  toText,
  onFromTextChange,
  onToTextChange,
  onRunRoute,
  onSelectPreset,
  onClearRoute,
  loading,
  routeResult,
  routeCameras,
  onOpenCamera,
}: RoutePanelProps) {
  return (
    <div style={{ flex: 1, overflowY: 'auto', padding: '10px 12px', display: 'flex', flexDirection: 'column', gap: 10 }}>
      <form
        onSubmit={onRunRoute}
        style={{
          padding: '10px 12px',
          borderRadius: 'var(--radius-sm)',
          background: 'var(--bg-surface)',
          border: '1px solid var(--border-subtle)',
          display: 'flex',
          flexDirection: 'column',
          gap: 8,
        }}
      >
        <div style={{ fontWeight: 700, fontSize: '0.82rem', display: 'inline-flex', alignItems: 'center', gap: 6 }}>
          <Route size={14} style={{ color: 'var(--accent)' }} /> Rute OSRM + CCTV Sepanjang Jalan
        </div>

        <input
          type="text"
          className="input-field"
          style={{ height: 32, fontSize: '0.78rem' }}
          placeholder="Asal (mis: Pasar Rebo Jakarta)"
          aria-label="Titik asal rute"
          value={fromText}
          onChange={(e) => onFromTextChange(e.target.value)}
        />
        <input
          type="text"
          className="input-field"
          style={{ height: 32, fontSize: '0.78rem' }}
          placeholder="Tujuan (mis: Bundaran HI Jakarta)"
          aria-label="Titik tujuan rute"
          value={toText}
          onChange={(e) => onToTextChange(e.target.value)}
        />

        <div style={{ display: 'flex', gap: 6 }}>
          <button type="submit" className="btn btn-sm btn-primary" style={{ flex: 1 }} disabled={loading}>
            <Navigation size={13} /> {loading ? 'Menghitung...' : 'Cari Rute & CCTV'}
          </button>
          {routeResult && (
            <button type="button" className="btn btn-sm btn-secondary" onClick={onClearRoute} aria-label="Hapus rute">
              <Trash2 size={13} />
            </button>
          )}
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 4, marginTop: 2 }}>
          <span style={{ fontSize: '0.7rem', color: 'var(--text-muted)', fontWeight: 600 }}>Preset cepat:</span>
          {ROUTE_PRESETS.map((p) => (
            <button
              key={p.id}
              type="button"
              className="btn btn-sm btn-ghost"
              style={{ justifyContent: 'flex-start', height: 26, fontSize: '0.74rem', padding: '0 6px' }}
              onClick={() => onSelectPreset(p)}
            >
              <MapPin size={12} /> {p.label}
            </button>
          ))}
        </div>
      </form>

      {routeResult && (
        <div
          style={{
            padding: '10px 12px',
            borderRadius: 'var(--radius-sm)',
            background: 'var(--accent-soft)',
            border: '1px solid var(--border-accent)',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
          }}
        >
          <div>
            <div style={{ fontWeight: 800, fontSize: '0.9rem' }} className="tabular-nums">
              {routeResult.distanceKm} km · ~{routeResult.durationMin} mnt
            </div>
            <div style={{ fontSize: '0.72rem', color: 'var(--text-secondary)' }}>
              {routeCameras.length} CCTV terdeteksi di sepanjang koridor rute
            </div>
          </div>
          <CameraIcon size={16} style={{ color: 'var(--accent)' }} />
        </div>
      )}

      {routeCameras.length > 0 && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 5 }}>
          {routeCameras.map(({ camera, distanceKm }) => (
            <button
              key={camera.id}
              type="button"
              onClick={() => onOpenCamera(camera)}
              style={{
                textAlign: 'left',
                padding: '8px 10px',
                borderRadius: 'var(--radius-sm)',
                background: 'var(--bg-surface)',
                border: '1px solid var(--border-subtle)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: 8,
              }}
            >
              <div style={{ minWidth: 0 }}>
                <div style={{ fontSize: '0.8rem', fontWeight: 700, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                  {camera.name}
                </div>
                <div style={{ fontSize: '0.71rem', color: 'var(--text-muted)' }}>
                  {camera.category} · {(distanceKm * 1000).toFixed(0)} m dari jalur
                </div>
              </div>
              <span style={{ fontSize: '0.72rem', fontWeight: 700, color: 'var(--accent)' }}>Putar</span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

interface MeasurePanelProps {
  measureActive: boolean;
  onToggleMeasure: () => void;
  points: Array<[number, number]>;
  onUndo: () => void;
  onClear: () => void;
}

export function MeasurePanel({ measureActive, onToggleMeasure, points, onUndo, onClear }: MeasurePanelProps) {
  const totalKm = computePolylineDistanceKm(points);
  const totalNm = Math.round(totalKm * 0.539957 * 100) / 100;
  const lastBearing =
    points.length >= 2 ? computeBearingDeg(points[points.length - 2], points[points.length - 1]) : null;

  return (
    <div style={{ flex: 1, overflowY: 'auto', padding: '10px 12px', display: 'flex', flexDirection: 'column', gap: 10 }}>
      <div
        style={{
          padding: '10px 12px',
          borderRadius: 'var(--radius-sm)',
          background: 'var(--bg-surface)',
          border: '1px solid var(--border-subtle)',
          display: 'flex',
          flexDirection: 'column',
          gap: 10,
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <span style={{ fontWeight: 700, fontSize: '0.82rem', display: 'inline-flex', alignItems: 'center', gap: 6 }}>
            <Ruler size={14} style={{ color: 'var(--accent)' }} /> Ukur Jarak & Azimut
          </span>
          <button
            type="button"
            className={`btn btn-sm ${measureActive ? 'btn-primary' : 'btn-secondary'}`}
            onClick={onToggleMeasure}
          >
            {measureActive ? 'Aktif (Klik Peta)' : 'Mulai Ukur'}
          </button>
        </div>

        <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)', lineHeight: 1.45 }}>
          Aktifkan mode ukur lalu klik beberapa titik di peta untuk menghitung jarak geodesik (km / mil laut) dan sudut kompas.
        </p>

        <div
          style={{
            display: 'grid',
            gridTemplateColumns: '1fr 1fr',
            gap: 8,
            padding: 10,
            borderRadius: 'var(--radius-sm)',
            background: 'var(--bg-surface-alt)',
          }}
        >
          <div>
            <div style={{ fontSize: '0.68rem', color: 'var(--text-muted)' }}>Total Jarak</div>
            <div className="mono tabular-nums" style={{ fontWeight: 800, fontSize: '1rem' }}>
              {totalKm} km
            </div>
            <div className="mono" style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>
              {totalNm} nm
            </div>
          </div>
          <div>
            <div style={{ fontSize: '0.68rem', color: 'var(--text-muted)' }}>Azimut Terakhir</div>
            <div className="mono tabular-nums" style={{ fontWeight: 800, fontSize: '1rem' }}>
              {lastBearing != null ? `${lastBearing}° ${compassLabel(lastBearing)}` : '—'}
            </div>
            <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>{points.length} titik ukur</div>
          </div>
        </div>

        <div style={{ display: 'flex', gap: 6 }}>
          <button type="button" className="btn btn-sm btn-secondary" style={{ flex: 1 }} onClick={onUndo} disabled={points.length === 0}>
            Hapus Titik Terakhir
          </button>
          <button type="button" className="btn btn-sm btn-ghost" onClick={onClear} disabled={points.length === 0}>
            Reset
          </button>
        </div>
      </div>

      {points.length > 0 && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
          {points.map((pt, idx) => (
            <div
              key={`${pt[0]}-${pt[1]}-${idx}`}
              style={{
                padding: '6px 10px',
                borderRadius: 'var(--radius-sm)',
                background: 'var(--bg-surface)',
                border: '1px solid var(--border-subtle)',
                display: 'flex',
                justifyContent: 'space-between',
                fontSize: '0.74rem',
              }}
            >
              <span style={{ fontWeight: 700 }}>Titik #{idx + 1}</span>
              <span className="mono" style={{ color: 'var(--text-muted)' }}>
                {formatCoords(pt[0], pt[1])}
              </span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export interface LockedTarget {
  id: string;
  kindLabel: string;
  title: string;
  subtitle: string;
  lat: number;
  lng: number;
  metrics: Array<{ label: string; value: string }>;
}

export function TargetLockHud({
  target,
  onScanProximity,
  onUnlock,
}: {
  target: LockedTarget;
  onScanProximity: (lat: number, lng: number) => void;
  onUnlock: () => void;
}) {
  return (
    <div className="map-target-hud" role="region" aria-label="Telemetri target terkunci">
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
        <div style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
          <Plane size={14} style={{ color: 'var(--accent)' }} />
          <span style={{ fontSize: '0.72rem', fontWeight: 800, color: 'var(--accent)', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
            Target Lock · {target.kindLabel}
          </span>
        </div>
        <button type="button" className="btn btn-sm btn-ghost" style={{ height: 24, padding: '0 6px', fontSize: '0.72rem' }} onClick={onUnlock}>
          Lepas
        </button>
      </div>
      <div>
        <div style={{ fontWeight: 800, fontSize: '0.94rem' }}>{target.title}</div>
        <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{target.subtitle}</div>
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', gap: 6 }}>
        {target.metrics.map((m) => (
          <div
            key={m.label}
            style={{
              padding: '6px 8px',
              borderRadius: 'var(--radius-sm)',
              background: 'var(--bg-surface-alt)',
            }}
          >
            <div style={{ fontSize: '0.65rem', color: 'var(--text-muted)' }}>{m.label}</div>
            <div className="mono tabular-nums" style={{ fontSize: '0.76rem', fontWeight: 700 }}>
              {m.value}
            </div>
          </div>
        ))}
      </div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
        <span className="mono" style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>
          {formatCoords(target.lat, target.lng)}
        </span>
        <button
          type="button"
          className="btn btn-sm btn-primary"
          style={{ height: 28, fontSize: '0.73rem' }}
          onClick={() => onScanProximity(target.lat, target.lng)}
        >
          <Compass size={12} /> Scan Proksimitas
        </button>
      </div>
    </div>
  );
}

interface AreaPanelProps {
  drawActive: boolean;
  onToggleDraw: () => void;
  points: LatLngTuple[];
  areaName: string;
  onAreaNameChange: (v: string) => void;
  camerasInside: Camera[];
  savedAreas: SavedArea[];
  onUndo: () => void;
  onClear: () => void;
  onSaveArea: () => void;
  onExportGeoJson: () => void;
  onLoadPreset: (name: string, pts: LatLngTuple[]) => void;
  onDeleteSaved: (id: string) => void;
  onOpenCamera: (cam: Camera) => void;
}

export function AreaPanel({
  drawActive,
  onToggleDraw,
  points,
  areaName,
  onAreaNameChange,
  camerasInside,
  savedAreas,
  onUndo,
  onClear,
  onSaveArea,
  onExportGeoJson,
  onLoadPreset,
  onDeleteSaved,
  onOpenCamera,
}: AreaPanelProps) {
  const areaKm2 = computePolygonAreaKm2(points);

  return (
    <div style={{ flex: 1, overflowY: 'auto', padding: '10px 12px', display: 'flex', flexDirection: 'column', gap: 10 }}>
      <div
        style={{
          padding: '10px 12px',
          borderRadius: 'var(--radius-sm)',
          background: 'var(--bg-surface)',
          border: '1px solid var(--border-subtle)',
          display: 'flex',
          flexDirection: 'column',
          gap: 8,
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 6 }}>
          <span style={{ fontWeight: 700, fontSize: '0.82rem', display: 'inline-flex', alignItems: 'center', gap: 6 }}>
            <Pentagon size={14} style={{ color: 'var(--accent)' }} /> Area Pantauan & GeoJSON
          </span>
          <button
            type="button"
            className={`btn btn-sm ${drawActive ? 'btn-primary' : 'btn-secondary'}`}
            onClick={onToggleDraw}
          >
            {drawActive ? 'Klik Peta...' : 'Gambar Area'}
          </button>
        </div>

        <p style={{ fontSize: '0.73rem', color: 'var(--text-muted)', lineHeight: 1.45 }}>
          Klik minimal 3 titik di peta untuk membentuk poligon pantauan CCTV, simpan area, atau unduh file GeoJSON (RFC 7946).
        </p>

        <input
          type="text"
          className="input-field"
          style={{ height: 32, fontSize: '0.78rem' }}
          placeholder="Nama area (mis: Zona Sudirman–Kuningan)"
          aria-label="Nama area pantauan"
          value={areaName}
          onChange={(e) => onAreaNameChange(e.target.value)}
        />

        <div
          style={{
            display: 'grid',
            gridTemplateColumns: '1fr 1fr',
            gap: 8,
            padding: 8,
            borderRadius: 'var(--radius-sm)',
            background: 'var(--bg-surface-alt)',
          }}
        >
          <div>
            <div style={{ fontSize: '0.67rem', color: 'var(--text-muted)' }}>Luas Poligon</div>
            <div className="mono tabular-nums" style={{ fontWeight: 800, fontSize: '0.94rem' }}>
              {areaKm2} km²
            </div>
          </div>
          <div>
            <div style={{ fontSize: '0.67rem', color: 'var(--text-muted)' }}>CCTV Di Dalam</div>
            <div className="mono tabular-nums" style={{ fontWeight: 800, fontSize: '0.94rem', color: 'var(--accent)' }}>
              {camerasInside.length} kamera
            </div>
          </div>
        </div>

        <div style={{ display: 'flex', gap: 5, flexWrap: 'wrap' }}>
          <button type="button" className="btn btn-sm btn-primary" style={{ flex: 1 }} onClick={onSaveArea} disabled={points.length < 3}>
            <Save size={12} /> Simpan
          </button>
          <button type="button" className="btn btn-sm btn-secondary" style={{ flex: 1 }} onClick={onExportGeoJson} disabled={points.length < 3}>
            <Download size={12} /> GeoJSON
          </button>
          <button type="button" className="btn btn-sm btn-ghost" onClick={onUndo} disabled={points.length === 0}>
            Undo
          </button>
          <button type="button" className="btn btn-sm btn-ghost" onClick={onClear} disabled={points.length === 0}>
            Reset
          </button>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 4, marginTop: 2 }}>
          <span style={{ fontSize: '0.69rem', color: 'var(--text-muted)', fontWeight: 600 }}>Preset area cepat:</span>
          {PRESET_AREAS.map((pr) => (
            <button
              key={pr.id}
              type="button"
              className="btn btn-sm btn-ghost"
              style={{
                justifyContent: 'flex-start',
                height: 26,
                fontSize: '0.72rem',
                padding: '0 6px',
                width: '100%',
                overflow: 'hidden',
              }}
              onClick={() => onLoadPreset(pr.name, pr.points)}
            >
              <Pentagon size={11} style={{ flexShrink: 0 }} />
              <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                {pr.name}
              </span>
            </button>
          ))}
        </div>
      </div>

      {savedAreas.length > 0 && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 5 }}>
          <span style={{ fontSize: '0.72rem', fontWeight: 700, color: 'var(--text-muted)' }}>
            Area Tersimpan ({savedAreas.length})
          </span>
          {savedAreas.map((sa) => (
            <div
              key={sa.id}
              style={{
                padding: '7px 10px',
                borderRadius: 'var(--radius-sm)',
                background: 'var(--bg-surface)',
                border: '1px solid var(--border-subtle)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: 8,
              }}
            >
              <button
                type="button"
                onClick={() => onLoadPreset(sa.name, sa.points)}
                style={{ textAlign: 'left', flex: 1, minWidth: 0 }}
              >
                <div style={{ fontSize: '0.78rem', fontWeight: 700, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                  {sa.name}
                </div>
                <div className="mono" style={{ fontSize: '0.69rem', color: 'var(--text-muted)' }}>
                  {sa.areaKm2} km² · {sa.cameraCount} CCTV
                </div>
              </button>
              <button
                type="button"
                className="btn btn-sm btn-ghost"
                style={{ height: 24, padding: '0 6px' }}
                onClick={() => onDeleteSaved(sa.id)}
                aria-label={`Hapus area ${sa.name}`}
              >
                <Trash2 size={12} />
              </button>
            </div>
          ))}
        </div>
      )}

      {camerasInside.length > 0 && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 5 }}>
          <span style={{ fontSize: '0.72rem', fontWeight: 700, color: 'var(--text-muted)' }}>
            Kamera Dalam Poligon ({camerasInside.length})
          </span>
          {camerasInside.slice(0, 24).map((cam) => (
            <button
              key={cam.id}
              type="button"
              onClick={() => onOpenCamera(cam)}
              style={{
                textAlign: 'left',
                padding: '7px 10px',
                borderRadius: 'var(--radius-sm)',
                background: 'var(--bg-surface)',
                border: '1px solid var(--border-subtle)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: 8,
              }}
            >
              <div style={{ minWidth: 0 }}>
                <div style={{ fontSize: '0.78rem', fontWeight: 700, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                  {cam.name}
                </div>
                <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>{cam.category}</div>
              </div>
              <span style={{ fontSize: '0.71rem', fontWeight: 700, color: 'var(--accent)' }}>Putar</span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

interface OiCommandBarProps {
  queryText: string;
  onQueryChange: (v: string) => void;
  onRun: (raw?: string) => void;
  lastAction: OiCommandAction | null;
  onClose: () => void;
}

const OI_SUGGESTIONS = [
  'gempa di Jakarta',
  'konflik Laut Merah',
  'terminator malam',
  'telegram Ukraina',
  'cek ip 8.8.8.8',
  'cve openssl',
];

export function OiCommandBar({ queryText, onQueryChange, onRun, lastAction, onClose }: OiCommandBarProps) {
  return (
    <div className="map-oi-panel" role="region" aria-label="OI Command spasial dan OSINT">
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
        <div style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
          <Sparkles size={14} style={{ color: 'var(--accent)' }} />
          <span style={{ fontWeight: 800, fontSize: '0.82rem' }}>OI Command (Pintasan O)</span>
        </div>
        <button type="button" className="icon-btn" style={{ width: 26, height: 26 }} onClick={onClose} aria-label="Tutup OI Command">
          <X size={14} />
        </button>
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          onRun();
        }}
        style={{ display: 'flex', gap: 6 }}
      >
        <input
          type="text"
          className="input-field"
          style={{ height: 34, flex: 1, fontSize: '0.8rem' }}
          placeholder='Perintah cepat: "gempa di Jakarta", "konflik Laut Merah", "cek ip 8.8.8.8"...'
          aria-label="Input perintah OI Command"
          value={queryText}
          onChange={(e) => onQueryChange(e.target.value)}
          autoFocus
        />
        <button type="submit" className="btn btn-sm btn-primary">
          Jalankan
        </button>
      </form>

      <div style={{ display: 'flex', gap: 5, flexWrap: 'wrap' }}>
        {OI_SUGGESTIONS.map((s) => (
          <button
            key={s}
            type="button"
            className="btn btn-sm btn-secondary"
            style={{ height: 24, fontSize: '0.7rem', padding: '0 8px' }}
            onClick={() => {
              onQueryChange(s);
              onRun(s);
            }}
          >
            {s}
          </button>
        ))}
      </div>

      {lastAction && (
        <div
          style={{
            padding: '8px 10px',
            borderRadius: 'var(--radius-sm)',
            background: 'var(--bg-surface-alt)',
            border: '1px solid var(--border-subtle)',
            fontSize: '0.76rem',
            lineHeight: 1.45,
          }}
        >
          <div style={{ fontWeight: 700, color: lastAction.kind === 'unknown' ? 'var(--status-warn)' : 'var(--accent)', marginBottom: 2 }}>
            {lastAction.kind === 'recon-jump'
              ? 'RECON OSINT'
              : lastAction.kind === 'map-focus'
              ? 'Fokus Spasial'
              : lastAction.kind === 'layer-toggle'
              ? 'Kontrol Layer'
              : 'Saran Perintah'}
          </div>
          <div>{lastAction.summary}</div>
        </div>
      )}
    </div>
  );
}
