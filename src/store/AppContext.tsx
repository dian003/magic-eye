import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import type {
  AppearancePrefs,
  ArgosStats,
  BasemapMode,
  Camera,
  CameraStatusCheck,
  IntelLayerKey,
  MapFocusTarget,
  NewsStream,
  NotificationItem,
  QuakeItem,
  RoutePath,
  SensorMode,
  SseStatus,
  TjBus,
  ToastItem,
} from './types';
import {
  fetchArgosStats,
  fetchBaseCameras,
  fetchNewsStreams,
  fetchQuakes,
  probeCameraStream,
} from '../services/api';
import { shouldReduceMotion, useSystemReducedMotion } from '../motion/reducedMotion';
import { buildUrlWithQuery, normalizeRoutePath } from './selectors';

const PREFS_KEY = 'me_v20_appearance';
const FAV_KEY = 'me_v20_favorites';
const ORDER_KEY = 'me_v20_order';

export const DEFAULT_APPEARANCE: AppearancePrefs = {
  theme: 'light',
  palette: 'emerald',
  surface: 'solid',
  radiusScale: 1,
  headingFont: 'jakarta',
  density: 'comfortable',
  motion: 'full',
};

function readStorageJson<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return { ...fallback, ...JSON.parse(raw) };
  } catch {
    return fallback;
  }
}

function readStorageArray(key: string): string[] {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((x) => typeof x === 'string') : [];
  } catch {
    return [];
  }
}

export interface AppContextValue {
  // Routing
  route: RoutePath;
  query: URLSearchParams;
  navigate: (path: RoutePath, params?: Record<string, string | undefined>) => void;

  // Domain data
  cameras: Camera[];
  camerasLoading: boolean;
  camerasError: string | null;
  reloadCameras: () => void;
  newsStreams: NewsStream[];
  argosStats: ArgosStats | null;
  quakes: QuakeItem[];
  tjBuses: TjBus[];
  sseStatus: SseStatus;

  // Map & intel controls
  activeLayers: Set<IntelLayerKey>;
  toggleLayer: (layer: IntelLayerKey) => void;
  setLayerEnabled: (layer: IntelLayerKey, enabled: boolean) => void;
  sensorMode: SensorMode;
  setSensorMode: (mode: SensorMode) => void;
  basemap: BasemapMode;
  setBasemap: (mode: BasemapMode) => void;
  mapFocus: MapFocusTarget | null;
  focusMapAt: (lat: number, lng: number, zoom?: number, label?: string, cameraId?: string) => void;

  // Camera interactions
  playingCamera: Camera | null;
  openPlayer: (cam: Camera) => void;
  closePlayer: () => void;
  detailCamera: Camera | null;
  openDetail: (cam: Camera) => void;
  closeDetail: () => void;
  favorites: Set<string>;
  toggleFavorite: (id: string) => void;
  customOrder: string[];
  reorderCameras: (sourceId: string, targetId: string) => void;
  frozenCards: Set<string>;
  toggleFreezeCard: (id: string) => void;
  cameraStatuses: Record<string, CameraStatusCheck>;
  checkCameraLive: (cam: Camera) => Promise<void>;

  // Global overlays
  paletteOpen: boolean;
  setPaletteOpen: (open: boolean) => void;
  notificationsOpen: boolean;
  setNotificationsOpen: (open: boolean) => void;
  shortcutsOpen: boolean;
  setShortcutsOpen: (open: boolean) => void;

  // Notifications & toasts
  notifications: NotificationItem[];
  unreadCount: number;
  markAllNotificationsRead: () => void;
  toasts: ToastItem[];
  pushToast: (message: string, tone?: ToastItem['tone']) => void;
  dismissToast: (id: string) => void;

  // Appearance & motion
  appearance: AppearancePrefs;
  resolvedTheme: 'light' | 'dark';
  reducedMotion: boolean;
  updateAppearance: (patch: Partial<AppearancePrefs>) => void;
  resetAppearance: () => void;
}

const AppContext = createContext<AppContextValue | null>(null);

export function AppProvider({ children }: { children: React.ReactNode }) {
  // SPA History Router state
  const [route, setRoute] = useState<RoutePath>(() => normalizeRoutePath(window.location.pathname));
  const [queryStr, setQueryStr] = useState<string>(() => window.location.search);

  // Domain state
  const [cameras, setCameras] = useState<Camera[]>([]);
  const [camerasLoading, setCamerasLoading] = useState(true);
  const [camerasError, setCamerasError] = useState<string | null>(null);
  const [newsStreams, setNewsStreams] = useState<NewsStream[]>([]);
  const [argosStats, setArgosStats] = useState<ArgosStats | null>(null);
  const [quakes, setQuakes] = useState<QuakeItem[]>([]);
  const [tjBuses, setTjBuses] = useState<TjBus[]>([]);
  const [sseStatus, setSseStatus] = useState<SseStatus>('connecting');

  // Map & Intel layers
  const [activeLayers, setActiveLayers] = useState<Set<IntelLayerKey>>(() => new Set<IntelLayerKey>(['quakes']));
  const [sensorMode, setSensorMode] = useState<SensorMode>('normal');
  const [basemap, setBasemap] = useState<BasemapMode>('osm');
  const [mapFocus, setMapFocus] = useState<MapFocusTarget | null>(null);

  // Overlays & Camera interaction
  const [playingCamera, setPlayingCamera] = useState<Camera | null>(null);
  const [detailCamera, setDetailCamera] = useState<Camera | null>(null);
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [shortcutsOpen, setShortcutsOpen] = useState(false);

  // Favorites, order, frozen preview cards, live probe status
  const [favoritesList, setFavoritesList] = useState<string[]>(() => readStorageArray(FAV_KEY));
  const [customOrder, setCustomOrder] = useState<string[]>(() => readStorageArray(ORDER_KEY));
  const [frozenCards, setFrozenCards] = useState<Set<string>>(() => new Set());
  const [cameraStatuses, setCameraStatuses] = useState<Record<string, CameraStatusCheck>>({});

  // Appearance preferences
  const [appearance, setAppearance] = useState<AppearancePrefs>(() =>
    readStorageJson<AppearancePrefs>(PREFS_KEY, DEFAULT_APPEARANCE)
  );
  const systemReduced = useSystemReducedMotion();
  const [systemDark, setSystemDark] = useState<boolean>(() =>
    typeof window !== 'undefined' && window.matchMedia('(prefers-color-scheme: dark)').matches
  );

  // Notifications & Toasts
  const [notifications, setNotifications] = useState<NotificationItem[]>([
    {
      id: 'init-base',
      title: 'Katalog Kamera Siap',
      detail: '5.470 titik CCTV Jakarta, Tol, Nusantara & Dunia terhubung dengan proxy HLS lokal.',
      time: Date.now() - 120000,
      severity: 'ok',
      read: false,
    },
  ]);
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const toastSeq = useRef(0);

  const pushToast = useCallback((message: string, tone: ToastItem['tone'] = 'info') => {
    const id = `t-${++toastSeq.current}`;
    setToasts((prev) => [...prev.slice(-3), { id, message, tone }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3400);
  }, []);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  // Listen to system color scheme
  useEffect(() => {
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    const onChange = (e: MediaQueryListEvent) => setSystemDark(e.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  const resolvedTheme: 'light' | 'dark' =
    appearance.theme === 'system' ? (systemDark ? 'dark' : 'light') : appearance.theme;
  const reducedMotion = shouldReduceMotion(appearance.motion, systemReduced);

  // Sync appearance CSS variables & data attributes on <html>
  useEffect(() => {
    const root = document.documentElement;
    root.dataset.theme = resolvedTheme;
    root.dataset.palette = appearance.palette;
    root.dataset.surface = appearance.surface;
    root.dataset.headingFont = appearance.headingFont;
    root.dataset.density = appearance.density;
    root.dataset.motion = reducedMotion ? 'calm' : appearance.motion;
    root.style.setProperty('--radius-scale', String(appearance.radiusScale));
    try {
      window.localStorage.setItem(PREFS_KEY, JSON.stringify(appearance));
    } catch {
      // ignore quota errors
    }
  }, [appearance, resolvedTheme, reducedMotion]);

  // History API navigation
  const navigate = useCallback((path: RoutePath, params?: Record<string, string | undefined>) => {
    const targetUrl = params ? buildUrlWithQuery(path, params) : path;
    const current = `${window.location.pathname}${window.location.search}`;
    if (current !== targetUrl) {
      window.history.pushState({ path }, '', targetUrl);
    }
    setRoute(path);
    setQueryStr(window.location.search);
  }, []);

  useEffect(() => {
    const onPop = () => {
      setRoute(normalizeRoutePath(window.location.pathname));
      setQueryStr(window.location.search);
    };
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, []);

  // Load base datasets
  const loadInitialData = useCallback(() => {
    const ac = new AbortController();
    setCamerasLoading(true);
    setCamerasError(null);

    fetchBaseCameras(ac.signal)
      .then((list) => {
        setCameras(list);
        setCamerasLoading(false);
      })
      .catch((err) => {
        if (ac.signal.aborted) return;
        setCamerasError(err?.message || 'Gagal memuat katalog kamera');
        setCamerasLoading(false);
      });

    fetchNewsStreams(ac.signal).then(setNewsStreams).catch(() => {});
    fetchArgosStats(ac.signal).then(setArgosStats).catch(() => {});
    fetchQuakes(ac.signal).then((q) => { if (q.length) setQuakes(q); }).catch(() => {});

    return () => ac.abort();
  }, []);

  useEffect(() => {
    return loadInitialData();
  }, [loadInitialData]);

  // Real-time SSE connection (/api/sse) for quakes + TransJakarta buses
  useEffect(() => {
    let es: EventSource | null = null;
    let closed = false;

    const connect = () => {
      if (closed) return;
      setSseStatus('connecting');
      es = new EventSource('/api/sse');

      es.addEventListener('hello', () => {
        setSseStatus('live');
      });

      es.addEventListener('quakes', (ev) => {
        try {
          const rawList = JSON.parse((ev as MessageEvent).data) as QuakeItem[];
          if (Array.isArray(rawList) && rawList.length) {
            const list = rawList.map((q, idx) => ({
              ...q,
              id: String(q.id || `${q.src}-${q.time}-${q.lat}-${q.lng}-${idx}`),
            }));
            setQuakes(list);
            const newest = list[0];
            if (newest && newest.mag >= 4.5) {
              setNotifications((prev) => {
                if (prev.some((n) => n.id === `q-${newest.id}`)) return prev;
                return [
                  {
                    id: `q-${newest.id}`,
                    title: `Gempa M ${newest.mag.toFixed(1)} (${newest.src})`,
                    detail: newest.place,
                    time: newest.time || Date.now(),
                    severity: newest.mag >= 5.5 ? 'danger' : 'warn',
                    read: false,
                    lat: newest.lat,
                    lng: newest.lng,
                  },
                  ...prev.slice(0, 24),
                ];
              });
            }
          }
        } catch {
          // ignore malformed event
        }
      });

      es.addEventListener('tj', (ev) => {
        try {
          const msg = JSON.parse((ev as MessageEvent).data);
          if (msg && Array.isArray(msg.buses)) {
            setTjBuses(msg.buses);
          }
        } catch {
          // ignore
        }
      });

      es.onerror = () => {
        setSseStatus('reconnecting');
      };
    };

    connect();
    return () => {
      closed = true;
      es?.close();
    };
  }, []);

  // Global keyboard shortcuts (Ctrl+K / Cmd+K, ?, Escape) — never steal from inputs
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const inEditable =
        !!target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable);

      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setPaletteOpen((v) => !v);
        return;
      }

      if (inEditable) return;

      if (e.key === '?' && !e.ctrlKey && !e.metaKey && !e.altKey) {
        e.preventDefault();
        setShortcutsOpen((v) => !v);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  // Favorites persistence
  const favorites = useMemo(() => new Set(favoritesList), [favoritesList]);
  const toggleFavorite = useCallback(
    (id: string) => {
      setFavoritesList((prev) => {
        const exists = prev.includes(id);
        const next = exists ? prev.filter((x) => x !== id) : [id, ...prev];
        try {
          window.localStorage.setItem(FAV_KEY, JSON.stringify(next));
        } catch {
          // ignore
        }
        pushToast(exists ? 'Dihapus dari kamera favorit' : 'Disimpan ke kamera favorit', 'ok');
        return next;
      });
    },
    [pushToast]
  );

  const reorderCameras = useCallback((sourceId: string, targetId: string) => {
    if (sourceId === targetId) return;
    setCustomOrder((prev) => {
      const next = prev.filter((id) => id !== sourceId);
      const idx = next.indexOf(targetId);
      if (idx === -1) {
        next.unshift(sourceId, targetId);
      } else {
        next.splice(idx, 0, sourceId);
      }
      try {
        window.localStorage.setItem(ORDER_KEY, JSON.stringify(next.slice(0, 200)));
      } catch {
        // ignore
      }
      return next;
    });
  }, []);

  const toggleFreezeCard = useCallback((id: string) => {
    setFrozenCards((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }, []);

  const checkCameraLive = useCallback(async (cam: Camera) => {
    setCameraStatuses((prev) => ({ ...prev, [cam.id]: { state: 'checking' } }));
    const verdict = await probeCameraStream(cam);
    setCameraStatuses((prev) => ({
      ...prev,
      [cam.id]: { state: verdict, checkedAt: Date.now() },
    }));
  }, []);

  const toggleLayer = useCallback((layer: IntelLayerKey) => {
    setActiveLayers((prev) => {
      const next = new Set(prev);
      if (next.has(layer)) next.delete(layer);
      else next.add(layer);
      return next;
    });
  }, []);

  const setLayerEnabled = useCallback((layer: IntelLayerKey, enabled: boolean) => {
    setActiveLayers((prev) => {
      const next = new Set(prev);
      if (enabled) next.add(layer);
      else next.delete(layer);
      return next;
    });
  }, []);

  const focusMapAt = useCallback(
    (lat: number, lng: number, zoom = 14, label?: string, cameraId?: string) => {
      setMapFocus({ lat, lng, zoom, label, cameraId, nonce: Date.now() });
      navigate('/map', {
        lat: lat.toFixed(4),
        lng: lng.toFixed(4),
        z: String(zoom),
      });
    },
    [navigate]
  );

  const updateAppearance = useCallback((patch: Partial<AppearancePrefs>) => {
    setAppearance((prev) => ({ ...prev, ...patch }));
  }, []);

  const resetAppearance = useCallback(() => {
    setAppearance(DEFAULT_APPEARANCE);
    pushToast('Preferensi tampilan dikembalikan ke bawaan', 'info');
  }, [pushToast]);

  const markAllNotificationsRead = useCallback(() => {
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
  }, []);

  const unreadCount = useMemo(() => notifications.filter((n) => !n.read).length, [notifications]);
  const query = useMemo(() => new URLSearchParams(queryStr), [queryStr]);

  const value = useMemo<AppContextValue>(
    () => ({
      route,
      query,
      navigate,
      cameras,
      camerasLoading,
      camerasError,
      reloadCameras: loadInitialData,
      newsStreams,
      argosStats,
      quakes,
      tjBuses,
      sseStatus,
      activeLayers,
      toggleLayer,
      setLayerEnabled,
      sensorMode,
      setSensorMode,
      basemap,
      setBasemap,
      mapFocus,
      focusMapAt,
      playingCamera,
      openPlayer: (cam) => setPlayingCamera(cam),
      closePlayer: () => setPlayingCamera(null),
      detailCamera,
      openDetail: (cam) => setDetailCamera(cam),
      closeDetail: () => setDetailCamera(null),
      favorites,
      toggleFavorite,
      customOrder,
      reorderCameras,
      frozenCards,
      toggleFreezeCard,
      cameraStatuses,
      checkCameraLive,
      paletteOpen,
      setPaletteOpen,
      notificationsOpen,
      setNotificationsOpen,
      shortcutsOpen,
      setShortcutsOpen,
      notifications,
      unreadCount,
      markAllNotificationsRead,
      toasts,
      pushToast,
      dismissToast,
      appearance,
      resolvedTheme,
      reducedMotion,
      updateAppearance,
      resetAppearance,
    }),
    [
      route,
      query,
      navigate,
      cameras,
      camerasLoading,
      camerasError,
      loadInitialData,
      newsStreams,
      argosStats,
      quakes,
      tjBuses,
      sseStatus,
      activeLayers,
      toggleLayer,
      setLayerEnabled,
      sensorMode,
      basemap,
      mapFocus,
      focusMapAt,
      playingCamera,
      detailCamera,
      favorites,
      toggleFavorite,
      customOrder,
      reorderCameras,
      frozenCards,
      toggleFreezeCard,
      cameraStatuses,
      checkCameraLive,
      paletteOpen,
      notificationsOpen,
      shortcutsOpen,
      notifications,
      unreadCount,
      markAllNotificationsRead,
      toasts,
      pushToast,
      dismissToast,
      appearance,
      resolvedTheme,
      reducedMotion,
      updateAppearance,
      resetAppearance,
    ]
  );

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used within AppProvider');
  return ctx;
}
