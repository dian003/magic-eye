import {
  CAMERA_CATEGORIES,
  type Camera,
  type CameraCategory,
  type RoutePath,
} from './types';
import { getPrimaryProtocol, haversineKm, matchesCategory } from '../services/format';

export type CameraSortMode = 'default' | 'name-asc' | 'channels-desc' | 'favorites-first';

export interface CameraFilterCriteria {
  category: CameraCategory;
  search: string;
  protocol: 'ALL' | 'HLS' | 'MP4' | 'MJPEG' | 'IFRAME' | 'IMAGE';
  source: string;
  favoritesOnly: boolean;
  sort: CameraSortMode;
}

export function filterAndSortCameras(
  cameras: Camera[],
  criteria: CameraFilterCriteria,
  favorites: Set<string>,
  customOrder: string[]
): Camera[] {
  const q = criteria.search.trim().toLowerCase();

  let list = cameras.filter((cam) => {
    if (!matchesCategory(cam, criteria.category)) return false;
    if (criteria.favoritesOnly && !favorites.has(cam.id)) return false;
    if (criteria.protocol !== 'ALL' && getPrimaryProtocol(cam) !== criteria.protocol) return false;
    if (criteria.source && criteria.source !== 'ALL' && cam.src !== criteria.source) return false;
    if (q) {
      const hay = `${cam.name} ${cam.desc || ''} ${cam.region || ''} ${cam.category} ${cam.srcName || cam.src}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });

  if (criteria.sort === 'name-asc') {
    list = [...list].sort((a, b) => a.name.localeCompare(b.name, 'id'));
  } else if (criteria.sort === 'channels-desc') {
    list = [...list].sort((a, b) => (b.channels?.length || 0) - (a.channels?.length || 0));
  } else if (criteria.sort === 'favorites-first') {
    list = [...list].sort((a, b) => {
      const fa = favorites.has(a.id) ? 1 : 0;
      const fb = favorites.has(b.id) ? 1 : 0;
      if (fa !== fb) return fb - fa;
      return a.name.localeCompare(b.name, 'id');
    });
  } else if (customOrder.length > 0) {
    const rank = new Map<string, number>();
    customOrder.forEach((id, idx) => rank.set(id, idx));
    list = [...list].sort((a, b) => {
      const ra = rank.has(a.id) ? (rank.get(a.id) as number) : Number.MAX_SAFE_INTEGER;
      const rb = rank.has(b.id) ? (rank.get(b.id) as number) : Number.MAX_SAFE_INTEGER;
      return ra - rb;
    });
  }

  return list;
}

export function computeCategoryCounts(cameras: Camera[]): Record<CameraCategory, number> {
  const counts = Object.fromEntries(CAMERA_CATEGORIES.map((c) => [c, 0])) as Record<CameraCategory, number>;
  counts.Semua = cameras.length;
  for (const cam of cameras) {
    for (const cat of CAMERA_CATEGORIES) {
      if (cat === 'Semua') continue;
      if (matchesCategory(cam, cat)) counts[cat]++;
    }
  }
  return counts;
}

export function computeProtocolBreakdown(cameras: Camera[]): Array<{ label: string; value: number; color: string }> {
  const map: Record<string, number> = { HLS: 0, MP4: 0, IFRAME: 0, MJPEG: 0, IMAGE: 0 };
  for (const c of cameras) {
    const p = getPrimaryProtocol(c);
    map[p] = (map[p] || 0) + 1;
  }
  return [
    { label: 'HLS Live', value: map.HLS, color: '#0f766e' },
    { label: 'MP4 Stream', value: map.MP4, color: '#0284c7' },
    { label: 'Embed Portal', value: map.IFRAME, color: '#d97706' },
    { label: 'MJPEG', value: map.MJPEG, color: '#15803d' },
    { label: 'Snapshot', value: map.IMAGE, color: '#64748b' },
  ].filter((x) => x.value > 0);
}

export function computeSourceBreakdown(cameras: Camera[], limit = 8): Array<{ id: string; label: string; value: number }> {
  const counts = new Map<string, { id: string; label: string; value: number }>();
  for (const c of cameras) {
    const key = c.src || 'other';
    const existing = counts.get(key);
    if (existing) {
      existing.value++;
    } else {
      counts.set(key, { id: key, label: c.srcName || c.src.toUpperCase(), value: 1 });
    }
  }
  return Array.from(counts.values())
    .sort((a, b) => b.value - a.value)
    .slice(0, limit);
}

export function findNearestCamera(cameras: Camera[], lat: number, lng: number): { camera: Camera; km: number } | null {
  if (!cameras.length || !Number.isFinite(lat) || !Number.isFinite(lng)) return null;
  let best: Camera | null = null;
  let bestKm = Infinity;
  for (const cam of cameras) {
    if (!Number.isFinite(cam.lat) || !Number.isFinite(cam.lng)) continue;
    const d = haversineKm(lat, lng, cam.lat, cam.lng);
    if (d < bestKm) {
      bestKm = d;
      best = cam;
    }
  }
  return best ? { camera: best, km: bestKm } : null;
}

export function pickFeaturedCameras(cameras: Camera[]): Camera[] {
  if (!cameras.length) return [];
  const patterns = [/bundaran hi/i, /cawang|pasar rebo|cililitan/i, /tol|jorr|japek/i, /surabaya|bandung|bali|jogja/i];
  const picks: Camera[] = [];
  const used = new Set<string>();

  for (const re of patterns) {
    const found = cameras.find(
      (c) => !used.has(c.id) && getPrimaryProtocol(c) === 'HLS' && re.test(`${c.name} ${c.region || ''}`)
    );
    if (found) {
      picks.push(found);
      used.add(found.id);
    }
  }
  for (const c of cameras) {
    if (picks.length >= 6) break;
    if (!used.has(c.id) && getPrimaryProtocol(c) === 'HLS') {
      picks.push(c);
      used.add(c.id);
    }
  }
  return picks;
}

export const VALID_ROUTES: readonly RoutePath[] = [
  '/',
  '/map',
  '/cameras',
  '/intel',
  '/recon',
  '/analytics',
  '/settings',
] as const;

export function normalizeRoutePath(pathname: string): RoutePath {
  const clean = pathname.replace(/\/+$/, '') || '/';
  if ((VALID_ROUTES as readonly string[]).includes(clean)) {
    return clean as RoutePath;
  }
  return '/';
}

export function buildUrlWithQuery(path: RoutePath, params: Record<string, string | undefined>): string {
  const usp = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) {
    if (v && v.trim() !== '') usp.set(k, v);
  }
  const qs = usp.toString();
  return qs ? `${path}?${qs}` : path;
}
