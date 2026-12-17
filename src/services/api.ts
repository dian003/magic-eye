import type {
  ArgosStats,
  Camera,
  FirePoint,
  FlightItem,
  HotspotData,
  NewsStream,
  QuakeItem,
  WindPoint,
} from '../store/types';

async function fetchJson<T>(url: string, signal?: AbortSignal): Promise<T> {
  const res = await fetch(url, { signal });
  if (!res.ok) {
    throw new Error(`HTTP ${res.status} untuk ${url}`);
  }
  return res.json() as Promise<T>;
}

export function buildProxyUrl(targetUrl: string): string {
  return `/api/proxy/stream?url=${encodeURIComponent(targetUrl)}`;
}

export async function fetchBaseCameras(signal?: AbortSignal): Promise<Camera[]> {
  const raw = await fetchJson<Camera[]>('/api/cameras-base', signal);
  return raw.map((c, idx) => ({
    ...c,
    id: String(c.id ?? c.key ?? idx),
  }));
}

export async function fetchNewsStreams(signal?: AbortSignal): Promise<NewsStream[]> {
  return fetchJson<NewsStream[]>('/api/news-streams', signal);
}

export async function fetchArgosStats(signal?: AbortSignal): Promise<ArgosStats> {
  return fetchJson<ArgosStats>('/api/argos-stats', signal);
}

export async function fetchQuakes(signal?: AbortSignal): Promise<QuakeItem[]> {
  const raw = await fetchJson<QuakeItem[]>('/api/layers/quakes', signal);
  return raw.map((q, idx) => ({
    ...q,
    id: String(q.id || `${q.src}-${q.time}-${q.lat}-${q.lng}-${idx}`),
  }));
}

export async function fetchFires(signal?: AbortSignal): Promise<FirePoint[]> {
  const data = await fetchJson<{ pts?: FirePoint[] } | FirePoint[]>('/api/layers/fires', signal);
  return Array.isArray(data) ? data : data.pts || [];
}

export async function fetchFlights(lat: number, lng: number, dist = 80, signal?: AbortSignal): Promise<FlightItem[]> {
  const data = await fetchJson<{ ac?: FlightItem[] }>(
    `/api/layers/flights?lat=${lat.toFixed(3)}&lng=${lng.toFixed(3)}&dist=${dist}`,
    signal
  );
  return (data.ac || []).filter((f) => Number.isFinite(f.lat) && Number.isFinite(f.lon));
}

export async function fetchWind(
  bbox: { s: number; w: number; n: number; e: number },
  signal?: AbortSignal
): Promise<WindPoint[]> {
  return fetchJson<WindPoint[]>(
    `/api/layers/wind?s=${bbox.s.toFixed(2)}&w=${bbox.w.toFixed(2)}&n=${bbox.n.toFixed(2)}&e=${bbox.e.toFixed(2)}`,
    signal
  );
}

export async function fetchHotspots(signal?: AbortSignal): Promise<HotspotData> {
  const res = await fetch('/api/layers/hotspots', { signal });
  if (res.status === 503) {
    return { count: 0, items: [], byProv: {}, error: 'Data SiPongi sedang disiapkan di server' };
  }
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return res.json() as Promise<HotspotData>;
}

export async function fetchArgosFeature<T = unknown>(
  fname: 'estrechos' | 'frontlines' | 'frontlines-world' | 'tv-canales' | 'puertos' | 'overlays' | 'regions-index',
  signal?: AbortSignal
): Promise<T> {
  return fetchJson<T>(`/api/argos/feat/${fname}`, signal);
}

export async function fetchEonetWeather(signal?: AbortSignal): Promise<
  Array<{ id: string; title: string; category: string; lat: number; lng: number; date: string }>
> {
  const data = await fetchJson<{
    events?: Array<{
      id: string;
      title: string;
      categories?: Array<{ title: string }>;
      geometry?: Array<{ date: string; coordinates: [number, number] }>;
    }>;
  }>('https://eonet.gsfc.nasa.gov/api/v3/events?status=open&limit=60', signal);

  const out: Array<{ id: string; title: string; category: string; lat: number; lng: number; date: string }> = [];
  for (const ev of data.events || []) {
    const g = ev.geometry?.[ev.geometry.length - 1];
    if (!g || !Array.isArray(g.coordinates) || g.coordinates.length < 2) continue;
    const [lng, lat] = g.coordinates;
    if (!Number.isFinite(lat) || !Number.isFinite(lng)) continue;
    out.push({
      id: ev.id,
      title: ev.title,
      category: ev.categories?.[0]?.title || 'Cuaca Ekstrem',
      lat,
      lng,
      date: g.date,
    });
  }
  return out;
}

export interface RainViewerMaps {
  host: string;
  frames: Array<{ time: number; path: string }>;
}

export async function fetchRainRadar(signal?: AbortSignal): Promise<RainViewerMaps> {
  const raw = await fetchJson<{
    host: string;
    radar?: { past?: Array<{ time: number; path: string }>; nowcast?: Array<{ time: number; path: string }> };
  }>(buildProxyUrl('https://api.rainviewer.com/public/weather-maps.json'), signal);
  const frames = [...(raw.radar?.past || []), ...(raw.radar?.nowcast || [])];
  return { host: raw.host || 'https://tilecache.rainviewer.com', frames };
}

export interface RocketLaunchItem {
  id: string;
  name: string;
  net: string;
  provider: string;
  pad: string;
  status: string;
  lat: number;
  lng: number;
}

export async function fetchRocketLaunches(signal?: AbortSignal): Promise<RocketLaunchItem[]> {
  const raw = await fetchJson<{
    results?: Array<{
      id: string;
      name: string;
      net: string;
      status?: { abbrev?: string; name?: string };
      launch_service_provider?: { name?: string };
      pad?: { name?: string; latitude?: string | number; longitude?: string | number };
    }>;
  }>('https://ll.thespacedevs.com/2.2.0/launch/upcoming/?limit=15', signal);

  return (raw.results || [])
    .map((r) => ({
      id: r.id,
      name: r.name,
      net: r.net,
      provider: r.launch_service_provider?.name || 'Launch Provider',
      pad: r.pad?.name || 'Launch Pad',
      status: r.status?.abbrev || r.status?.name || 'TBD',
      lat: Number(r.pad?.latitude),
      lng: Number(r.pad?.longitude),
    }))
    .filter((r) => Number.isFinite(r.lat) && Number.isFinite(r.lng));
}

export interface RadioStationItem {
  id: string;
  name: string;
  country: string;
  url: string;
  lat: number;
  lng: number;
  tags: string;
}

export async function fetchWorldRadio(signal?: AbortSignal): Promise<RadioStationItem[]> {
  const raw = await fetchJson<
    Array<{
      stationuuid: string;
      name: string;
      country: string;
      url_resolved: string;
      geo_lat: number | null;
      geo_long: number | null;
      tags: string;
    }>
  >(
    buildProxyUrl(
      'https://de1.api.radio-browser.info/json/stations/search?limit=80&has_geo_info=true&order=clickcount&reverse=true&hidebroken=true'
    ),
    signal
  );

  return (raw || [])
    .filter((s) => Number.isFinite(Number(s.geo_lat)) && Number.isFinite(Number(s.geo_long)) && s.url_resolved)
    .map((s) => ({
      id: s.stationuuid,
      name: s.name.trim(),
      country: s.country || 'Global',
      url: s.url_resolved,
      lat: Number(s.geo_lat),
      lng: Number(s.geo_long),
      tags: s.tags || '',
    }));
}

export interface AisShipItem {
  mmsi: number;
  lat: number;
  lng: number;
  sog: number;
  cog: number;
}

export async function fetchAisShips(signal?: AbortSignal): Promise<AisShipItem[]> {
  const raw = await fetchJson<{
    features?: Array<{
      mmsi?: number;
      geometry?: { coordinates?: [number, number] };
      properties?: { mmsi?: number; sog?: number; cog?: number };
    }>;
  }>(buildProxyUrl('https://meri.digitraffic.fi/api/ais/v1/locations'), signal);

  return (raw.features || [])
    .slice(0, 220)
    .map((f) => ({
      mmsi: Number(f.properties?.mmsi ?? f.mmsi ?? 0),
      lng: Number(f.geometry?.coordinates?.[0]),
      lat: Number(f.geometry?.coordinates?.[1]),
      sog: Number(f.properties?.sog ?? 0),
      cog: Number(f.properties?.cog ?? 0),
    }))
    .filter((s) => Number.isFinite(s.lat) && Number.isFinite(s.lng));
}

export const SAT_GROUPS: Record<string, { label: string; cap: number }> = {
  stations: { label: 'Stasiun Luar Angkasa', cap: 80 },
  visual: { label: 'Satelit Paling Terang', cap: 120 },
  weather: { label: 'Satelit Cuaca', cap: 120 },
  science: { label: 'Sains & Observasi', cap: 100 },
  'gps-ops': { label: 'Navigasi GPS', cap: 90 },
  starlink: { label: 'Konstelasi Starlink', cap: 180 },
};

export async function fetchSatelliteTle(group: string, signal?: AbortSignal): Promise<string> {
  const url = buildProxyUrl(`https://celestrak.org/NORAD/elements/gp.php?GROUP=${encodeURIComponent(group)}&FORMAT=tle`);
  const res = await fetch(url, { signal });
  if (!res.ok) throw new Error(`TLE HTTP ${res.status}`);
  return res.text();
}

export async function fetchTjStatic(signal?: AbortSignal): Promise<{
  stops?: Array<{ id: string; name: string; lat: number; lng: number }>;
  routes?: Record<string, { name?: string; color?: string }>;
}> {
  const res = await fetch('/api/tj/static', { signal });
  if (!res.ok) return { stops: [], routes: {} };
  return res.json();
}

export async function fetchTjHalteArrivals(halteId: string, signal?: AbortSignal): Promise<{
  id: string;
  arrivals?: Array<{ route?: string; headsign?: string; etaMin?: number; busId?: string }>;
  error?: string;
}> {
  return fetchJson(`/api/tj/halte/${encodeURIComponent(halteId)}`, signal);
}

export async function searchTjGeo(query: string, signal?: AbortSignal): Promise<
  Array<{ name: string; lat: number; lng: number; type: string }>
> {
  if (query.trim().length < 3) return [];
  return fetchJson(`/api/tj/geo?q=${encodeURIComponent(query.trim())}`, signal);
}

export async function probeCameraStream(cam: Camera): Promise<'online' | 'offline'> {
  const ch = cam.channels?.[0];
  if (!ch) return 'offline';
  const target = ch.hls || ch.mp4 || ch.frame;
  if (!target) return 'offline';
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 5000);
    const res = await fetch(buildProxyUrl(target), { method: 'GET', signal: controller.signal });
    clearTimeout(timer);
    return res.ok ? 'online' : 'offline';
  } catch {
    return 'offline';
  }
}

export interface MilFlightItem extends FlightItem {
  desc?: string;
  squawk?: string;
  military?: boolean;
}

export async function fetchMilFlights(signal?: AbortSignal): Promise<MilFlightItem[]> {
  const data = await fetchJson<{ ac?: MilFlightItem[] }>('/api/layers/mil-flights', signal);
  return (data.ac || []).filter((f) => Number.isFinite(f.lat) && Number.isFinite(f.lon));
}

export interface AirQualityPoint {
  id: string;
  lat: number;
  lng: number;
  usAqi: number;
  pm25: number;
  pm10: number;
  no2: number;
  o3: number;
  source: string;
}

export async function fetchAirQuality(
  bbox: { s: number; w: number; n: number; e: number },
  signal?: AbortSignal
): Promise<AirQualityPoint[]> {
  const data = await fetchJson<{ points?: AirQualityPoint[] }>(
    `/api/layers/air-quality?s=${bbox.s.toFixed(2)}&w=${bbox.w.toFixed(2)}&n=${bbox.n.toFixed(2)}&e=${bbox.e.toFixed(2)}`,
    signal
  );
  return data.points || [];
}

export interface WildlifeItem {
  id: string;
  species: string;
  scientificName: string;
  iconicTaxon: string;
  place: string;
  observedOn: string;
  lat: number;
  lng: number;
  photo: string;
  url: string;
}

export async function fetchWildlife(
  lat: number,
  lng: number,
  radius = 45,
  signal?: AbortSignal
): Promise<WildlifeItem[]> {
  const data = await fetchJson<{ items?: WildlifeItem[] }>(
    `/api/layers/wildlife?lat=${lat.toFixed(3)}&lng=${lng.toFixed(3)}&radius=${radius}`,
    signal
  );
  return data.items || [];
}

export interface SubseaCableData {
  updated?: string;
  source?: string;
  cables: Array<{
    id: string;
    name: string;
    capacityTbps: number;
    lengthKm: number;
    rfs: string;
    color: string;
    landings: string[];
    coords: Array<[number, number]>;
  }>;
  landings: Array<{
    name: string;
    lat: number;
    lng: number;
    cables: string[];
  }>;
}

export async function fetchSubseaCables(signal?: AbortSignal): Promise<SubseaCableData> {
  return fetchJson<SubseaCableData>('/api/layers/cables', signal);
}

export interface StreetPhotoItem {
  id: string;
  lat: number;
  lng: number;
  thumb: string;
  capturedAt: string;
  heading: number;
  provider: string;
}

export async function fetchStreetLevel(
  bbox: { s: number; w: number; n: number; e: number },
  signal?: AbortSignal
): Promise<{ provider: string; items: StreetPhotoItem[]; error?: string }> {
  return fetchJson(
    `/api/layers/street-level?s=${bbox.s.toFixed(3)}&w=${bbox.w.toFixed(3)}&n=${bbox.n.toFixed(3)}&e=${bbox.e.toFixed(3)}`,
    signal
  );
}

export interface GlobalAlertItem {
  id: string;
  title: string;
  category: string;
  severity: 'info' | 'warn' | 'danger';
  date: string;
  lat: number;
  lng: number;
  url: string;
  source: string;
}

export async function fetchGlobalAlerts(signal?: AbortSignal): Promise<{ source: string; alerts: GlobalAlertItem[] }> {
  return fetchJson('/api/layers/gdelt', signal);
}

export interface PlaceSearchResult {
  id: string;
  name: string;
  label: string;
  type: string;
  lat: number;
  lng: number;
}

export async function searchPlacesPhoton(query: string, signal?: AbortSignal): Promise<PlaceSearchResult[]> {
  if (query.trim().length < 2) return [];
  return fetchJson<PlaceSearchResult[]>(`/api/places/search?q=${encodeURIComponent(query.trim())}`, signal);
}

export interface RouteDirectionsResult {
  distanceKm: number;
  durationMin: number;
  coords: Array<[number, number]>;
}

export async function fetchDrivingRoute(
  from: { lat: number; lng: number },
  to: { lat: number; lng: number },
  signal?: AbortSignal
): Promise<RouteDirectionsResult> {
  return fetchJson<RouteDirectionsResult>(
    `/api/directions?fromLat=${from.lat.toFixed(5)}&fromLng=${from.lng.toFixed(5)}&toLat=${to.lat.toFixed(5)}&toLng=${to.lng.toFixed(5)}`,
    signal
  );
}

export interface ProviderStatusItem {
  id: string;
  name: string;
  category: string;
  tier: 'keyless' | 'free-key' | 'metered';
  envVars: string[];
  configured: boolean;
  fallbackActive: boolean;
  fallbackLabel: string;
  layer: string;
  docsUrl: string;
}

export interface ProvidersStatusResponse {
  updatedAt: string;
  total: number;
  configuredCount: number;
  keylessCount: number;
  providers: ProviderStatusItem[];
}

export async function fetchProvidersStatus(signal?: AbortSignal): Promise<ProvidersStatusResponse> {
  return fetchJson<ProvidersStatusResponse>('/api/providers/status', signal);
}

// ===== OSIRIS OSINT, Space Weather, Conflict Zones, Telegram & RECON APIs =====

export interface ConflictHeadline {
  title: string;
  url: string;
  outlet: string;
  pubDate: string;
}

export interface ConflictZoneItem {
  id: string;
  name: string;
  severity: 'active' | 'high' | 'elevated';
  label: string;
  lat: number;
  lng: number;
  note: string;
  headlines: ConflictHeadline[];
}

export async function fetchConflictZones(signal?: AbortSignal): Promise<{
  updatedAt: string;
  headlineCount: number;
  zones: ConflictZoneItem[];
}> {
  return fetchJson('/api/osiris/conflicts', signal);
}

export interface TelegramPostItem {
  id: string;
  channel: string;
  text: string;
  url: string;
  time: string;
  place: string | null;
  lat: number | null;
  lng: number | null;
}

export async function fetchTelegramOsint(signal?: AbortSignal): Promise<{
  updatedAt: string;
  channels: string[];
  total: number;
  geolocatedCount: number;
  posts: TelegramPostItem[];
}> {
  return fetchJson('/api/osiris/telegram', signal);
}

export interface SpaceWeatherResponse {
  updatedAt: string;
  source: string;
  latestKp: number;
  scale: string;
  status: string;
  tone: 'ok' | 'info' | 'warn' | 'danger';
  series: Array<{ time: string; kp: number; aRunning: number }>;
}

export async function fetchSpaceWeather(signal?: AbortSignal): Promise<SpaceWeatherResponse> {
  return fetchJson<SpaceWeatherResponse>('/api/osiris/space-weather', signal);
}

export interface StrategicPortItem {
  name: string;
  country: string;
  lat: number;
  lng: number;
  rank: string;
}

export async function fetchStrategicPorts(signal?: AbortSignal): Promise<{
  count: number;
  ports: StrategicPortItem[];
}> {
  return fetchJson('/api/osiris/ports', signal);
}

export interface DnsReconResult {
  host: string;
  queriedAt: string;
  records: {
    A: string[];
    AAAA: string[];
    MX: Array<{ exchange: string; priority: number }>;
    NS: string[];
    TXT: string[];
    CNAME: string[];
    SOA: { nsname: string; hostmaster: string; serial: number } | null;
  };
}

export async function fetchReconDns(host: string, signal?: AbortSignal): Promise<DnsReconResult> {
  const res = await fetch(`/api/osint/dns?host=${encodeURIComponent(host)}`, { signal });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || `HTTP ${res.status}`);
  return data;
}

export interface SdnMatchItem {
  id: string;
  name: string;
  type: string;
  program: string;
  country: string;
  remarks: string;
}

export interface WhoisReconResult {
  host: string;
  source: string;
  status: string[];
  registrar: string;
  entities: Array<{ roles: string[]; name: string }>;
  nameservers: string[];
  created: string | null;
  updated: string | null;
  expires: string | null;
  sdnMatches: SdnMatchItem[];
}

export async function fetchReconWhois(host: string, signal?: AbortSignal): Promise<WhoisReconResult> {
  const res = await fetch(`/api/osint/whois?host=${encodeURIComponent(host)}`, { signal });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || `HTTP ${res.status}`);
  return data;
}

export interface SslReconResult {
  host: string;
  resolvedIp: string;
  authorized: boolean;
  protocol: string;
  cipher: string;
  subject: string;
  issuer: string;
  validFrom: string;
  validTo: string;
  daysRemaining: number | null;
  san: string[];
  fingerprint256: string;
}

export async function fetchReconSsl(host: string, signal?: AbortSignal): Promise<SslReconResult> {
  const res = await fetch(`/api/osint/ssl?host=${encodeURIComponent(host)}`, { signal });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || `HTTP ${res.status}`);
  return data;
}

export interface IpReconResult {
  query: string;
  ip: string;
  type: string;
  country: string;
  countryCode: string;
  region: string;
  city: string;
  lat: number;
  lng: number;
  asn: string;
  org: string;
  isp: string;
  timezone: string;
  sdnMatches: SdnMatchItem[];
}

export async function fetchReconIp(ip: string, signal?: AbortSignal): Promise<IpReconResult> {
  const res = await fetch(`/api/osint/ip?ip=${encodeURIComponent(ip)}`, { signal });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || `HTTP ${res.status}`);
  return data;
}

export interface PortScanResult {
  host: string;
  resolvedIp: string;
  scannedAt: string;
  ports: Array<{ port: number; service: string; open: boolean; latencyMs: number | null }>;
}

export async function fetchReconPorts(host: string, signal?: AbortSignal): Promise<PortScanResult> {
  const res = await fetch(`/api/osint/ports?host=${encodeURIComponent(host)}`, { signal });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || `HTTP ${res.status}`);
  return data;
}

export interface CveItem {
  id: string;
  published: string;
  severity: string;
  score: number | null;
  description: string;
  url: string;
}

export async function fetchReconCve(q: string, signal?: AbortSignal): Promise<{ query: string; total: number; items: CveItem[] }> {
  const res = await fetch(`/api/osint/cve?q=${encodeURIComponent(q)}`, { signal });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || `HTTP ${res.status}`);
  return data;
}

export interface CryptoReconResult {
  chain: 'ETH' | 'BTC';
  address: string;
  sanctioned: boolean;
  sanctionSource: string | null;
  balance: string;
  totalReceived?: string;
  isContract?: boolean;
  name?: string | null;
  txCount?: number | null;
  explorerUrl: string;
}

export async function fetchReconCrypto(address: string, signal?: AbortSignal): Promise<CryptoReconResult> {
  const res = await fetch(`/api/osint/crypto?address=${encodeURIComponent(address)}`, { signal });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || `HTTP ${res.status}`);
  return data;
}

export interface SanctionsSearchResult {
  query: string;
  ofacEthCount: number;
  ofacBtcCount: number;
  samples: Array<{ chain: string; address: string; label: string }>;
  results: SdnMatchItem[];
}

export async function fetchReconSanctions(q: string, signal?: AbortSignal): Promise<SanctionsSearchResult> {
  const res = await fetch(`/api/osint/sanctions?q=${encodeURIComponent(q)}`, { signal });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || `HTTP ${res.status}`);
  return data;
}


