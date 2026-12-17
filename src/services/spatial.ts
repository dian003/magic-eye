import type { Camera, FlightItem, QuakeItem, TjBus } from '../store/types';
import { haversineKm } from './format';

export type ProximityContactKind = 'camera' | 'flight' | 'milFlight' | 'quake' | 'bus' | 'wildlife' | 'alert';

export interface ProximityContact {
  id: string;
  kind: ProximityContactKind;
  title: string;
  subtitle: string;
  lat: number;
  lng: number;
  distanceKm: number;
  camera?: Camera;
}

export interface ProximitySources {
  cameras: Camera[];
  flights?: FlightItem[];
  milFlights?: FlightItem[];
  quakes?: QuakeItem[];
  tjBuses?: TjBus[];
  wildlife?: Array<{ id: string; species: string; place: string; lat: number; lng: number }>;
  alerts?: Array<{ id: string; title: string; category: string; lat: number; lng: number }>;
}

export interface ProximityRosterResult {
  total: number;
  byKind: Record<ProximityContactKind, number>;
  contacts: ProximityContact[];
}

export function buildProximityRoster(
  center: { lat: number; lng: number },
  radiusKm: number,
  sources: ProximitySources,
  maxItems = 80
): ProximityRosterResult {
  const byKind: Record<ProximityContactKind, number> = {
    camera: 0,
    flight: 0,
    milFlight: 0,
    quake: 0,
    bus: 0,
    wildlife: 0,
    alert: 0,
  };
  const all: ProximityContact[] = [];

  for (const cam of sources.cameras) {
    if (!Number.isFinite(cam.lat) || !Number.isFinite(cam.lng)) continue;
    const d = haversineKm(center.lat, center.lng, cam.lat, cam.lng);
    if (d <= radiusKm) {
      byKind.camera++;
      all.push({
        id: `cam-${cam.id}`,
        kind: 'camera',
        title: cam.name,
        subtitle: `${cam.category}${cam.region ? ` · ${cam.region}` : ''}`,
        lat: cam.lat,
        lng: cam.lng,
        distanceKm: d,
        camera: cam,
      });
    }
  }

  for (const f of sources.flights || []) {
    if (!Number.isFinite(f.lat) || !Number.isFinite(f.lon)) continue;
    const d = haversineKm(center.lat, center.lng, f.lat, f.lon);
    if (d <= radiusKm) {
      byKind.flight++;
      all.push({
        id: `flt-${f.hex}`,
        kind: 'flight',
        title: (f.flight || f.hex).trim(),
        subtitle: `Sipil · ${f.t || 'ADS-B'} · ${f.alt_baro ?? '—'} ft`,
        lat: f.lat,
        lng: f.lon,
        distanceKm: d,
      });
    }
  }

  for (const f of sources.milFlights || []) {
    if (!Number.isFinite(f.lat) || !Number.isFinite(f.lon)) continue;
    const d = haversineKm(center.lat, center.lng, f.lat, f.lon);
    if (d <= radiusKm) {
      byKind.milFlight++;
      all.push({
        id: `mil-${f.hex}`,
        kind: 'milFlight',
        title: (f.flight || f.r || f.hex).trim(),
        subtitle: `Militer · ${f.t || 'MIL'} · ${f.alt_baro ?? '—'} ft`,
        lat: f.lat,
        lng: f.lon,
        distanceKm: d,
      });
    }
  }

  for (const q of sources.quakes || []) {
    if (!Number.isFinite(q.lat) || !Number.isFinite(q.lng)) continue;
    const d = haversineKm(center.lat, center.lng, q.lat, q.lng);
    if (d <= radiusKm) {
      byKind.quake++;
      all.push({
        id: `q-${q.id}`,
        kind: 'quake',
        title: `Gempa M ${q.mag.toFixed(1)}`,
        subtitle: `${q.place} (${q.src})`,
        lat: q.lat,
        lng: q.lng,
        distanceKm: d,
      });
    }
  }

  for (const b of sources.tjBuses || []) {
    if (!Number.isFinite(b.lat) || !Number.isFinite(b.lng)) continue;
    const d = haversineKm(center.lat, center.lng, b.lat, b.lng);
    if (d <= radiusKm) {
      byKind.bus++;
      all.push({
        id: `tj-${b.id}`,
        kind: 'bus',
        title: `Bus TJ ${b.route || 'Koridor'}`,
        subtitle: b.headsign ? `Arah ${b.headsign}` : `Armada ${b.id}`,
        lat: b.lat,
        lng: b.lng,
        distanceKm: d,
      });
    }
  }

  for (const w of sources.wildlife || []) {
    if (!Number.isFinite(w.lat) || !Number.isFinite(w.lng)) continue;
    const d = haversineKm(center.lat, center.lng, w.lat, w.lng);
    if (d <= radiusKm) {
      byKind.wildlife++;
      all.push({
        id: `wl-${w.id}`,
        kind: 'wildlife',
        title: w.species,
        subtitle: w.place || 'iNaturalist',
        lat: w.lat,
        lng: w.lng,
        distanceKm: d,
      });
    }
  }

  for (const a of sources.alerts || []) {
    if (!Number.isFinite(a.lat) || !Number.isFinite(a.lng)) continue;
    const d = haversineKm(center.lat, center.lng, a.lat, a.lng);
    if (d <= radiusKm) {
      byKind.alert++;
      all.push({
        id: `al-${a.id}`,
        kind: 'alert',
        title: a.title,
        subtitle: a.category,
        lat: a.lat,
        lng: a.lng,
        distanceKm: d,
      });
    }
  }

  all.sort((a, b) => a.distanceKm - b.distanceKm);
  return {
    total: all.length,
    byKind,
    contacts: all.slice(0, maxItems),
  };
}

export function computePolylineDistanceKm(points: Array<[number, number]>): number {
  if (points.length < 2) return 0;
  let total = 0;
  for (let i = 1; i < points.length; i++) {
    total += haversineKm(points[i - 1][0], points[i - 1][1], points[i][0], points[i][1]);
  }
  return Math.round(total * 100) / 100;
}

export function computeBearingDeg(a: [number, number], b: [number, number]): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const lat1 = toRad(a[0]);
  const lat2 = toRad(b[0]);
  const dLng = toRad(b[1] - a[1]);
  const y = Math.sin(dLng) * Math.cos(lat2);
  const x = Math.cos(lat1) * Math.sin(lat2) - Math.sin(lat1) * Math.cos(lat2) * Math.cos(dLng);
  const brng = (Math.atan2(y, x) * 180) / Math.PI;
  return Math.round(((brng + 360) % 360) * 10) / 10;
}

export function compassLabel(deg: number): string {
  const dirs = ['U', 'TL', 'T', 'TG', 'S', 'BD', 'B', 'BL'];
  const idx = Math.round((((deg % 360) + 360) % 360) / 45) % 8;
  return dirs[idx];
}

export function findCamerasAlongRoute(
  cameras: Camera[],
  routeCoords: Array<[number, number]>,
  corridorKm = 0.65,
  maxResults = 40
): Array<{ camera: Camera; distanceKm: number; routeIndex: number }> {
  if (!routeCoords.length || !cameras.length) return [];

  // Sample route vertices roughly every ~150-250m to stay fast on long routes
  const stride = Math.max(1, Math.floor(routeCoords.length / 180));
  const sampled: Array<{ lat: number; lng: number; idx: number }> = [];
  let minLat = Infinity, maxLat = -Infinity, minLng = Infinity, maxLng = -Infinity;

  for (let i = 0; i < routeCoords.length; i += stride) {
    const [lat, lng] = routeCoords[i];
    sampled.push({ lat, lng, idx: i });
    if (lat < minLat) minLat = lat;
    if (lat > maxLat) maxLat = lat;
    if (lng < minLng) minLng = lng;
    if (lng > maxLng) maxLng = lng;
  }
  const last = routeCoords[routeCoords.length - 1];
  sampled.push({ lat: last[0], lng: last[1], idx: routeCoords.length - 1 });

  const padDeg = corridorKm / 111 + 0.015;
  const matched: Array<{ camera: Camera; distanceKm: number; routeIndex: number }> = [];

  for (const cam of cameras) {
    if (!Number.isFinite(cam.lat) || !Number.isFinite(cam.lng)) continue;
    if (
      cam.lat < minLat - padDeg ||
      cam.lat > maxLat + padDeg ||
      cam.lng < minLng - padDeg ||
      cam.lng > maxLng + padDeg
    ) {
      continue;
    }
    let bestD = Infinity;
    let bestIdx = 0;
    for (const pt of sampled) {
      const d = haversineKm(cam.lat, cam.lng, pt.lat, pt.lng);
      if (d < bestD) {
        bestD = d;
        bestIdx = pt.idx;
      }
    }
    if (bestD <= corridorKm) {
      matched.push({ camera: cam, distanceKm: Math.round(bestD * 100) / 100, routeIndex: bestIdx });
    }
  }

  matched.sort((a, b) => a.routeIndex - b.routeIndex || a.distanceKm - b.distanceKm);
  return matched.slice(0, maxResults);
}

export function classifyAqi(usAqi: number): { label: string; color: string; tone: 'ok' | 'warn' | 'danger' } {
  if (usAqi <= 50) return { label: 'Baik', color: '#16a34a', tone: 'ok' };
  if (usAqi <= 100) return { label: 'Sedang', color: '#ca8a04', tone: 'warn' };
  if (usAqi <= 150) return { label: 'Tidak Sehat (Sensitif)', color: '#ea580c', tone: 'warn' };
  if (usAqi <= 200) return { label: 'Tidak Sehat', color: '#dc2626', tone: 'danger' };
  return { label: 'Sangat Tidak Sehat', color: '#7e22ce', tone: 'danger' };
}

export function escapeHtml(input: string): string {
  return String(input || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}
