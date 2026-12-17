import { describe, expect, it } from 'vitest';
import {
  buildProximityRoster,
  classifyAqi,
  compassLabel,
  computeBearingDeg,
  computePolylineDistanceKm,
  escapeHtml,
  findCamerasAlongRoute,
} from '../services/spatial';
import type { Camera } from '../store/types';

const SAMPLE_CAMERAS: Camera[] = [
  {
    id: 'cam-1',
    name: 'Bundaran HI',
    category: 'Jakarta',
    src: 'atcs',
    lat: -6.195,
    lng: 106.823,
    channels: [{ type: 'hls' }],
  },
  {
    id: 'cam-2',
    name: 'Simpang Semanggi',
    category: 'Jakarta',
    src: 'atcs',
    lat: -6.2216,
    lng: 106.8141,
    channels: [{ type: 'hls' }],
  },
  {
    id: 'cam-3',
    name: 'Pasar Rebo',
    category: 'Jakarta Timur',
    src: 'atcs',
    lat: -6.308,
    lng: 106.8685,
    channels: [{ type: 'hls' }],
  },
  {
    id: 'cam-4',
    name: 'Surabaya Tunjungan',
    category: 'Nusantara',
    src: 'atcs',
    lat: -7.2575,
    lng: 112.7521,
    channels: [{ type: 'hls' }],
  },
];

describe('spatial intelligence utilities', () => {
  it('builds a sorted proximity roster across cameras, flights, and quakes within radius', () => {
    const roster = buildProximityRoster(
      { lat: -6.2, lng: 106.82 },
      20,
      {
        cameras: SAMPLE_CAMERAS,
        milFlights: [{ hex: 'mil1', flight: 'TNI01', lat: -6.21, lon: 106.83, alt_baro: 12000 }],
        quakes: [{ id: 'q1', src: 'BMKG', mag: 4.8, lat: -6.25, lng: 106.84, place: 'Selatan Jakarta', time: Date.now() }],
      }
    );

    expect(roster.byKind.camera).toBe(3); // excludes Surabaya
    expect(roster.byKind.milFlight).toBe(1);
    expect(roster.byKind.quake).toBe(1);
    expect(roster.contacts[0].id).toBe('cam-cam-1');
    for (let i = 1; i < roster.contacts.length; i++) {
      expect(roster.contacts[i].distanceKm).toBeGreaterThanOrEqual(roster.contacts[i - 1].distanceKm);
    }
  });

  it('computes polyline geodesic distance and compass bearing accurately', () => {
    const km = computePolylineDistanceKm([
      [-6.195, 106.823],
      [-6.308, 106.8685],
    ]);
    expect(km).toBeGreaterThan(12);
    expect(km).toBeLessThan(15);

    const north = computeBearingDeg([-6.2, 106.8], [-5.2, 106.8]);
    expect(north).toBeCloseTo(0, 0);
    expect(compassLabel(north)).toBe('U');

    const east = computeBearingDeg([0, 106.0], [0, 107.0]);
    expect(east).toBeCloseTo(90, 0);
    expect(compassLabel(east)).toBe('T');
  });

  it('finds cameras along a driving route ordered along the corridor', () => {
    const route: Array<[number, number]> = [
      [-6.308, 106.8685],
      [-6.265, 106.84],
      [-6.2216, 106.8141],
      [-6.195, 106.823],
    ];
    const along = findCamerasAlongRoute(SAMPLE_CAMERAS, route, 0.8);
    expect(along.map((x) => x.camera.id)).toEqual(['cam-3', 'cam-2', 'cam-1']);
  });

  it('classifies US AQI thresholds and escapes untrusted popup HTML', () => {
    expect(classifyAqi(35).label).toBe('Baik');
    expect(classifyAqi(82).label).toBe('Sedang');
    expect(classifyAqi(165).tone).toBe('danger');
    expect(escapeHtml('<script>alert("x")</script>')).toBe('&lt;script&gt;alert(&quot;x&quot;)&lt;/script&gt;');
  });
});
