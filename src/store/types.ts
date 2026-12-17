import type { MotionPreference } from '../motion/reducedMotion';

export type RoutePath = '/' | '/map' | '/cameras' | '/intel' | '/recon' | '/analytics' | '/settings';

export type CameraCategory =
  | 'Semua'
  | 'Jakarta'
  | 'Jakarta Timur'
  | 'Tol'
  | 'Bekasi'
  | 'Bogor'
  | 'Tangerang'
  | 'Puncak'
  | 'Nusantara'
  | 'Dunia';

export const CAMERA_CATEGORIES: readonly CameraCategory[] = [
  'Semua',
  'Jakarta',
  'Jakarta Timur',
  'Tol',
  'Bekasi',
  'Bogor',
  'Tangerang',
  'Puncak',
  'Nusantara',
  'Dunia',
] as const;

export interface CameraChannel {
  label?: string;
  type: 'hls' | 'mp4' | 'frame' | 'mjpeg' | 'image' | string;
  hls?: string;
  mp4?: string;
  frame?: string;
  portal?: string;
}

export interface Camera {
  id: string;
  key?: string;
  name: string;
  desc?: string;
  region?: string;
  category: string;
  src: string;
  srcName?: string;
  srcPage?: string;
  lat: number;
  lng: number;
  channels: CameraChannel[];
  area?: string;
  near?: string;
  demo?: boolean;
}

export type IntelLayerKey =
  | 'quakes'
  | 'fires'
  | 'hotspots'
  | 'flights'
  | 'milFlights'
  | 'satellites'
  | 'wind'
  | 'rain'
  | 'weather'
  | 'airQuality'
  | 'wildlife'
  | 'cables'
  | 'gdelt'
  | 'streetLevel'
  | 'ships'
  | 'tj'
  | 'rockets'
  | 'news'
  | 'radio'
  | 'straits'
  | 'frontlines'
  | 'tv'
  | 'conflictZones'
  | 'telegramOsint'
  | 'ports'
  | 'dayNight';

export type SensorMode = 'normal' | 'flir' | 'nvg' | 'crt' | 'noir';
export type BasemapMode = 'osm' | 'sat' | 'dark';

export type ThemeMode = 'light' | 'dark' | 'system';
export type PaletteName = 'emerald' | 'terracotta' | 'cobalt' | 'pine' | 'graphite';
export type SurfaceMode = 'solid' | 'glass';
export type HeadingFont = 'jakarta' | 'oswald';
export type DensityMode = 'comfortable' | 'compact';

export interface AppearancePrefs {
  theme: ThemeMode;
  palette: PaletteName;
  surface: SurfaceMode;
  radiusScale: number; // 0.65 .. 1.35
  headingFont: HeadingFont;
  density: DensityMode;
  motion: MotionPreference;
}

export interface QuakeItem {
  id: string;
  src: 'BMKG' | 'USGS' | string;
  mag: number;
  lat: number;
  lng: number;
  depth?: number;
  place: string;
  time: number;
  potensi?: string;
  dirasakan?: string;
  url?: string;
}

export interface FirePoint {
  lat: number;
  lng: number;
  bright?: number;
  conf?: string;
  date?: string;
  sat?: string;
}

export interface FlightItem {
  hex: string;
  flight?: string;
  r?: string;
  t?: string;
  lat: number;
  lon: number;
  alt_baro?: number | string;
  gs?: number;
  track?: number;
}

export interface WindPoint {
  lat: number;
  lng: number;
  spd: number;
  dir: number;
  gust: number;
}

export interface NewsStream {
  id?: string;
  name: string;
  country?: string;
  city?: string;
  lat: number;
  lng: number;
  ytId?: string;
  hls?: string;
  url?: string;
  lang?: string;
}

export interface HotspotData {
  updatedAt?: string;
  count: number;
  items?: Array<{
    lat: number;
    lng: number;
    prov?: string;
    kab?: string;
    conf?: string;
    sat?: string;
    date?: string;
  }>;
  byProv?: Record<string, number>;
  error?: string;
}

export interface TjBus {
  id: string;
  route: string;
  lat: number;
  lng: number;
  bearing?: number;
  speed?: number;
  headsign?: string;
  ts?: number;
}

export interface TjStop {
  id: string;
  name: string;
  lat: number;
  lng: number;
  corridor?: string;
}

export interface ArgosStats {
  total: number;
  unique: number;
  base: number;
  grand: number;
  dunia: number;
  available: boolean;
  media?: { image: number; stream: number; youtube: number };
  byCat?: Record<string, number>;
}

export interface MapFocusTarget {
  lat: number;
  lng: number;
  zoom?: number;
  label?: string;
  cameraId?: string;
  nonce: number;
}

export interface NotificationItem {
  id: string;
  title: string;
  detail: string;
  time: number;
  severity: 'info' | 'warn' | 'danger' | 'ok';
  read: boolean;
  lat?: number;
  lng?: number;
}

export interface ToastItem {
  id: string;
  message: string;
  tone: 'info' | 'ok' | 'warn' | 'danger';
}

export type SseStatus = 'connecting' | 'live' | 'reconnecting' | 'offline';

export interface CameraStatusCheck {
  state: 'unknown' | 'checking' | 'online' | 'offline';
  checkedAt?: number;
}
