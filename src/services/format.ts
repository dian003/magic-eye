import type { Camera, CameraCategory } from '../store/types';

const idNumberFmt = new Intl.NumberFormat('id-ID');
const idDecimalFmt = new Intl.NumberFormat('id-ID', {
  minimumFractionDigits: 1,
  maximumFractionDigits: 1,
});

export function formatNumber(n: number): string {
  if (!Number.isFinite(n)) return '0';
  return idNumberFmt.format(Math.round(n));
}

export function formatDecimal(n: number): string {
  if (!Number.isFinite(n)) return '0,0';
  return idDecimalFmt.format(n);
}

export function formatPercent(part: number, total: number): string {
  if (!total || !Number.isFinite(part)) return '0%';
  return `${Math.round((part / total) * 100)}%`;
}

export function formatCoords(lat: number, lng: number): string {
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) return '—';
  const ns = lat >= 0 ? 'LU' : 'LS';
  const ew = lng >= 0 ? 'BT' : 'BB';
  return `${Math.abs(lat).toFixed(4)}° ${ns}, ${Math.abs(lng).toFixed(4)}° ${ew}`;
}

export function formatWibTime(date: Date = new Date()): string {
  try {
    const parts = new Intl.DateTimeFormat('id-ID', {
      timeZone: 'Asia/Jakarta',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hour12: false,
    }).format(date);
    return `${parts.replace(/\./g, ':')} WIB`;
  } catch {
    return `${date.toTimeString().slice(0, 8)} WIB`;
  }
}

export function formatWibDate(ts: number): string {
  if (!Number.isFinite(ts)) return '—';
  try {
    return new Intl.DateTimeFormat('id-ID', {
      timeZone: 'Asia/Jakarta',
      day: '2-digit',
      month: 'short',
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
    }).format(new Date(ts));
  } catch {
    return new Date(ts).toLocaleString('id-ID');
  }
}

export function formatRelativeTime(ts: number, now: number = Date.now()): string {
  const diffSec = Math.max(0, Math.floor((now - ts) / 1000));
  if (diffSec < 60) return `${diffSec} dtk lalu`;
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin} mnt lalu`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr} jam lalu`;
  const diffDay = Math.floor(diffHr / 24);
  return `${diffDay} hari lalu`;
}

/** Haversine distance in kilometers */
export function haversineKm(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const R = 6371;
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) * Math.sin(dLng / 2);
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

export function isJaktimCamera(cam: Pick<Camera, 'area' | 'near' | 'category' | 'lat' | 'lng' | 'name'>): boolean {
  if (cam.area === 'Jakarta Timur' || cam.near === 'Pasar Rebo') return true;
  if (cam.category === 'Jakarta' || cam.category === 'Tol') {
    if (cam.lat >= -6.42 && cam.lat <= -6.15 && cam.lng >= 106.84 && cam.lng <= 106.99) {
      return true;
    }
  }
  return /jakarta timur|jaktim|pasar rebo|cawang|cakung|kramat jati|jatinegara|cililitan|kalimalang|ciracas|cipayung|matraman|pulo gadung|duren sawit/i.test(
    cam.name || ''
  );
}

export function matchesCategory(cam: Camera, category: CameraCategory): boolean {
  if (category === 'Semua') return true;
  if (category === 'Jakarta Timur') return isJaktimCamera(cam);
  return cam.category === category;
}

export function getPrimaryProtocol(cam: Camera): 'HLS' | 'MP4' | 'MJPEG' | 'IFRAME' | 'IMAGE' {
  const ch = cam.channels?.[0];
  if (!ch) return 'IFRAME';
  const t = String(ch.type || '').toLowerCase();
  if (t === 'hls' || ch.hls) return 'HLS';
  if (t === 'mp4' || ch.mp4) return 'MP4';
  if (t === 'mjpeg') return 'MJPEG';
  if (t === 'image') return 'IMAGE';
  return 'IFRAME';
}

export function getCameraCategoryColor(category: string): string {
  switch (category) {
    case 'Jakarta':
      return '#0f766e';
    case 'Tol':
      return '#0284c7';
    case 'Bekasi':
      return '#d97706';
    case 'Bogor':
      return '#15803d';
    case 'Tangerang':
      return '#7c3aed';
    case 'Puncak':
      return '#059669';
    case 'Nusantara':
      return '#ea580c';
    default:
      return '#475569';
  }
}

export function serializeCamerasCsv(cameras: Camera[]): string {
  const header = ['id', 'name', 'category', 'region', 'source', 'protocol', 'lat', 'lng', 'channels'].join(',');
  const escapeCsv = (val: string | number | undefined) => {
    const s = String(val ?? '');
    return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  const rows = cameras.map((c) =>
    [
      escapeCsv(c.id),
      escapeCsv(c.name),
      escapeCsv(c.category),
      escapeCsv(c.region || ''),
      escapeCsv(c.srcName || c.src),
      escapeCsv(getPrimaryProtocol(c)),
      c.lat.toFixed(5),
      c.lng.toFixed(5),
      c.channels?.length || 0,
    ].join(',')
  );
  return [header, ...rows].join('\n');
}

export function downloadTextFile(filename: string, content: string, mime: string): void {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
