import { describe, expect, it } from 'vitest';
import type { Camera } from '../store/types';
import {
  formatCoords,
  formatNumber,
  getPrimaryProtocol,
  haversineKm,
  isJaktimCamera,
  matchesCategory,
  serializeCamerasCsv,
} from '../services/format';
import {
  buildUrlWithQuery,
  computeCategoryCounts,
  computeProtocolBreakdown,
  filterAndSortCameras,
  findNearestCamera,
  normalizeRoutePath,
} from '../store/selectors';
import { effectiveDuration, shouldReduceMotion } from '../motion/reducedMotion';

const SAMPLE_CAMERAS: Camera[] = [
  {
    id: 'cam-hi',
    name: 'Bundaran HI',
    category: 'Jakarta',
    region: 'Jakarta Pusat',
    src: 'atcs',
    srcName: 'ATCS DKI',
    lat: -6.195,
    lng: 106.823,
    channels: [{ label: 'Utara', type: 'hls', hls: 'https://example.com/hi.m3u8' }],
  },
  {
    id: 'cam-pr',
    name: 'Simpang Pasar Rebo',
    category: 'Jakarta',
    region: 'Jakarta Timur',
    area: 'Jakarta Timur',
    near: 'Pasar Rebo',
    src: 'atcs',
    srcName: 'ATCS DKI',
    lat: -6.308,
    lng: 106.8685,
    channels: [
      { label: 'Barat', type: 'hls', hls: 'https://example.com/pr1.m3u8' },
      { label: 'Timur', type: 'hls', hls: 'https://example.com/pr2.m3u8' },
    ],
  },
  {
    id: 'cam-tol',
    name: 'Tol Jagorawi KM 08',
    category: 'Tol',
    region: 'Jakarta Timur',
    src: 'tol',
    srcName: 'BPJT Tol',
    lat: -6.298,
    lng: 106.885,
    channels: [{ label: 'Arah Bogor', type: 'mp4', mp4: 'https://example.com/tol.mp4' }],
  },
  {
    id: 'cam-dunia',
    name: 'Shibuya Crossing, "Tokyo"',
    category: 'Dunia',
    region: 'Japan',
    src: 'osiris',
    srcName: 'Global Feed',
    lat: 35.6595,
    lng: 139.7004,
    channels: [{ label: 'Main', type: 'frame', frame: 'https://example.com/shibuya' }],
  },
];

describe('Formatters & Geospatial Helpers', () => {
  it('formats numbers and coordinates consistently', () => {
    expect(formatNumber(5470)).toBe('5.470');
    expect(formatCoords(-6.195, 106.823)).toBe('6.1950° LS, 106.8230° BT');
  });

  it('computes Haversine distance accurately between Bundaran HI and Pasar Rebo', () => {
    const km = haversineKm(-6.195, 106.823, -6.308, 106.8685);
    expect(km).toBeGreaterThan(12);
    expect(km).toBeLessThan(15);
  });

  it('identifies Jakarta Timur cameras accurately', () => {
    expect(isJaktimCamera(SAMPLE_CAMERAS[0])).toBe(false);
    expect(isJaktimCamera(SAMPLE_CAMERAS[1])).toBe(true);
    expect(matchesCategory(SAMPLE_CAMERAS[1], 'Jakarta Timur')).toBe(true);
    expect(matchesCategory(SAMPLE_CAMERAS[3], 'Dunia')).toBe(true);
  });

  it('detects primary stream protocols and escapes CSV safely', () => {
    expect(getPrimaryProtocol(SAMPLE_CAMERAS[0])).toBe('HLS');
    expect(getPrimaryProtocol(SAMPLE_CAMERAS[2])).toBe('MP4');
    expect(getPrimaryProtocol(SAMPLE_CAMERAS[3])).toBe('IFRAME');

    const csv = serializeCamerasCsv([SAMPLE_CAMERAS[3]]);
    expect(csv).toContain('"Shibuya Crossing, ""Tokyo"""');
  });
});

describe('Selectors, Filtering, & Nearest Camera', () => {
  it('filters by category, protocol, search, and favorites', () => {
    const favs = new Set(['cam-pr']);
    const jaktim = filterAndSortCameras(
      SAMPLE_CAMERAS,
      { category: 'Jakarta Timur', search: '', protocol: 'ALL', source: 'ALL', favoritesOnly: false, sort: 'default' },
      favs,
      []
    );
    expect(jaktim.map((c) => c.id)).toContain('cam-pr');

    const onlyFavs = filterAndSortCameras(
      SAMPLE_CAMERAS,
      { category: 'Semua', search: '', protocol: 'ALL', source: 'ALL', favoritesOnly: true, sort: 'default' },
      favs,
      []
    );
    expect(onlyFavs).toHaveLength(1);
    expect(onlyFavs[0].id).toBe('cam-pr');

    const byChannels = filterAndSortCameras(
      SAMPLE_CAMERAS,
      { category: 'Semua', search: '', protocol: 'ALL', source: 'ALL', favoritesOnly: false, sort: 'channels-desc' },
      favs,
      []
    );
    expect(byChannels[0].id).toBe('cam-pr');
  });

  it('computes category counts, protocol breakdown, and nearest camera', () => {
    const counts = computeCategoryCounts(SAMPLE_CAMERAS);
    expect(counts.Semua).toBe(4);
    expect(counts.Jakarta).toBe(2);
    expect(counts.Tol).toBe(1);
    expect(counts.Dunia).toBe(1);

    const protocols = computeProtocolBreakdown(SAMPLE_CAMERAS);
    expect(protocols.find((p) => p.label === 'HLS Live')?.value).toBe(2);

    const nearest = findNearestCamera(SAMPLE_CAMERAS, -6.309, 106.869);
    expect(nearest?.camera.id).toBe('cam-pr');
    expect(nearest?.km).toBeLessThan(1);
  });
});

describe('Router & Reduced Motion Rules', () => {
  it('normalizes routes and builds clean query URLs', () => {
    expect(normalizeRoutePath('/map/')).toBe('/map');
    expect(normalizeRoutePath('/unknown')).toBe('/');
    expect(buildUrlWithQuery('/cameras', { q: 'bundaran', empty: '' })).toBe('/cameras?q=bundaran');
  });

  it('enforces reduced motion when system prefers reduced or Calm mode is selected', () => {
    expect(shouldReduceMotion('full', false)).toBe(false);
    expect(shouldReduceMotion('calm', false)).toBe(true);
    expect(shouldReduceMotion('full', true)).toBe(true);
    expect(effectiveDuration(0.45, true)).toBeLessThanOrEqual(0.06);
    expect(effectiveDuration(0.45, false)).toBe(0.45);
  });
});
