import { describe, expect, it } from 'vitest';
import {
  buildAreaGeoJson,
  computePolygonAreaKm2,
  computeSolarTerminatorCoords,
  findCamerasInPolygon,
  parseOiCommand,
  pointInPolygon,
  PRESET_AREAS,
} from '../services/osiris';
import type { Camera } from '../store/types';

const SAMPLE_CAMERAS: Camera[] = [
  {
    id: 'cam-hi',
    name: 'Bundaran HI',
    category: 'Jakarta',
    src: 'atcs',
    lat: -6.195,
    lng: 106.823,
    channels: [],
  },
  {
    id: 'cam-semanggi',
    name: 'Simpang Semanggi',
    category: 'Jakarta',
    src: 'atcs',
    lat: -6.2216,
    lng: 106.818,
    channels: [],
  },
  {
    id: 'cam-sby',
    name: 'Tunjungan Surabaya',
    category: 'Nusantara',
    src: 'atcs',
    lat: -7.2575,
    lng: 112.7521,
    channels: [],
  },
];

describe('OSIRIS spatial, terminator, GeoJSON, and OI Command utilities', () => {
  it('detects point-in-polygon accurately and calculates area in km²', () => {
    const square = PRESET_AREAS[0].points;
    expect(pointInPolygon(-6.21, 106.825, square)).toBe(true);
    expect(pointInPolygon(-7.25, 112.75, square)).toBe(false);

    const km2 = computePolygonAreaKm2(square);
    expect(km2).toBeGreaterThan(10);
    expect(km2).toBeLessThan(30);
  });

  it('finds cameras inside polygon and exports valid RFC 7946 GeoJSON', () => {
    const poly = PRESET_AREAS[0].points;
    const inside = findCamerasInPolygon(SAMPLE_CAMERAS, poly);
    expect(inside.map((c) => c.id)).toEqual(['cam-hi', 'cam-semanggi']);

    const raw = buildAreaGeoJson('Segitiga Emas', poly, inside);
    const parsed = JSON.parse(raw);
    expect(parsed.type).toBe('FeatureCollection');
    expect(parsed.features.length).toBe(3); // 1 Polygon + 2 Point cameras
    expect(parsed.features[0].geometry.type).toBe('Polygon');
    expect(parsed.features[0].properties.cameraCount).toBe(2);
    // GeoJSON uses [lng, lat] order and closed ring
    const ring = parsed.features[0].geometry.coordinates[0];
    expect(ring[0]).toEqual(ring[ring.length - 1]);
    expect(ring[0][0]).toBeCloseTo(poly[0][1], 5);
  });

  it('computes valid solar day/night terminator coordinates across longitudes', () => {
    const coords = computeSolarTerminatorCoords(new Date('2026-06-21T12:00:00Z'));
    expect(coords.length).toBeGreaterThan(80);
    for (const [lat, lng] of coords) {
      expect(lat).toBeGreaterThanOrEqual(-85);
      expect(lat).toBeLessThanOrEqual(85);
      expect(lng).toBeGreaterThanOrEqual(-180);
      expect(lng).toBeLessThanOrEqual(180);
    }
  });

  it('parses natural-language OI Commands for map focus, layers, and RECON jumps', () => {
    const focusCmd = parseOiCommand('gempa di Jakarta');
    expect(focusCmd.kind).toBe('map-focus');
    expect(focusCmd.placeLabel).toContain('Jakarta');
    expect(focusCmd.layersToEnable).toContain('quakes');

    const conflictCmd = parseOiCommand('konflik Laut Merah');
    expect(conflictCmd.kind).toBe('map-focus');
    expect(conflictCmd.layersToEnable).toContain('conflictZones');

    const ipCmd = parseOiCommand('cek ip 8.8.8.8');
    expect(ipCmd.kind).toBe('recon-jump');
    expect(ipCmd.reconTab).toBe('ip');
    expect(ipCmd.reconQuery).toBe('8.8.8.8');

    const cryptoCmd = parseOiCommand('trace 0xd8dA6BF26964aF9D7eEd9e03E53415D37aA96045');
    expect(cryptoCmd.kind).toBe('recon-jump');
    expect(cryptoCmd.reconTab).toBe('crypto');
    expect(cryptoCmd.reconQuery).toBe('0xd8dA6BF26964aF9D7eEd9e03E53415D37aA96045');

    const cveCmd = parseOiCommand('cve CVE-2024-3094');
    expect(cveCmd.kind).toBe('recon-jump');
    expect(cveCmd.reconTab).toBe('cve');
    expect(cveCmd.reconQuery).toBe('CVE-2024-3094');

    const termCmd = parseOiCommand('terminator malam');
    expect(termCmd.kind).toBe('layer-toggle');
    expect(termCmd.layersToEnable).toContain('dayNight');
  });
});
