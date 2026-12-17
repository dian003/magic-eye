// Pure OSIRIS spatial, solar-terminator, area/GeoJSON, and OI Command utilities
import type { Camera, IntelLayerKey } from '../store/types';

export type LatLngTuple = [number, number];

export interface SavedArea {
  id: string;
  name: string;
  points: LatLngTuple[];
  areaKm2: number;
  cameraCount: number;
  createdAt: string;
}

export interface OiCommandAction {
  kind: 'map-focus' | 'recon-jump' | 'layer-toggle' | 'unknown';
  summary: string;
  lat?: number;
  lng?: number;
  zoom?: number;
  highlightRadiusKm?: number;
  placeLabel?: string;
  layersToEnable?: IntelLayerKey[];
  layersToDisable?: IntelLayerKey[];
  openTool?: 'layers' | 'proximity' | 'route' | 'area' | 'measure';
  reconTab?: 'dns' | 'ssl' | 'ip' | 'cve' | 'crypto' | 'sanctions';
  reconQuery?: string;
}

/**
 * Ray-casting point-in-polygon test.
 * polygon points are [lat, lng] tuples.
 */
export function pointInPolygon(lat: number, lng: number, polygon: LatLngTuple[]): boolean {
  if (!Number.isFinite(lat) || !Number.isFinite(lng) || polygon.length < 3) return false;
  let inside = false;
  for (let i = 0, j = polygon.length - 1; i < polygon.length; j = i++) {
    const yi = polygon[i][0];
    const xi = polygon[i][1];
    const yj = polygon[j][0];
    const xj = polygon[j][1];
    const intersects = yi > lat !== yj > lat && lng < ((xj - xi) * (lat - yi)) / (yj - yi || 1e-12) + xi;
    if (intersects) inside = !inside;
  }
  return inside;
}

/**
 * Computes approximate polygon area in km² using equirectangular projection centered at centroid latitude.
 */
export function computePolygonAreaKm2(polygon: LatLngTuple[]): number {
  if (polygon.length < 3) return 0;
  const meanLat = polygon.reduce((sum, p) => sum + p[0], 0) / polygon.length;
  const kmPerDegLat = 111.32;
  const kmPerDegLng = 111.32 * Math.cos((meanLat * Math.PI) / 180);

  let area2 = 0;
  for (let i = 0, j = polygon.length - 1; i < polygon.length; j = i++) {
    const x1 = polygon[j][1] * kmPerDegLng;
    const y1 = polygon[j][0] * kmPerDegLat;
    const x2 = polygon[i][1] * kmPerDegLng;
    const y2 = polygon[i][0] * kmPerDegLat;
    area2 += x1 * y2 - x2 * y1;
  }
  return Math.round((Math.abs(area2) / 2) * 100) / 100;
}

/**
 * Finds all cameras located inside a [lat, lng] polygon.
 */
export function findCamerasInPolygon(cameras: Camera[], polygon: LatLngTuple[]): Camera[] {
  if (polygon.length < 3) return [];
  let minLat = Infinity;
  let maxLat = -Infinity;
  let minLng = Infinity;
  let maxLng = -Infinity;
  for (const [la, ln] of polygon) {
    if (la < minLat) minLat = la;
    if (la > maxLat) maxLat = la;
    if (ln < minLng) minLng = ln;
    if (ln > maxLng) maxLng = ln;
  }
  return cameras.filter((cam) => {
    if (!Number.isFinite(cam.lat) || !Number.isFinite(cam.lng)) return false;
    if (cam.lat < minLat || cam.lat > maxLat || cam.lng < minLng || cam.lng > maxLng) return false;
    return pointInPolygon(cam.lat, cam.lng, polygon);
  });
}

/**
 * Builds an RFC 7946 GeoJSON FeatureCollection containing the drawn area polygon and cameras inside it.
 */
export function buildAreaGeoJson(name: string, polygon: LatLngTuple[], camerasInside: Camera[]): string {
  const closedRing =
    polygon.length >= 3
      ? [...polygon.map(([lat, lng]) => [lng, lat]), [polygon[0][1], polygon[0][0]]]
      : [];
  const areaKm2 = computePolygonAreaKm2(polygon);

  const features: Array<Record<string, unknown>> = [];
  if (closedRing.length >= 4) {
    features.push({
      type: 'Feature',
      properties: {
        name: name || 'Area Pantauan Magic Eye',
        areaKm2,
        cameraCount: camerasInside.length,
        exportedAt: new Date().toISOString(),
      },
      geometry: {
        type: 'Polygon',
        coordinates: [closedRing],
      },
    });
  }

  for (const cam of camerasInside) {
    features.push({
      type: 'Feature',
      properties: {
        id: cam.id,
        name: cam.name,
        category: cam.category,
        region: cam.region || '',
        source: cam.srcName || cam.src,
      },
      geometry: {
        type: 'Point',
        coordinates: [cam.lng, cam.lat],
      },
    });
  }

  return JSON.stringify(
    {
      type: 'FeatureCollection',
      features,
    },
    null,
    2
  );
}

/**
 * Computes astronomical night-side solar terminator polygon ([lat, lng][]) for Leaflet.
 */
export function computeSolarTerminatorCoords(date: Date = new Date()): LatLngTuple[] {
  const rad = Math.PI / 180;
  const deg = 180 / Math.PI;
  const julianDay = date.getTime() / 86400000 + 2440587.5;
  const n = julianDay - 2451545.0;
  const L = (280.46 + 0.9856474 * n) % 360;
  const g = ((357.528 + 0.9856003 * n) % 360) * rad;
  const lambda = (L + 1.915 * Math.sin(g) + 0.02 * Math.sin(2 * g)) * rad;
  const epsilon = (23.439 - 0.0000004 * n) * rad;
  const declination = Math.asin(Math.sin(epsilon) * Math.sin(lambda));

  const utcHours = date.getUTCHours() + date.getUTCMinutes() / 60 + date.getUTCSeconds() / 3600;
  // Subsolar longitude in degrees [-180, 180]
  let subsolarLng = (12 - utcHours) * 15;
  while (subsolarLng > 180) subsolarLng -= 360;
  while (subsolarLng < -180) subsolarLng += 360;

  const tanDecl = Math.tan(declination);
  const safeTanDecl = Math.abs(tanDecl) < 1e-4 ? (tanDecl >= 0 ? 1e-4 : -1e-4) : tanDecl;

  const pts: LatLngTuple[] = [];
  for (let lng = -180; lng <= 180; lng += 4) {
    const hourAngle = (lng - subsolarLng) * rad;
    const lat = Math.atan(-Math.cos(hourAngle) / safeTanDecl) * deg;
    pts.push([Math.max(-85, Math.min(85, lat)), lng]);
  }

  // Close toward the polar night hemisphere
  const nightPoleLat = declination >= 0 ? -85 : 85;
  pts.push([nightPoleLat, 180]);
  pts.push([nightPoleLat, -180]);
  return pts;
}

const KNOWN_PLACES: Array<{ keys: string[]; label: string; lat: number; lng: number; zoom: number; radiusKm: number }> = [
  { keys: ['jakarta timur', 'pasar rebo', 'cawang', 'cililitan'], label: 'Jakarta Timur · Pasar Rebo', lat: -6.308, lng: 106.8685, zoom: 13, radiusKm: 12 },
  { keys: ['jakarta', 'bundaran hi', 'monas', 'sudirman', 'dki'], label: 'DKI Jakarta', lat: -6.2088, lng: 106.8456, zoom: 12, radiusKm: 18 },
  { keys: ['bekasi', 'kalimalang'], label: 'Bekasi', lat: -6.2383, lng: 106.9756, zoom: 12, radiusKm: 15 },
  { keys: ['bogor', 'puncak', 'ciawi'], label: 'Bogor & Puncak', lat: -6.5971, lng: 106.806, zoom: 12, radiusKm: 18 },
  { keys: ['tangerang', 'bsd', 'soekarno hatta'], label: 'Tangerang Raya', lat: -6.1783, lng: 106.6319, zoom: 12, radiusKm: 15 },
  { keys: ['bandung', 'pasteur'], label: 'Bandung', lat: -6.9175, lng: 107.6191, zoom: 12, radiusKm: 18 },
  { keys: ['surabaya', 'tanjung perak'], label: 'Surabaya', lat: -7.2575, lng: 112.7521, zoom: 12, radiusKm: 18 },
  { keys: ['bali', 'denpasar', 'kuta'], label: 'Bali', lat: -8.65, lng: 115.2167, zoom: 11, radiusKm: 28 },
  { keys: ['semarang', 'jogja', 'yogyakarta'], label: 'Jawa Tengah & DIY', lat: -7.7956, lng: 110.3695, zoom: 11, radiusKm: 25 },
  { keys: ['selat malaka', 'malacca', 'singapura', 'singapore'], label: 'Selat Malaka & Singapura', lat: 1.3521, lng: 103.8198, zoom: 8, radiusKm: 90 },
  { keys: ['laut merah', 'red sea', 'yaman', 'yemen', 'bab el-mandeb'], label: 'Laut Merah & Bab el-Mandeb', lat: 13.4, lng: 43.05, zoom: 6, radiusKm: 300 },
  { keys: ['ukraina', 'ukraine', 'kyiv'], label: 'Ukraina', lat: 48.45, lng: 35.05, zoom: 6, radiusKm: 320 },
  { keys: ['gaza', 'levant', 'israel', 'palestina'], label: 'Gaza & Levant', lat: 31.42, lng: 34.38, zoom: 7, radiusKm: 160 },
  { keys: ['taiwan', 'selat taiwan'], label: 'Selat Taiwan', lat: 24.15, lng: 119.85, zoom: 7, radiusKm: 220 },
  { keys: ['tokyo', 'jepang', 'japan'], label: 'Tokyo · Jepang', lat: 35.6762, lng: 139.6503, zoom: 10, radiusKm: 45 },
  { keys: ['indonesia', 'nusantara'], label: 'Nusantara · Indonesia', lat: -2.5, lng: 118.0, zoom: 5, radiusKm: 500 },
];

const LAYER_KEYWORDS: Array<{ key: IntelLayerKey; label: string; keys: string[] }> = [
  { key: 'quakes', label: 'Gempa BMKG/USGS', keys: ['gempa', 'quake', 'earthquake', 'seismik'] },
  { key: 'flights', label: 'Penerbangan ADS-B', keys: ['pesawat', 'flight', 'penerbangan', 'udara', 'adsb'] },
  { key: 'milFlights', label: 'Pesawat Militer', keys: ['militer', 'military', 'tempur', 'mil'] },
  { key: 'satellites', label: 'Satelit Orbit', keys: ['satelit', 'satellite', 'iss', 'starlink'] },
  { key: 'fires', label: 'Titik Api FIRMS', keys: ['api', 'kebakaran', 'fire', 'firms', 'hotspot'] },
  { key: 'conflictZones', label: 'Zona Konflik (15)', keys: ['konflik', 'conflict', 'perang', 'war', 'geopolitik'] },
  { key: 'telegramOsint', label: 'Telegram OSINT', keys: ['telegram', 'osint', 'kanal'] },
  { key: 'ports', label: 'Pelabuhan Strategis', keys: ['pelabuhan', 'port', 'maritim', 'priok'] },
  { key: 'ships', label: 'Kapal AIS', keys: ['kapal', 'ship', 'vessel', 'ais'] },
  { key: 'cables', label: 'Kabel Bawah Laut', keys: ['kabel', 'cable', 'subsea'] },
  { key: 'airQuality', label: 'Kualitas Udara AQI', keys: ['aqi', 'udara', 'polusi', 'pm25', 'air quality'] },
  { key: 'rain', label: 'Radar Hujan', keys: ['hujan', 'rain', 'cuaca', 'badai'] },
  { key: 'dayNight', label: 'Terminator Siang/Malam', keys: ['malam', 'siang', 'terminator', 'day/night', 'daynight'] },
  { key: 'tj', label: 'TransJakarta', keys: ['transjakarta', 'bus', 'tj', 'halte'] },
];

export const PRESET_AREAS: Array<{ id: string; name: string; points: LatLngTuple[] }> = [
  {
    id: 'preset-segitiga-emas',
    name: 'Segitiga Emas Jakarta (Sudirman–Kuningan–Gatot Subroto)',
    points: [
      [-6.193, 106.814],
      [-6.193, 106.842],
      [-6.238, 106.842],
      [-6.238, 106.814],
    ],
  },
  {
    id: 'preset-jorr-timur',
    name: 'Koridor Pasar Rebo · Cawang · JORR Timur',
    points: [
      [-6.245, 106.845],
      [-6.245, 106.915],
      [-6.332, 106.915],
      [-6.332, 106.845],
    ],
  },
];

/**
 * Deterministic natural-language OI Command parser (Indonesian & English).
 * Works instantaneously without requiring an external LLM key.
 */
export function parseOiCommand(rawInput: string): OiCommandAction {
  const text = rawInput.trim();
  const lower = text.toLowerCase();
  if (!text) {
    return { kind: 'unknown', summary: 'Masukkan perintah seperti "gempa di Jakarta", "konflik Laut Merah", atau "cek ip 8.8.8.8".' };
  }

  // 1. RECON direct detection (Crypto address, CVE, IP, DNS/SSL/OFAC)
  const ethMatch = text.match(/0x[a-fA-F0-9]{40}/);
  const btcMatch = text.match(/\b(?:bc1|[13])[a-zA-HJ-NP-Z0-9]{25,62}\b/);
  if (ethMatch || btcMatch || /\b(wallet|crypto|kripto|btc|eth|trace)\b/i.test(lower)) {
    const addr = ethMatch?.[0] || btcMatch?.[0] || text.replace(/^(cek|trace|wallet|crypto|kripto)\s+/i, '').trim();
    return {
      kind: 'recon-jump',
      reconTab: 'crypto',
      reconQuery: addr,
      summary: `Membuka RECON Crypto Trace & cross-check OFAC SDN untuk ${addr || 'alamat wallet'}`,
    };
  }

  const cveMatch = text.match(/CVE-\d{4}-\d{4,}/i);
  if (cveMatch || /\b(cve|vuln|kerentanan|nvd)\b/i.test(lower)) {
    const q = cveMatch?.[0].toUpperCase() || text.replace(/^.*?\b(cve|vuln|kerentanan|nvd)\b\s*/i, '').trim();
    return {
      kind: 'recon-jump',
      reconTab: 'cve',
      reconQuery: q,
      summary: `Mencari kerentanan NIST NVD CVE${q ? ` untuk "${q}"` : ' terbaru'}`,
    };
  }

  if (/\b(sanksi|sanction|ofac|sdn)\b/i.test(lower)) {
    const q = text.replace(/^.*?\b(sanksi|sanction|ofac|sdn)\b\s*/i, '').trim();
    return {
      kind: 'recon-jump',
      reconTab: 'sanctions',
      reconQuery: q,
      summary: `Menjalankan pencarian daftar sanksi US OFAC SDN${q ? `: "${q}"` : ''}`,
    };
  }

  const ipMatch = text.match(/\b(?:\d{1,3}\.){3}\d{1,3}\b/);
  if (ipMatch || /\b(cek ip|ip intel|port|scan)\b/i.test(lower)) {
    const target = ipMatch?.[0] || text.replace(/^.*?\b(cek ip|ip intel|ip|port|scan)\b\s*/i, '').trim();
    return {
      kind: 'recon-jump',
      reconTab: 'ip',
      reconQuery: target,
      summary: `Membuka RECON IP Intelligence & Port Check untuk ${target || 'target'}`,
    };
  }

  if (/\b(ssl|tls|sertifikat|cert)\b/i.test(lower)) {
    const domMatch = text.match(/[a-z0-9.-]+\.[a-z]{2,}/i);
    return {
      kind: 'recon-jump',
      reconTab: 'ssl',
      reconQuery: domMatch?.[0] || '',
      summary: `Memeriksa rantai sertifikat SSL/TLS${domMatch ? ` untuk ${domMatch[0]}` : ''}`,
    };
  }

  if (/\b(dns|whois|rdap|domain)\b/i.test(lower)) {
    const domMatch = text.match(/[a-z0-9.-]+\.[a-z]{2,}/i);
    return {
      kind: 'recon-jump',
      reconTab: 'dns',
      reconQuery: domMatch?.[0] || '',
      summary: `Menjalankan DNS & WHOIS/RDAP lookup${domMatch ? ` untuk ${domMatch[0]}` : ''}`,
    };
  }

  // 2. Map & Layer commands
  const matchedLayers = LAYER_KEYWORDS.filter((l) => l.keys.some((k) => lower.includes(k)));
  const isDisable = /\b(matikan|tutup|sembunyikan|hide|off|disable)\b/i.test(lower);
  const place = KNOWN_PLACES.find((p) => p.keys.some((k) => lower.includes(k)));
  const wantsRadar = /\b(radar|proksimitas|terdekat|sekitar|radius|scan)\b/i.test(lower);
  const wantsArea = /\b(area|poligon|polygon|gambar|draw|geojson)\b/i.test(lower);
  const wantsRoute = /\b(rute|route|arah|koridor)\b/i.test(lower);

  const openTool = wantsArea ? 'area' : wantsRadar ? 'proximity' : wantsRoute ? 'route' : undefined;

  if (place) {
    const enableKeys = isDisable ? [] : matchedLayers.map((l) => l.key);
    const disableKeys = isDisable ? matchedLayers.map((l) => l.key) : [];
    const layerText = matchedLayers.length
      ? ` · ${isDisable ? 'nonaktifkan' : 'aktifkan'} ${matchedLayers.map((l) => l.label).join(', ')}`
      : '';
    return {
      kind: 'map-focus',
      lat: place.lat,
      lng: place.lng,
      zoom: place.zoom,
      highlightRadiusKm: place.radiusKm,
      placeLabel: place.label,
      layersToEnable: enableKeys,
      layersToDisable: disableKeys,
      openTool,
      summary: `Fokus peta ke ${place.label}${layerText}`,
    };
  }

  if (matchedLayers.length > 0 || openTool) {
    return {
      kind: 'layer-toggle',
      layersToEnable: isDisable ? [] : matchedLayers.map((l) => l.key),
      layersToDisable: isDisable ? matchedLayers.map((l) => l.key) : [],
      openTool,
      summary: matchedLayers.length
        ? `${isDisable ? 'Menonaktifkan' : 'Mengaktifkan'} layer: ${matchedLayers.map((l) => l.label).join(', ')}`
        : `Membuka panel ${openTool === 'area' ? 'Area & GeoJSON' : openTool === 'proximity' ? 'Radar Proksimitas' : 'Rute OSRM'}`,
    };
  }

  return {
    kind: 'unknown',
    summary: `Perintah "${text}" tidak cocok dengan aturan cepat — coba nama kota (Jakarta, Laut Merah, Taiwan), layer (gempa, konflik, telegram, terminator), atau RECON (cek ip 8.8.8.8, dns cloudflare.com, cve nginx).`,
  };
}
