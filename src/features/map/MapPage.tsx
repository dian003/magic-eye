import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import * as satellite from 'satellite.js';
import {
  AlertTriangle,
  Anchor,
  Bus,
  Cable,
  Camera as CameraIcon,
  CloudRain,
  Compass,
  Crosshair,
  Flame,
  Layers,
  Leaf,
  MoonStar,
  Navigation,
  Pentagon,
  Plane,
  Radar,
  Radio,
  Rocket,
  Route,
  Ruler,
  Satellite,
  Search,
  Send,
  Share2,
  ShieldAlert,
  Ship,
  Sparkles,
  Tv,
  Volume2,
  VolumeX,
  Wind,
  X,
} from 'lucide-react';
import { useApp } from '../../store/AppContext';
import {
  CAMERA_CATEGORIES,
  type BasemapMode,
  type Camera,
  type CameraCategory,
  type FlightItem,
  type IntelLayerKey,
  type SensorMode,
} from '../../store/types';
import {
  SAT_GROUPS,
  fetchAirQuality,
  fetchAisShips,
  fetchArgosFeature,
  fetchConflictZones,
  fetchDrivingRoute,
  fetchEonetWeather,
  fetchFires,
  fetchFlights,
  fetchGlobalAlerts,
  fetchHotspots,
  fetchMilFlights,
  fetchRainRadar,
  fetchRocketLaunches,
  fetchSatelliteTle,
  fetchStrategicPorts,
  fetchStreetLevel,
  fetchSubseaCables,
  fetchTelegramOsint,
  fetchWildlife,
  fetchWind,
  fetchWorldRadio,
  searchPlacesPhoton,
  type GlobalAlertItem,
  type MilFlightItem,
  type PlaceSearchResult,
  type RadioStationItem,
  type RainViewerMaps,
  type RouteDirectionsResult,
  type WildlifeItem,
} from '../../services/api';
import {
  formatNumber,
  getCameraCategoryColor,
  matchesCategory,
} from '../../services/format';
import { findNearestCamera } from '../../store/selectors';
import {
  buildProximityRoster,
  classifyAqi,
  escapeHtml,
  findCamerasAlongRoute,
  type ProximityContact,
} from '../../services/spatial';
import {
  buildAreaGeoJson,
  computePolygonAreaKm2,
  computeSolarTerminatorCoords,
  findCamerasInPolygon,
  parseOiCommand,
  type LatLngTuple,
  type OiCommandAction,
  type SavedArea,
} from '../../services/osiris';
import {
  AreaPanel,
  MeasurePanel,
  OiCommandBar,
  ProximityPanel,
  RoutePanel,
  TargetLockHud,
  type LockedTarget,
  type RoutePreset,
} from './MapDockPanels';

const TILE_URLS: Record<BasemapMode, { url: string; attribution: string }> = {
  osm: {
    url: 'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png',
    attribution: '&copy; OpenStreetMap contributors',
  },
  sat: {
    url: 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
    attribution: '&copy; Esri World Imagery',
  },
  dark: {
    url: '/api/tiles/carto/dark/{z}/{x}/{y}.png',
    attribution: '&copy; CARTO / Esri Dark Gray',
  },
};

type DockTab = 'layers' | 'proximity' | 'route' | 'area' | 'measure';

interface IntelToggleMeta {
  key: IntelLayerKey;
  label: string;
  desc: string;
  icon: React.ReactNode;
}

const INTEL_LAYERS: IntelToggleMeta[] = [
  { key: 'quakes', label: 'Gempa Live', desc: 'BMKG & USGS (E)', icon: <Crosshair size={15} /> },
  { key: 'conflictZones', label: 'Zona Konflik (15)', desc: 'OSIRIS + BBC/Al Jazeera', icon: <ShieldAlert size={15} /> },
  { key: 'telegramOsint', label: 'Telegram OSINT', desc: 'Kanal publik tergeolokasi', icon: <Send size={15} /> },
  { key: 'dayNight', label: 'Siang / Malam', desc: 'Terminator surya live (D)', icon: <MoonStar size={15} /> },
  { key: 'ports', label: 'Pelabuhan Strategis', desc: '39 pelabuhan global & RI', icon: <Anchor size={15} /> },
  { key: 'milFlights', label: 'Pesawat Militer', desc: 'ADS-B.lol global', icon: <ShieldAlert size={15} /> },
  { key: 'flights', label: 'Penerbangan Sipil', desc: 'ADS-B radius peta (F)', icon: <Plane size={15} /> },
  { key: 'satellites', label: 'Satelit Orbit (SGP4)', desc: 'CelesTrak TLE live (S)', icon: <Satellite size={15} /> },
  { key: 'cables', label: 'Kabel Bawah Laut', desc: 'Subsea fiber & CLS', icon: <Cable size={15} /> },
  { key: 'airQuality', label: 'Kualitas Udara AQI', desc: 'Open-Meteo PM2.5', icon: <Wind size={15} /> },
  { key: 'wildlife', label: 'Satwa Liar Live', desc: 'iNaturalist sekitar', icon: <Leaf size={15} /> },
  { key: 'streetLevel', label: 'Foto Jalanan', desc: 'Panoramax / Mapillary', icon: <CameraIcon size={15} /> },
  { key: 'gdelt', label: 'Alert Global & EONET', desc: 'EONET + Watchpoint', icon: <AlertTriangle size={15} /> },
  { key: 'fires', label: 'Titik Api FIRMS', desc: 'NASA VIIRS 24 jam', icon: <Flame size={15} /> },
  { key: 'hotspots', label: 'SiPongi KLHK', desc: 'Hotspot Indonesia', icon: <Flame size={15} /> },
  { key: 'wind', label: 'Angin 10m', desc: 'Open-Meteo grid', icon: <Wind size={15} /> },
  { key: 'rain', label: 'Radar Hujan', desc: 'RainViewer animasi', icon: <CloudRain size={15} /> },
  { key: 'weather', label: 'Cuaca Ekstrem', desc: 'NASA EONET', icon: <CloudRain size={15} /> },
  { key: 'tj', label: 'Bus TransJakarta', desc: 'Posisi armada SSE', icon: <Bus size={15} /> },
  { key: 'ships', label: 'Kapal AIS', desc: 'Digitraffic maritim', icon: <Ship size={15} /> },
  { key: 'rockets', label: 'Jadwal Roket', desc: 'Launch Library 2', icon: <Rocket size={15} /> },
  { key: 'news', label: 'Berita Dunia Live', desc: '15 kanal berita', icon: <Tv size={15} /> },
  { key: 'radio', label: 'Radio Dunia', desc: 'Audio stream global', icon: <Radio size={15} /> },
  { key: 'straits', label: 'Selat Strategis', desc: 'Chokepoint maritim', icon: <Navigation size={15} /> },
  { key: 'frontlines', label: 'Garis Konflik', desc: 'Overlay geopolitik', icon: <Layers size={15} /> },
  { key: 'tv', label: 'Kanal TV Argos', desc: 'Siaran global', icon: <Tv size={15} /> },
];

export function MapPage() {
  const {
    cameras,
    quakes,
    tjBuses,
    newsStreams,
    query,
    navigate,
    activeLayers,
    toggleLayer,
    setLayerEnabled,
    sensorMode,
    setSensorMode,
    basemap,
    setBasemap,
    mapFocus,
    openPlayer,
    pushToast,
  } = useApp();

  const mapHostRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const tileRef = useRef<L.TileLayer | null>(null);
  const darkLabelRef = useRef<L.TileLayer | null>(null);
  const camLayerRef = useRef<L.LayerGroup | null>(null);
  const intelGroupsRef = useRef<Partial<Record<IntelLayerKey, L.LayerGroup>>>({});
  const overlayGroupRef = useRef<{
    proximity?: L.LayerGroup;
    route?: L.LayerGroup;
    measure?: L.LayerGroup;
    area?: L.LayerGroup;
    oi?: L.LayerGroup;
  }>({});
  const rainTileRef = useRef<L.TileLayer | null>(null);
  const canvasRendererRef = useRef<L.Canvas | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  const [category, setCategory] = useState<CameraCategory>('Semua');
  const [dockOpen, setDockOpen] = useState(true);
  const [dockTab, setDockTab] = useState<DockTab>(() => {
    const t = query.get('tool');
    if (t === 'proximity' || t === 'route' || t === 'area' || t === 'measure') return t;
    return 'layers';
  });
  const [clickNearestEnabled, setClickNearestEnabled] = useState(true);
  const [searchInput, setSearchInput] = useState('');
  const [placeResults, setPlaceResults] = useState<PlaceSearchResult[]>([]);
  const [searchingPlace, setSearchingPlace] = useState(false);

  const [satGroup, setSatGroup] = useState('stations');
  const [rainData, setRainData] = useState<RainViewerMaps | null>(null);
  const [rainFrameIdx, setRainFrameIdx] = useState(0);
  const [visibleCamCount, setVisibleCamCount] = useState(0);
  const [playingRadio, setPlayingRadio] = useState<RadioStationItem | null>(null);
  const [loadingLayer, setLoadingLayer] = useState<IntelLayerKey | null>(null);

  // Live data mirrors for Proximity Roster
  const [liveFlights, setLiveFlights] = useState<FlightItem[]>([]);
  const [liveMilFlights, setLiveMilFlights] = useState<MilFlightItem[]>([]);
  const [liveWildlife, setLiveWildlife] = useState<WildlifeItem[]>([]);
  const [liveAlerts, setLiveAlerts] = useState<GlobalAlertItem[]>([]);

  // Proximity Radar state
  const [proxCenter, setProxCenter] = useState<{ lat: number; lng: number }>({ lat: -6.2297, lng: 106.8295 });
  const [proxRadiusKm, setProxRadiusKm] = useState<number>(25);

  // Route + CCTV state
  const [fromText, setFromText] = useState('Pasar Rebo Jakarta');
  const [toText, setToText] = useState('Bundaran HI Jakarta');
  const [routeLoading, setRouteLoading] = useState(false);
  const [routeResult, setRouteResult] = useState<RouteDirectionsResult | null>(null);

  // Measure tool state
  const [measureActive, setMeasureActive] = useState(false);
  const [measurePoints, setMeasurePoints] = useState<Array<[number, number]>>([]);

  // Draw & Save Area + GeoJSON state (OSIRIS)
  const [drawAreaActive, setDrawAreaActive] = useState(false);
  const [areaPoints, setAreaPoints] = useState<LatLngTuple[]>([]);
  const [areaName, setAreaName] = useState('Area Pantauan Baru');
  const [savedAreas, setSavedAreas] = useState<SavedArea[]>([]);

  // OI Command state (OSIRIS)
  const [oiOpen, setOiOpen] = useState(false);
  const [oiQuery, setOiQuery] = useState('');
  const [oiLastAction, setOiLastAction] = useState<OiCommandAction | null>(null);

  // Target Lock HUD state
  const [lockedTarget, setLockedTarget] = useState<LockedTarget | null>(null);

  const camerasRef = useRef(cameras);
  camerasRef.current = cameras;
  const openPlayerRef = useRef(openPlayer);
  openPlayerRef.current = openPlayer;
  const clickNearestRef = useRef(clickNearestEnabled);
  clickNearestRef.current = clickNearestEnabled;
  const measureActiveRef = useRef(measureActive);
  measureActiveRef.current = measureActive;
  const drawAreaActiveRef = useRef(drawAreaActive);
  drawAreaActiveRef.current = drawAreaActive;

  const filteredCameras = useMemo(
    () => cameras.filter((c) => matchesCategory(c, category)),
    [cameras, category]
  );
  const filteredRef = useRef(filteredCameras);
  filteredRef.current = filteredCameras;

  const proximityRoster = useMemo(
    () =>
      buildProximityRoster(proxCenter, proxRadiusKm, {
        cameras,
        flights: liveFlights,
        milFlights: liveMilFlights,
        quakes,
        tjBuses,
        wildlife: liveWildlife,
        alerts: liveAlerts,
      }),
    [proxCenter, proxRadiusKm, cameras, liveFlights, liveMilFlights, quakes, tjBuses, liveWildlife, liveAlerts]
  );

  const routeCameras = useMemo(() => {
    if (!routeResult?.coords.length) return [];
    return findCamerasAlongRoute(cameras, routeResult.coords, 0.7, 36);
  }, [cameras, routeResult]);

  const camerasInArea = useMemo(
    () => findCamerasInPolygon(cameras, areaPoints),
    [cameras, areaPoints]
  );

  // Render cameras inside current viewport using high-performance Leaflet Canvas renderer
  const renderViewportCameras = useCallback(() => {
    const map = mapRef.current;
    const layer = camLayerRef.current;
    const renderer = canvasRendererRef.current;
    if (!map || !layer || !renderer) return;

    layer.clearLayers();
    const bounds = map.getBounds().pad(0.15);
    const list = filteredRef.current;
    const inView: Camera[] = [];
    for (const c of list) {
      if (!Number.isFinite(c.lat) || !Number.isFinite(c.lng)) continue;
      if (bounds.contains([c.lat, c.lng])) inView.push(c);
    }

    const cap = 650;
    const step = inView.length > cap ? Math.ceil(inView.length / cap) : 1;
    let plotted = 0;

    for (let i = 0; i < inView.length; i += step) {
      const cam = inView[i];
      const color = getCameraCategoryColor(cam.category);
      const marker = L.circleMarker([cam.lat, cam.lng], {
        renderer,
        radius: map.getZoom() >= 13 ? 8 : map.getZoom() >= 11 ? 6.5 : 5,
        color: '#ffffff',
        weight: 1.8,
        fillColor: color,
        fillOpacity: 0.95,
      });
      marker.bindTooltip(`${cam.name} (${cam.category})`, { direction: 'top', offset: [0, -6] });
      marker.on('click', (ev) => {
        L.DomEvent.stopPropagation(ev);
        openPlayerRef.current(cam);
      });
      marker.addTo(layer);
      plotted++;
    }
    setVisibleCamCount(inView.length || plotted);
  }, []);

  // Initialize Leaflet Map once
  useEffect(() => {
    const host = mapHostRef.current;
    if (!host || mapRef.current) return;

    const initLat = Number(query.get('lat')) || -6.2297;
    const initLng = Number(query.get('lng')) || 106.8295;
    const initZoom = Number(query.get('z')) || 11;

    const map = L.map(host, {
      center: [initLat, initLng],
      zoom: initZoom,
      zoomControl: false,
      preferCanvas: true,
    });
    L.control.zoom({ position: 'bottomright' }).addTo(map);

    canvasRendererRef.current = L.canvas({ padding: 0.4 }).addTo(map);
    camLayerRef.current = L.layerGroup().addTo(map);
    overlayGroupRef.current = {
      proximity: L.layerGroup().addTo(map),
      route: L.layerGroup().addTo(map),
      measure: L.layerGroup().addTo(map),
      area: L.layerGroup().addTo(map),
      oi: L.layerGroup().addTo(map),
    };
    mapRef.current = map;

    map.on('moveend zoomend', renderViewportCameras);
    map.on('click', (ev: L.LeafletMouseEvent) => {
      if (drawAreaActiveRef.current) {
        setAreaPoints((prev) => [...prev, [ev.latlng.lat, ev.latlng.lng]]);
        return;
      }
      if (measureActiveRef.current) {
        setMeasurePoints((prev) => [...prev, [ev.latlng.lat, ev.latlng.lng]]);
        return;
      }
      if (!clickNearestRef.current) return;
      const found = findNearestCamera(camerasRef.current, ev.latlng.lat, ev.latlng.lng);
      if (found) {
        L.popup()
          .setLatLng([found.camera.lat, found.camera.lng])
          .setContent(
            `<div style="min-width:180px">
              <strong>${escapeHtml(found.camera.name)}</strong><br/>
              <span style="font-size:12px;opacity:.8">${escapeHtml(found.camera.category)} · ${found.km.toFixed(2)} km dari titik klik</span>
            </div>`
          )
          .openOn(map);
        openPlayerRef.current(found.camera);
      }
    });

    const resizeTimer = window.setTimeout(() => {
      map.invalidateSize();
      renderViewportCameras();
    }, 120);

    return () => {
      window.clearTimeout(resizeTimer);
      map.remove();
      mapRef.current = null;
      tileRef.current = null;
      darkLabelRef.current = null;
      camLayerRef.current = null;
      intelGroupsRef.current = {};
      overlayGroupRef.current = {};
      rainTileRef.current = null;
    };
  }, [renderViewportCameras]);

  // Swap basemap tiles cleanly (adds crisp Esri Dark Gray Reference labels when in dark mode)
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    if (tileRef.current) {
      map.removeLayer(tileRef.current);
      tileRef.current = null;
    }
    if (darkLabelRef.current) {
      map.removeLayer(darkLabelRef.current);
      darkLabelRef.current = null;
    }
    const cfg = TILE_URLS[basemap];
    tileRef.current = L.tileLayer(cfg.url, {
      attribution: cfg.attribution,
      maxZoom: 19,
    }).addTo(map);

    if (basemap === 'dark') {
      darkLabelRef.current = L.tileLayer(
        'https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Dark_Gray_Reference/MapServer/tile/{z}/{y}/{x}',
        { maxZoom: 16, opacity: 0.78, pane: 'tilePane' }
      ).addTo(map);
    }
  }, [basemap]);

  // Re-render markers when cameras or category changes
  useEffect(() => {
    renderViewportCameras();
  }, [filteredCameras, renderViewportCameras]);

  // Respond to external mapFocus requests
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !mapFocus) return;
    map.flyTo([mapFocus.lat, mapFocus.lng], mapFocus.zoom || 14, { duration: 0.8 });
    if (mapFocus.label) {
      L.popup()
        .setLatLng([mapFocus.lat, mapFocus.lng])
        .setContent(`<strong>${escapeHtml(mapFocus.label)}</strong>`)
        .openOn(map);
    }
  }, [mapFocus]);

  // Draw Proximity Range Ring when Proximity tab is active
  useEffect(() => {
    const g = overlayGroupRef.current.proximity;
    if (!g) return;
    g.clearLayers();
    if (!dockOpen || dockTab !== 'proximity') return;

    L.circle([proxCenter.lat, proxCenter.lng], {
      radius: proxRadiusKm * 1000,
      color: '#0f766e',
      weight: 2,
      dashArray: '6 5',
      fillColor: '#14b8a6',
      fillOpacity: 0.08,
    }).addTo(g);

    L.circleMarker([proxCenter.lat, proxCenter.lng], {
      radius: 6,
      color: '#ffffff',
      fillColor: '#0f766e',
      fillOpacity: 1,
      weight: 2,
    })
      .bindTooltip(`Pusat Radar (${proxRadiusKm} km)`)
      .addTo(g);
  }, [dockOpen, dockTab, proxCenter, proxRadiusKm]);

  // Draw OSRM Route Polyline + Corridor CCTV markers
  useEffect(() => {
    const g = overlayGroupRef.current.route;
    if (!g) return;
    g.clearLayers();
    if (!routeResult?.coords.length) return;

    const poly = L.polyline(routeResult.coords, {
      color: '#0ea5e9',
      weight: 5,
      opacity: 0.88,
    }).addTo(g);

    const start = routeResult.coords[0];
    const end = routeResult.coords[routeResult.coords.length - 1];
    L.circleMarker(start, { radius: 7, color: '#ffffff', fillColor: '#16a34a', fillOpacity: 1, weight: 2 })
      .bindTooltip('Titik Asal')
      .addTo(g);
    L.circleMarker(end, { radius: 7, color: '#ffffff', fillColor: '#dc2626', fillOpacity: 1, weight: 2 })
      .bindTooltip('Titik Tujuan')
      .addTo(g);

    for (const { camera } of routeCameras) {
      L.circleMarker([camera.lat, camera.lng], {
        radius: 7,
        color: '#ffffff',
        fillColor: '#f59e0b',
        fillOpacity: 0.96,
        weight: 2,
      })
        .bindTooltip(`CCTV Rute: ${camera.name}`)
        .on('click', (ev) => {
          L.DomEvent.stopPropagation(ev);
          openPlayerRef.current(camera);
        })
        .addTo(g);
    }

    mapRef.current?.fitBounds(poly.getBounds().pad(0.18));
  }, [routeResult, routeCameras]);

  // Draw Tactical Measure Polyline & Vertices
  useEffect(() => {
    const g = overlayGroupRef.current.measure;
    if (!g) return;
    g.clearLayers();
    if (!measurePoints.length) return;

    if (measurePoints.length >= 2) {
      L.polyline(measurePoints, {
        color: '#f59e0b',
        weight: 3,
        dashArray: '7 5',
      }).addTo(g);
    }
    measurePoints.forEach((pt, idx) => {
      L.circleMarker(pt, {
        radius: 6,
        color: '#ffffff',
        fillColor: '#f59e0b',
        fillOpacity: 1,
        weight: 2,
      })
        .bindTooltip(`Titik Ukur #${idx + 1}`, { permanent: idx === measurePoints.length - 1, direction: 'top' })
        .addTo(g);
    });
  }, [measurePoints]);

  // Draw OSIRIS Area Polygon + Highlight Cameras Inside
  useEffect(() => {
    const g = overlayGroupRef.current.area;
    if (!g) return;
    g.clearLayers();
    if (!areaPoints.length) return;

    if (areaPoints.length >= 3) {
      L.polygon(areaPoints, {
        color: '#06b6d4',
        weight: 2.5,
        fillColor: '#06b6d4',
        fillOpacity: 0.14,
        dashArray: '6 4',
      }).addTo(g);
    } else if (areaPoints.length === 2) {
      L.polyline(areaPoints, { color: '#06b6d4', weight: 2.5, dashArray: '6 4' }).addTo(g);
    }

    areaPoints.forEach((pt, idx) => {
      L.circleMarker(pt, {
        radius: 5.5,
        color: '#ffffff',
        fillColor: '#06b6d4',
        fillOpacity: 1,
        weight: 2,
      })
        .bindTooltip(`Sudut #${idx + 1}`)
        .addTo(g);
    });

    for (const cam of camerasInArea.slice(0, 60)) {
      L.circleMarker([cam.lat, cam.lng], {
        radius: 6.5,
        color: '#ffffff',
        fillColor: '#10b981',
        fillOpacity: 0.96,
        weight: 2,
      })
        .bindTooltip(`CCTV Area: ${cam.name}`)
        .on('click', (ev) => {
          L.DomEvent.stopPropagation(ev);
          openPlayerRef.current(cam);
        })
        .addTo(g);
    }
  }, [areaPoints, camerasInArea]);

  // OSIRIS Map Keyboard Shortcuts (F flights, E quakes, S satellites, D day/night, O OI Command)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      const k = e.key.toLowerCase();
      if (k === 'f') {
        toggleLayer('flights');
        pushToast('Pintasan F: Layer Penerbangan ADS-B ditoggle', 'info');
      } else if (k === 'e') {
        toggleLayer('quakes');
        pushToast('Pintasan E: Layer Gempa Live ditoggle', 'info');
      } else if (k === 's') {
        toggleLayer('satellites');
        pushToast('Pintasan S: Layer Satelit Orbit ditoggle', 'info');
      } else if (k === 'd') {
        toggleLayer('dayNight');
        pushToast('Pintasan D: Layer Siang/Malam Terminator ditoggle', 'info');
      } else if (k === 'o') {
        e.preventDefault();
        setOiOpen((v) => !v);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [toggleLayer, pushToast]);

  // Helper to get or create a named intel LayerGroup
  const getIntelGroup = useCallback((key: IntelLayerKey): L.LayerGroup | null => {
    const map = mapRef.current;
    if (!map) return null;
    let g = intelGroupsRef.current[key];
    if (!g) {
      g = L.layerGroup().addTo(map);
      intelGroupsRef.current[key] = g;
    }
    return g;
  }, []);

  const clearIntelGroup = useCallback((key: IntelLayerKey) => {
    const g = intelGroupsRef.current[key];
    if (g) g.clearLayers();
  }, []);

  // Layer: Solar Day/Night Terminator (OSIRIS live astronomical shadow, refreshed every 60s)
  useEffect(() => {
    if (!activeLayers.has('dayNight')) {
      clearIntelGroup('dayNight');
      return;
    }
    const g = getIntelGroup('dayNight');
    if (!g) return;
    const renderTerminator = () => {
      g.clearLayers();
      const coords = computeSolarTerminatorCoords(new Date());
      L.polygon(coords, {
        color: '#0ea5e9',
        weight: 1.5,
        opacity: 0.65,
        fillColor: '#020617',
        fillOpacity: 0.36,
        interactive: false,
      }).addTo(g);
    };
    renderTerminator();
    const timer = window.setInterval(renderTerminator, 60000);
    return () => window.clearInterval(timer);
  }, [activeLayers, getIntelGroup, clearIntelGroup]);

  // Layer: Live Quakes (SSE-backed) with Target Lock support
  useEffect(() => {
    if (!activeLayers.has('quakes')) {
      clearIntelGroup('quakes');
      return;
    }
    const g = getIntelGroup('quakes');
    if (!g) return;
    g.clearLayers();
    for (const q of quakes) {
      if (!Number.isFinite(q.lat) || !Number.isFinite(q.lng)) continue;
      const color = q.mag >= 5.5 ? '#dc2626' : q.mag >= 4.5 ? '#ea580c' : '#d97706';
      const marker = L.circleMarker([q.lat, q.lng], {
        radius: Math.max(6, Math.min(18, q.mag * 2.4)),
        color,
        fillColor: color,
        fillOpacity: 0.35,
        weight: 2,
      }).bindPopup(
        `<strong>Gempa M ${q.mag.toFixed(1)} (${escapeHtml(q.src)})</strong><br/>${escapeHtml(q.place)}${q.depth ? `<br/>Kedalaman ${q.depth} km` : ''}`
      );
      marker.on('click', (ev) => {
        L.DomEvent.stopPropagation(ev);
        setLockedTarget({
          id: q.id,
          kindLabel: 'Gempa',
          title: `Gempa M ${q.mag.toFixed(1)}`,
          subtitle: `${q.place} · ${q.src}`,
          lat: q.lat,
          lng: q.lng,
          metrics: [
            { label: 'Magnitudo', value: `M ${q.mag.toFixed(1)}` },
            { label: 'Kedalaman', value: q.depth ? `${q.depth} km` : '—' },
            { label: 'Sumber', value: q.src },
          ],
        });
      });
      marker.addTo(g);
    }
  }, [activeLayers, quakes, getIntelGroup, clearIntelGroup]);

  // Layer: TransJakarta Buses (SSE-backed)
  useEffect(() => {
    if (!activeLayers.has('tj')) {
      clearIntelGroup('tj');
      return;
    }
    const g = getIntelGroup('tj');
    if (!g) return;
    g.clearLayers();
    for (const b of tjBuses.slice(0, 400)) {
      if (!Number.isFinite(b.lat) || !Number.isFinite(b.lng)) continue;
      L.circleMarker([b.lat, b.lng], {
        radius: 5,
        color: '#ffffff',
        fillColor: '#0284c7',
        fillOpacity: 0.95,
        weight: 1.5,
      })
        .bindPopup(`<strong>TransJakarta Koridor ${escapeHtml(b.route || 'TJ')}</strong><br/>Armada ${escapeHtml(b.id)}${b.headsign ? `<br/>Arah: ${escapeHtml(b.headsign)}` : ''}`)
        .addTo(g);
    }
  }, [activeLayers, tjBuses, getIntelGroup, clearIntelGroup]);

  // Layer: World News markers
  useEffect(() => {
    if (!activeLayers.has('news')) {
      clearIntelGroup('news');
      return;
    }
    const g = getIntelGroup('news');
    if (!g) return;
    g.clearLayers();
    for (const n of newsStreams) {
      if (!Number.isFinite(n.lat) || !Number.isFinite(n.lng)) continue;
      L.circleMarker([n.lat, n.lng], {
        radius: 7,
        color: '#ffffff',
        fillColor: '#0f766e',
        fillOpacity: 0.92,
        weight: 1.8,
      })
        .bindPopup(`<strong>${escapeHtml(n.name)}</strong><br/>${escapeHtml(n.city || n.country || 'Berita Dunia')}`)
        .addTo(g);
    }
  }, [activeLayers, newsStreams, getIntelGroup, clearIntelGroup]);

  // Async on-demand Intel Layers (all 19 async/REST layers)
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    const ac = new AbortController();

    const syncLayer = async (key: IntelLayerKey, loader: (g: L.LayerGroup) => Promise<void>) => {
      if (!activeLayers.has(key)) {
        clearIntelGroup(key);
        return;
      }
      const g = getIntelGroup(key);
      if (!g) return;
      setLoadingLayer(key);
      try {
        await loader(g);
      } catch {
        // graceful non-blocking fallback if external upstream is unavailable
      } finally {
        setLoadingLayer((cur) => (cur === key ? null : cur));
      }
    };

    syncLayer('conflictZones', async (g) => {
      const data = await fetchConflictZones(ac.signal);
      g.clearLayers();
      for (const z of data.zones || []) {
        const color = z.severity === 'active' ? '#dc2626' : z.severity === 'high' ? '#ea580c' : '#d97706';
        const headlinesHtml = z.headlines.length
          ? `<ul style="margin:6px 0 0 14px;padding:0;font-size:11.5px">${z.headlines
              .slice(0, 2)
              .map((h) => `<li>${escapeHtml(h.outlet)}: ${escapeHtml(h.title)}</li>`)
              .join('')}</ul>`
          : '';
        const marker = L.circleMarker([z.lat, z.lng], {
          radius: z.severity === 'active' ? 10 : 8,
          color: '#ffffff',
          fillColor: color,
          fillOpacity: 0.78,
          weight: 2,
        }).bindPopup(
          `<div style="max-width:250px"><strong>${escapeHtml(z.name)}</strong><br/><span style="color:${color};font-weight:700">${escapeHtml(z.label)}</span>${headlinesHtml}</div>`
        );
        marker.on('click', (ev) => {
          L.DomEvent.stopPropagation(ev);
          setLockedTarget({
            id: `cz-${z.id}`,
            kindLabel: 'Zona Konflik',
            title: z.name,
            subtitle: `${z.label} · ${z.headlines.length} berita terkini`,
            lat: z.lat,
            lng: z.lng,
            metrics: [
              { label: 'Tingkat', value: z.severity.toUpperCase() },
              { label: 'Headline', value: String(z.headlines.length) },
              { label: 'Sumber', value: 'OSIRIS / RSS' },
            ],
          });
        });
        marker.addTo(g);
      }
    });

    syncLayer('telegramOsint', async (g) => {
      const data = await fetchTelegramOsint(ac.signal);
      g.clearLayers();
      for (const p of (data.posts || []).filter((x) => Number.isFinite(x.lat) && Number.isFinite(x.lng))) {
        const safeHref = /^https?:\/\//i.test(p.url) ? p.url : '';
        const linkHtml = safeHref
          ? `<br/><a href="${escapeHtml(safeHref)}" target="_blank" rel="noopener noreferrer" style="font-size:11.5px;font-weight:700">Buka di Telegram ↗</a>`
          : '';
        L.circleMarker([p.lat as number, p.lng as number], {
          radius: 7,
          color: '#ffffff',
          fillColor: '#06b6d4',
          fillOpacity: 0.9,
          weight: 1.8,
        })
          .bindPopup(
            `<div style="max-width:250px"><strong>${escapeHtml(p.channel)} · ${escapeHtml(p.place || '')}</strong><br/><span style="font-size:12px">${escapeHtml(p.text.slice(0, 180))}</span>${linkHtml}</div>`
          )
          .addTo(g);
      }
    });

    syncLayer('ports', async (g) => {
      const data = await fetchStrategicPorts(ac.signal);
      g.clearLayers();
      for (const pt of data.ports || []) {
        L.circleMarker([pt.lat, pt.lng], {
          radius: 6,
          color: '#ffffff',
          fillColor: '#0284c7',
          fillOpacity: 0.92,
          weight: 1.8,
        })
          .bindPopup(`<strong>${escapeHtml(pt.name)}</strong><br/>${escapeHtml(pt.country)} · ${escapeHtml(pt.rank)}`)
          .addTo(g);
      }
    });

    syncLayer('milFlights', async (g) => {
      const mil = await fetchMilFlights(ac.signal);
      setLiveMilFlights(mil);
      g.clearLayers();
      for (const f of mil.slice(0, 300)) {
        const m = L.circleMarker([f.lat, f.lon], {
          radius: 6,
          color: '#fef2f2',
          fillColor: '#dc2626',
          fillOpacity: 0.95,
          weight: 1.6,
        });
        m.bindTooltip(`MIL ${(f.flight || f.hex).trim()} (${f.t || 'MIL'})`);
        m.on('click', (ev) => {
          L.DomEvent.stopPropagation(ev);
          setLockedTarget({
            id: `mil-${f.hex}`,
            kindLabel: 'Pesawat Militer',
            title: (f.flight || f.r || f.hex).trim(),
            subtitle: f.desc || f.t || 'Transponder Militer ADS-B.lol',
            lat: f.lat,
            lng: f.lon,
            metrics: [
              { label: 'Ketinggian', value: `${f.alt_baro ?? '—'} ft` },
              { label: 'Kecepatan', value: f.gs != null ? `${f.gs} kt` : '—' },
              { label: 'Arah', value: f.track != null ? `${f.track}°` : '—' },
            ],
          });
        });
        m.addTo(g);
      }
    });

    syncLayer('cables', async (g) => {
      const data = await fetchSubseaCables(ac.signal);
      g.clearLayers();
      for (const cable of data.cables || []) {
        L.polyline(cable.coords, {
          color: cable.color || '#06b6d4',
          weight: 2.8,
          opacity: 0.85,
          dashArray: '8 4',
        })
          .bindPopup(
            `<strong>${escapeHtml(cable.name)}</strong><br/>Kapasitas: ${cable.capacityTbps} Tbps · ${formatNumber(cable.lengthKm)} km (RFS ${escapeHtml(cable.rfs)})<br/>Stasiun: ${escapeHtml(cable.landings.join(' · '))}`
          )
          .addTo(g);
      }
      for (const ls of data.landings || []) {
        L.circleMarker([ls.lat, ls.lng], {
          radius: 6,
          color: '#ffffff',
          fillColor: '#0891b2',
          fillOpacity: 0.95,
          weight: 1.8,
        })
          .bindPopup(`<strong>${escapeHtml(ls.name)}</strong><br/>Kabel: ${escapeHtml(ls.cables.join(', '))}`)
          .addTo(g);
      }
    });

    syncLayer('airQuality', async (g) => {
      const b = map.getBounds();
      const pts = await fetchAirQuality(
        { s: b.getSouth(), w: b.getWest(), n: b.getNorth(), e: b.getEast() },
        ac.signal
      );
      g.clearLayers();
      for (const p of pts) {
        const cls = classifyAqi(p.usAqi);
        const icon = L.divIcon({
          className: '',
          html: `<div style="padding:2px 6px;border-radius:999px;background:${cls.color};color:#fff;font-size:11px;font-weight:800;border:1.5px solid rgba(255,255,255,0.85);box-shadow:0 2px 6px rgba(0,0,0,0.35);white-space:nowrap;">AQI ${p.usAqi}</div>`,
          iconSize: [52, 22],
          iconAnchor: [26, 11],
        });
        L.marker([p.lat, p.lng], { icon })
          .bindPopup(
            `<strong>Kualitas Udara · ${escapeHtml(cls.label)}</strong><br/>US AQI: <b>${p.usAqi}</b><br/>PM2.5: ${p.pm25.toFixed(1)} µg/m³ · PM10: ${p.pm10.toFixed(1)} µg/m³<br/>NO₂: ${p.no2.toFixed(1)} · O₃: ${p.o3.toFixed(1)}`
          )
          .addTo(g);
      }
    });

    syncLayer('wildlife', async (g) => {
      const c = map.getCenter();
      const items = await fetchWildlife(c.lat, c.lng, 55, ac.signal);
      setLiveWildlife(items);
      g.clearLayers();
      for (const w of items) {
        const photoHtml = w.photo && w.photo.startsWith('https://')
          ? `<img src="${escapeHtml(w.photo)}" alt="${escapeHtml(w.species)}" style="width:160px;height:105px;object-fit:cover;border-radius:6px;margin-top:6px;display:block"/>`
          : '';
        L.circleMarker([w.lat, w.lng], {
          radius: 6,
          color: '#ffffff',
          fillColor: '#16a34a',
          fillOpacity: 0.92,
          weight: 1.6,
        })
          .bindPopup(
            `<strong>${escapeHtml(w.species)}</strong>${w.scientificName ? `<br/><em>${escapeHtml(w.scientificName)}</em>` : ''}<br/>${escapeHtml(w.place)}${photoHtml}`
          )
          .addTo(g);
      }
    });

    syncLayer('streetLevel', async (g) => {
      const b = map.getBounds();
      const data = await fetchStreetLevel(
        { s: b.getSouth(), w: b.getWest(), n: b.getNorth(), e: b.getEast() },
        ac.signal
      );
      g.clearLayers();
      for (const s of data.items || []) {
        const thumbHtml = s.thumb && s.thumb.startsWith('https://')
          ? `<img src="${escapeHtml(s.thumb)}" alt="Foto jalanan ${escapeHtml(s.provider)}" style="width:200px;height:125px;object-fit:cover;border-radius:6px;margin-top:6px;display:block"/>`
          : '';
        L.circleMarker([s.lat, s.lng], {
          radius: 5.5,
          color: '#ffffff',
          fillColor: '#8b5cf6',
          fillOpacity: 0.95,
          weight: 1.5,
        })
          .bindPopup(
            `<strong>Foto Jalanan (${escapeHtml(s.provider)})</strong>${s.capturedAt ? `<br/>${escapeHtml(new Date(s.capturedAt).toLocaleDateString('id-ID'))}` : ''}${thumbHtml}`
          )
          .addTo(g);
      }
    });

    syncLayer('gdelt', async (g) => {
      const data = await fetchGlobalAlerts(ac.signal);
      setLiveAlerts(data.alerts || []);
      g.clearLayers();
      for (const a of data.alerts || []) {
        const color = a.severity === 'danger' ? '#dc2626' : a.severity === 'warn' ? '#ea580c' : '#2563eb';
        L.circleMarker([a.lat, a.lng], {
          radius: 7,
          color: '#ffffff',
          fillColor: color,
          fillOpacity: 0.85,
          weight: 1.8,
        })
          .bindPopup(`<strong>${escapeHtml(a.title)}</strong><br/>${escapeHtml(a.category)} · ${escapeHtml(a.source)}`)
          .addTo(g);
      }
    });

    syncLayer('fires', async (g) => {
      const pts = await fetchFires(ac.signal);
      g.clearLayers();
      for (const p of pts.slice(0, 600)) {
        L.circleMarker([p.lat, p.lng], {
          radius: 4.5,
          color: '#dc2626',
          fillColor: '#f97316',
          fillOpacity: 0.78,
          weight: 1,
        })
          .bindTooltip(`FIRMS Hotspot${p.conf ? ` (${p.conf})` : ''}`)
          .addTo(g);
      }
    });

    syncLayer('hotspots', async (g) => {
      const hs = await fetchHotspots(ac.signal);
      g.clearLayers();
      for (const p of (hs.items || []).slice(0, 500)) {
        L.circleMarker([p.lat, p.lng], {
          radius: 5,
          color: '#b91c1c',
          fillColor: '#ef4444',
          fillOpacity: 0.8,
          weight: 1.2,
        })
          .bindPopup(`<strong>SiPongi KLHK</strong><br/>${escapeHtml(p.kab || '')} ${escapeHtml(p.prov || '')}`)
          .addTo(g);
      }
    });

    syncLayer('flights', async (g) => {
      const c = map.getCenter();
      const flights = await fetchFlights(c.lat, c.lng, 120, ac.signal);
      setLiveFlights(flights);
      g.clearLayers();
      for (const f of flights.slice(0, 200)) {
        const m = L.circleMarker([f.lat, f.lon], {
          radius: 5,
          color: '#0369a1',
          fillColor: '#38bdf8',
          fillOpacity: 0.9,
          weight: 1.5,
        });
        m.bindTooltip(`${(f.flight || f.hex).trim()} · ${f.alt_baro ?? '—'} ft`);
        m.on('click', (ev) => {
          L.DomEvent.stopPropagation(ev);
          setLockedTarget({
            id: `flt-${f.hex}`,
            kindLabel: 'Penerbangan Sipil',
            title: (f.flight || f.hex).trim(),
            subtitle: `Tipe ${f.t || 'ADS-B'} · Reg ${f.r || '—'}`,
            lat: f.lat,
            lng: f.lon,
            metrics: [
              { label: 'Ketinggian', value: `${f.alt_baro ?? '—'} ft` },
              { label: 'Kecepatan', value: f.gs != null ? `${Math.round(f.gs)} kt` : '—' },
              { label: 'Arah', value: f.track != null ? `${Math.round(f.track)}°` : '—' },
            ],
          });
        });
        m.addTo(g);
      }
    });

    syncLayer('wind', async (g) => {
      const b = map.getBounds();
      const pts = await fetchWind(
        { s: b.getSouth(), w: b.getWest(), n: b.getNorth(), e: b.getEast() },
        ac.signal
      );
      g.clearLayers();
      for (const w of pts) {
        const icon = L.divIcon({
          className: '',
          html: `<div style="transform:rotate(${w.dir}deg);color:#0f766e;font-weight:800;font-size:15px;text-shadow:0 0 4px #fff">↑</div>`,
          iconSize: [20, 20],
        });
        L.marker([w.lat, w.lng], { icon })
          .bindTooltip(`Angin ${w.spd} km/j · Gust ${w.gust} km/j (${w.dir}°)`)
          .addTo(g);
      }
    });

    syncLayer('weather', async (g) => {
      const events = await fetchEonetWeather(ac.signal);
      g.clearLayers();
      for (const ev of events) {
        L.circleMarker([ev.lat, ev.lng], {
          radius: 7,
          color: '#7c3aed',
          fillColor: '#a855f7',
          fillOpacity: 0.65,
          weight: 2,
        })
          .bindPopup(`<strong>${escapeHtml(ev.title)}</strong><br/>${escapeHtml(ev.category)}`)
          .addTo(g);
      }
    });

    syncLayer('rockets', async (g) => {
      const launches = await fetchRocketLaunches(ac.signal);
      g.clearLayers();
      for (const r of launches) {
        L.circleMarker([r.lat, r.lng], {
          radius: 7,
          color: '#b45309',
          fillColor: '#f59e0b',
          fillOpacity: 0.85,
          weight: 2,
        })
          .bindPopup(`<strong>${escapeHtml(r.name)}</strong><br/>${escapeHtml(r.provider)} · ${escapeHtml(r.pad)}<br/>Status: ${escapeHtml(r.status)}`)
          .addTo(g);
      }
    });

    syncLayer('ships', async (g) => {
      const ships = await fetchAisShips(ac.signal);
      g.clearLayers();
      for (const s of ships) {
        L.circleMarker([s.lat, s.lng], {
          radius: 4,
          color: '#0e7490',
          fillColor: '#06b6d4',
          fillOpacity: 0.85,
          weight: 1,
        })
          .bindTooltip(`Kapal MMSI ${s.mmsi} · ${s.sog.toFixed(1)} kn`)
          .addTo(g);
      }
    });

    syncLayer('radio', async (g) => {
      const stations = await fetchWorldRadio(ac.signal);
      g.clearLayers();
      for (const st of stations) {
        const m = L.circleMarker([st.lat, st.lng], {
          radius: 6,
          color: '#ffffff',
          fillColor: '#15803d',
          fillOpacity: 0.9,
          weight: 1.5,
        });
        m.bindTooltip(`Radio: ${st.name} (${st.country})`);
        m.on('click', () => setPlayingRadio(st));
        m.addTo(g);
      }
    });

    syncLayer('straits', async (g) => {
      const raw = await fetchArgosFeature<Array<{ name?: string; title?: string; lat?: number; lng?: number; lon?: number; desc?: string }>>(
        'estrechos',
        ac.signal
      );
      g.clearLayers();
      const arr = Array.isArray(raw) ? raw : [];
      for (const s of arr) {
        const la = Number(s.lat);
        const ln = Number(s.lng ?? s.lon);
        if (!Number.isFinite(la) || !Number.isFinite(ln)) continue;
        L.circleMarker([la, ln], {
          radius: 8,
          color: '#0369a1',
          fillColor: '#0ea5e9',
          fillOpacity: 0.45,
          weight: 2,
        })
          .bindPopup(`<strong>${escapeHtml(s.name || s.title || 'Selat Strategis')}</strong>${s.desc ? `<br/>${escapeHtml(s.desc)}` : ''}`)
          .addTo(g);
      }
    });

    syncLayer('frontlines', async (g) => {
      const geo = await fetchArgosFeature<GeoJSON.GeoJsonObject>('frontlines-world', ac.signal);
      g.clearLayers();
      if (geo && typeof geo === 'object') {
        L.geoJSON(geo, {
          style: { color: '#dc2626', weight: 2.5, opacity: 0.85 },
        }).addTo(g);
      }
    });

    syncLayer('tv', async (g) => {
      const raw = await fetchArgosFeature<Array<{ name?: string; title?: string; lat?: number; lng?: number; lon?: number; country?: string }>>(
        'tv-canales',
        ac.signal
      );
      g.clearLayers();
      const arr = Array.isArray(raw) ? raw : [];
      for (const ch of arr.slice(0, 120)) {
        const la = Number(ch.lat);
        const ln = Number(ch.lng ?? ch.lon);
        if (!Number.isFinite(la) || !Number.isFinite(ln)) continue;
        L.circleMarker([la, ln], {
          radius: 5.5,
          color: '#ffffff',
          fillColor: '#0f766e',
          fillOpacity: 0.88,
          weight: 1.4,
        })
          .bindPopup(`<strong>${escapeHtml(ch.name || ch.title || 'Kanal TV')}</strong>${ch.country ? `<br/>${escapeHtml(ch.country)}` : ''}`)
          .addTo(g);
      }
    });

    syncLayer('satellites', async (g) => {
      const tleText = await fetchSatelliteTle(satGroup, ac.signal);
      g.clearLayers();
      const lines = tleText
        .split(/\r?\n/)
        .map((l) => l.trim())
        .filter(Boolean);
      const now = new Date();
      const gmst = satellite.gstime(now);
      const cap = SAT_GROUPS[satGroup]?.cap || 100;
      let count = 0;

      for (let i = 0; i + 2 < lines.length && count < cap; i += 3) {
        const name = lines[i];
        const l1 = lines[i + 1];
        const l2 = lines[i + 2];
        if (!l1.startsWith('1 ') || !l2.startsWith('2 ')) continue;
        try {
          const satrec = satellite.twoline2satrec(l1, l2);
          const pv = satellite.propagate(satrec, now);
          if (!pv || typeof pv.position === 'boolean' || !pv.position) continue;
          const gd = satellite.eciToGeodetic(pv.position, gmst);
          const lat = satellite.degreesLat(gd.latitude);
          const lng = satellite.degreesLong(gd.longitude);
          if (!Number.isFinite(lat) || !Number.isFinite(lng)) continue;
          L.circleMarker([lat, lng], {
            radius: 4.5,
            color: '#0f766e',
            fillColor: '#2dd4bf',
            fillOpacity: 0.9,
            weight: 1.2,
          })
            .bindTooltip(`${name} · alt ${Math.round(gd.height)} km`)
            .addTo(g);
          count++;
        } catch {
          // skip invalid TLE entry
        }
      }
    });

    if (activeLayers.has('rain')) {
      fetchRainRadar(ac.signal)
        .then((data) => {
          setRainData(data);
          setRainFrameIdx(Math.max(0, data.frames.length - 1));
        })
        .catch(() => {});
    } else {
      setRainData(null);
      if (rainTileRef.current) {
        map.removeLayer(rainTileRef.current);
        rainTileRef.current = null;
      }
    }

    return () => ac.abort();
  }, [activeLayers, satGroup, getIntelGroup, clearIntelGroup]);

  // RainViewer tile frame sync
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    if (rainTileRef.current) {
      map.removeLayer(rainTileRef.current);
      rainTileRef.current = null;
    }
    if (!activeLayers.has('rain') || !rainData?.frames.length) return;
    const frame = rainData.frames[rainFrameIdx] || rainData.frames[rainData.frames.length - 1];
    if (!frame) return;
    rainTileRef.current = L.tileLayer(`${rainData.host}${frame.path}/256/{z}/{x}/{y}/2/1_1.png`, {
      opacity: 0.58,
      zIndex: 300,
    }).addTo(map);
  }, [activeLayers, rainData, rainFrameIdx]);

  // Actions: Unified Coordinate Jump OR Photon Place Search
  const handlePlaceOrCoordSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    const raw = searchInput.trim();
    if (!raw) return;
    const coordMatch = raw.match(/^(-?\d+(?:\.\d+)?)\s*[,\s]\s*(-?\d+(?:\.\d+)?)$/);
    if (coordMatch) {
      const lat = Number(coordMatch[1]);
      const lng = Number(coordMatch[2]);
      if (lat >= -90 && lat <= 90 && lng >= -180 && lng <= 180) {
        setPlaceResults([]);
        mapRef.current?.flyTo([lat, lng], 14, { duration: 0.7 });
        setProxCenter({ lat, lng });
        pushToast(`Peta dipusatkan ke ${lat.toFixed(4)}, ${lng.toFixed(4)}`, 'ok');
        return;
      }
    }
    setSearchingPlace(true);
    try {
      const results = await searchPlacesPhoton(raw);
      setPlaceResults(results);
      if (results.length === 0) {
        pushToast(`Lokasi "${raw}" tidak ditemukan`, 'warn');
      }
    } catch {
      pushToast('Pencarian lokasi sedang tidak tersedia', 'warn');
    } finally {
      setSearchingPlace(false);
    }
  };

  const handleSelectPlace = (p: PlaceSearchResult) => {
    setPlaceResults([]);
    setSearchInput(p.name);
    mapRef.current?.flyTo([p.lat, p.lng], 13, { duration: 0.8 });
    setProxCenter({ lat: p.lat, lng: p.lng });
    if (mapRef.current) {
      L.popup()
        .setLatLng([p.lat, p.lng])
        .setContent(`<strong>${escapeHtml(p.name)}</strong><br/><span style="font-size:12px">${escapeHtml(p.label)}</span>`)
        .openOn(mapRef.current);
    }
  };

  const runDrivingRoute = async (from: { lat: number; lng: number }, to: { lat: number; lng: number }) => {
    setRouteLoading(true);
    try {
      const res = await fetchDrivingRoute(from, to);
      setRouteResult(res);
      pushToast(`Rute ditemukan: ${res.distanceKm} km (~${res.durationMin} menit)`, 'ok');
    } catch {
      pushToast('Gagal menghitung rute OSRM', 'danger');
    } finally {
      setRouteLoading(false);
    }
  };

  const handleRunRouteForm = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!fromText.trim() || !toText.trim()) {
      pushToast('Isi lokasi asal dan tujuan terlebih dahulu', 'warn');
      return;
    }
    setRouteLoading(true);
    try {
      const [fromRes, toRes] = await Promise.all([
        searchPlacesPhoton(fromText),
        searchPlacesPhoton(toText),
      ]);
      if (!fromRes[0] || !toRes[0]) {
        pushToast('Lokasi asal atau tujuan tidak ditemukan di Photon', 'warn');
        setRouteLoading(false);
        return;
      }
      await runDrivingRoute(fromRes[0], toRes[0]);
    } catch {
      pushToast('Gagal mencari koordinat rute', 'danger');
      setRouteLoading(false);
    }
  };

  const handleSelectRoutePreset = (preset: RoutePreset) => {
    setFromText(preset.from.name);
    setToText(preset.to.name);
    void runDrivingRoute(preset.from, preset.to);
  };

  const handleScanProximityAtCenter = () => {
    const c = mapRef.current?.getCenter();
    if (!c) return;
    setProxCenter({ lat: c.lat, lng: c.lng });
    pushToast(`Radar Proksimitas (${proxRadiusKm} km) diperbarui ke pusat peta`, 'ok');
  };

  const handleSelectProximityContact = (contact: ProximityContact) => {
    mapRef.current?.flyTo([contact.lat, contact.lng], contact.kind === 'camera' ? 15 : 11, { duration: 0.7 });
    if (contact.camera) {
      openPlayer(contact.camera);
    }
  };

  const handleShareView = async () => {
    const map = mapRef.current;
    if (!map) return;
    const c = map.getCenter();
    const url = `${window.location.origin}/map?lat=${c.lat.toFixed(4)}&lng=${c.lng.toFixed(4)}&z=${map.getZoom()}`;
    try {
      await navigator.clipboard.writeText(url);
      pushToast('Tautan tampilan peta disalin ke clipboard', 'ok');
    } catch {
      pushToast(url, 'info');
    }
  };

  const focusPasarRebo = () => {
    setCategory('Jakarta Timur');
    mapRef.current?.flyTo([-6.308, 106.8685], 14, { duration: 0.8 });
    setProxCenter({ lat: -6.308, lng: 106.8685 });
    pushToast('Fokus Pasar Rebo & Jakarta Timur aktif', 'ok');
  };

  // Area Draw, Save & GeoJSON Export Handlers
  const handleSaveArea = () => {
    if (areaPoints.length < 3) return;
    const areaKm2 = computePolygonAreaKm2(areaPoints);
    const entry: SavedArea = {
      id: `area-${Date.now()}`,
      name: areaName.trim() || `Area #${savedAreas.length + 1}`,
      points: areaPoints,
      areaKm2,
      cameraCount: camerasInArea.length,
      createdAt: new Date().toISOString(),
    };
    setSavedAreas((prev) => [entry, ...prev]);
    setDrawAreaActive(false);
    pushToast(`Area "${entry.name}" disimpan (${entry.cameraCount} CCTV · ${entry.areaKm2} km²)`, 'ok');
  };

  const handleExportAreaGeoJson = () => {
    if (areaPoints.length < 3) return;
    const json = buildAreaGeoJson(areaName.trim() || 'Area Pantauan Magic Eye', areaPoints, camerasInArea);
    const blob = new Blob([json], { type: 'application/geo+json;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${(areaName.trim() || 'magic-eye-area').toLowerCase().replace(/[^a-z0-9]+/g, '-')}.geojson`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    pushToast(`GeoJSON diekspor (${camerasInArea.length} CCTV dalam poligon)`, 'ok');
  };

  const handleLoadAreaPreset = (name: string, pts: LatLngTuple[]) => {
    setAreaName(name);
    setAreaPoints(pts);
    setDrawAreaActive(false);
    const bounds = L.latLngBounds(pts);
    mapRef.current?.fitBounds(bounds.pad(0.25));
    pushToast(`Area "${name}" dimuat di peta`, 'ok');
  };

  // OI Command Execution (Natural-language spatial & OSINT bar)
  const handleRunOiCommand = (override?: string) => {
    const raw = (override ?? oiQuery).trim();
    const action = parseOiCommand(raw);
    setOiLastAction(action);

    if (action.kind === 'recon-jump' && action.reconTab) {
      navigate('/recon', { tab: action.reconTab, q: action.reconQuery || undefined });
      pushToast(action.summary, 'ok');
      return;
    }

    action.layersToEnable?.forEach((k) => setLayerEnabled(k, true));
    action.layersToDisable?.forEach((k) => setLayerEnabled(k, false));

    if (action.openTool) {
      setDockOpen(true);
      setDockTab(action.openTool);
    }

    if (action.kind === 'map-focus' && Number.isFinite(action.lat) && Number.isFinite(action.lng)) {
      const lat = action.lat as number;
      const lng = action.lng as number;
      mapRef.current?.flyTo([lat, lng], action.zoom || 11, { duration: 0.85 });
      setProxCenter({ lat, lng });
      const g = overlayGroupRef.current.oi;
      if (g) {
        g.clearLayers();
        L.circle([lat, lng], {
          radius: (action.highlightRadiusKm || 25) * 1000,
          color: '#06b6d4',
          weight: 2.5,
          dashArray: '6 5',
          fillColor: '#06b6d4',
          fillOpacity: 0.1,
        }).addTo(g);
      }
      pushToast(action.summary, 'ok');
    } else if (action.kind === 'layer-toggle') {
      pushToast(action.summary, 'ok');
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', flex: 1, minHeight: 0, gap: 10 }}>
      <div className="map-workspace" data-sensor={sensorMode} data-testid="live-map-workspace">
        <div ref={mapHostRef} className="map-canvas-host" />

        {/* Tactical Sensor HUD */}
        <div className="sensor-hud" aria-hidden="true">
          <div className="sensor-reticle" />
          <div className="sensor-readout">
            SENSOR {sensorMode.toUpperCase()} · {formatNumber(visibleCamCount)} CAM IN VIEW
          </div>
        </div>

        {/* Top Floating Controls */}
        <div className="map-floating-bar">
          <div className="map-floating-group">
            <label htmlFor="map-cat-select" className="sr-only">
              Kategori kamera di peta
            </label>
            <select
              id="map-cat-select"
              className="select-field"
              style={{ height: 32, fontSize: '0.8rem', minWidth: 136 }}
              value={category}
              onChange={(e) => setCategory(e.target.value as CameraCategory)}
            >
              {CAMERA_CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>

            <button type="button" className="btn btn-sm btn-secondary" onClick={focusPasarRebo}>
              <Compass size={14} /> Pasar Rebo
            </button>

            <button
              type="button"
              className={`btn btn-sm ${clickNearestEnabled && !measureActive ? 'btn-primary' : 'btn-secondary'}`}
              onClick={() => {
                setMeasureActive(false);
                setClickNearestEnabled((v) => !v);
              }}
              title="Klik area peta mana saja untuk memutar CCTV terdekat"
            >
              <Crosshair size={14} /> Klik = Terdekat
            </button>
          </div>

          <div className="map-floating-group">
            {(['osm', 'sat', 'dark'] as BasemapMode[]).map((bm) => (
              <button
                key={bm}
                type="button"
                className={`btn btn-sm ${basemap === bm ? 'btn-primary' : 'btn-ghost'}`}
                onClick={() => setBasemap(bm)}
              >
                {bm === 'osm' ? 'Peta' : bm === 'sat' ? 'Satelit' : 'Gelap'}
              </button>
            ))}
          </div>

          <div className="map-floating-group">
            {(['normal', 'flir', 'nvg', 'crt', 'noir'] as SensorMode[]).map((sm) => (
              <button
                key={sm}
                type="button"
                className={`btn btn-sm ${sensorMode === sm ? 'btn-primary' : 'btn-ghost'}`}
                onClick={() => setSensorMode(sm)}
              >
                {sm === 'normal' ? 'Normal' : sm.toUpperCase()}
              </button>
            ))}
          </div>

          <div className="map-floating-group" style={{ marginLeft: 'auto' }}>
            <button
              type="button"
              className={`btn btn-sm ${oiOpen ? 'btn-primary' : 'btn-secondary'}`}
              onClick={() => setOiOpen((v) => !v)}
              title="Buka OI Command cepat (Pintasan O)"
            >
              <Sparkles size={14} /> OI
            </button>
            <button type="button" className="btn btn-sm btn-secondary" onClick={handleShareView}>
              <Share2 size={14} /> Bagikan
            </button>
            <button
              type="button"
              className={`btn btn-sm ${dockOpen ? 'btn-primary' : 'btn-secondary'}`}
              onClick={() => setDockOpen((v) => !v)}
              aria-expanded={dockOpen}
            >
              <Layers size={14} /> Intel ({activeLayers.size})
            </button>
          </div>
        </div>

        {/* OI Command Bar Overlay */}
        {oiOpen && (
          <OiCommandBar
            queryText={oiQuery}
            onQueryChange={setOiQuery}
            onRun={handleRunOiCommand}
            lastAction={oiLastAction}
            onClose={() => setOiOpen(false)}
          />
        )}

        {/* Collapsible Intel & Spatial Tools Dock */}
        {dockOpen && (
          <aside className="map-intel-dock" aria-label="Panel intelijen peta, proksimitas, rute, dan ukur jarak">
            <div
              style={{
                padding: '10px 14px',
                borderBottom: '1px solid var(--border-subtle)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
              }}
            >
              <div>
                <div style={{ fontWeight: 700, fontSize: '0.88rem' }}>Komando Peta ({activeLayers.size} layer)</div>
                <div style={{ fontSize: '0.73rem', color: 'var(--text-muted)' }}>
                  {loadingLayer ? `Memuat ${loadingLayer}...` : `${formatNumber(visibleCamCount)} kamera di layar`}
                </div>
              </div>
              <button
                type="button"
                className="icon-btn"
                style={{ width: 28, height: 28 }}
                onClick={() => setDockOpen(false)}
                aria-label="Tutup panel komando peta"
              >
                <X size={15} />
              </button>
            </div>

            {/* 5-Tab Dock Navigation */}
            <div className="map-dock-tabs" role="tablist" aria-label="Mode alat peta">
              <button
                type="button"
                role="tab"
                aria-selected={dockTab === 'layers'}
                className={`map-dock-tab ${dockTab === 'layers' ? 'is-active' : ''}`}
                onClick={() => setDockTab('layers')}
              >
                <Layers size={12} /> Layer
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={dockTab === 'proximity'}
                className={`map-dock-tab ${dockTab === 'proximity' ? 'is-active' : ''}`}
                onClick={() => {
                  const c = mapRef.current?.getCenter();
                  if (c) setProxCenter({ lat: c.lat, lng: c.lng });
                  setDockTab('proximity');
                }}
              >
                <Radar size={12} /> Radar
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={dockTab === 'route'}
                className={`map-dock-tab ${dockTab === 'route' ? 'is-active' : ''}`}
                onClick={() => setDockTab('route')}
              >
                <Route size={12} /> Rute
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={dockTab === 'area'}
                className={`map-dock-tab ${dockTab === 'area' ? 'is-active' : ''}`}
                onClick={() => setDockTab('area')}
              >
                <Pentagon size={12} /> Area
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={dockTab === 'measure'}
                className={`map-dock-tab ${dockTab === 'measure' ? 'is-active' : ''}`}
                onClick={() => setDockTab('measure')}
              >
                <Ruler size={12} /> Ukur
              </button>
            </div>

            {/* Universal Place Search (Photon) & Coordinate Jump */}
            <div style={{ padding: '8px 12px', borderBottom: '1px solid var(--border-subtle)' }}>
              <form onSubmit={handlePlaceOrCoordSearch} style={{ display: 'flex', gap: 6 }}>
                <input
                  type="text"
                  className="input-field"
                  style={{ height: 32, flex: 1, fontSize: '0.78rem' }}
                  placeholder="Cari kota/tempat atau -6.20, 106.84"
                  aria-label="Cari tempat global atau lompat koordinat"
                  value={searchInput}
                  onChange={(e) => setSearchInput(e.target.value)}
                />
                <button type="submit" className="btn btn-sm btn-secondary" disabled={searchingPlace} aria-label="Cari lokasi">
                  <Search size={13} />
                </button>
              </form>
              {placeResults.length > 0 && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 4, marginTop: 6, maxHeight: 150, overflowY: 'auto' }}>
                  {placeResults.map((p) => (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => handleSelectPlace(p)}
                      style={{
                        textAlign: 'left',
                        padding: '6px 8px',
                        borderRadius: 'var(--radius-sm)',
                        background: 'var(--bg-surface)',
                        border: '1px solid var(--border-subtle)',
                        fontSize: '0.74rem',
                      }}
                    >
                      <div style={{ fontWeight: 700 }}>{p.name}</div>
                      <div style={{ color: 'var(--text-muted)', fontSize: '0.69rem' }}>{p.label}</div>
                    </button>
                  ))}
                </div>
              )}
            </div>

            {dockTab === 'layers' && (
              <>
                {activeLayers.has('satellites') && (
                  <div style={{ padding: '8px 12px', borderBottom: '1px solid var(--border-subtle)' }}>
                    <label htmlFor="sat-group-select" style={{ fontSize: '0.73rem', color: 'var(--text-muted)', display: 'block', marginBottom: 4 }}>
                      Grup Satelit CelesTrak
                    </label>
                    <select
                      id="sat-group-select"
                      className="select-field"
                      style={{ width: '100%', height: 30, fontSize: '0.78rem' }}
                      value={satGroup}
                      onChange={(e) => setSatGroup(e.target.value)}
                    >
                      {Object.entries(SAT_GROUPS).map(([k, v]) => (
                        <option key={k} value={k}>
                          {v.label}
                        </option>
                      ))}
                    </select>
                  </div>
                )}

                {activeLayers.has('rain') && rainData && rainData.frames.length > 0 && (
                  <div style={{ padding: '8px 12px', borderBottom: '1px solid var(--border-subtle)' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.74rem', marginBottom: 4 }}>
                      <span>Timeline Radar Hujan</span>
                      <span className="mono">
                        {new Date((rainData.frames[rainFrameIdx]?.time || 0) * 1000).toLocaleTimeString('id-ID', {
                          hour: '2-digit',
                          minute: '2-digit',
                        })}
                      </span>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={rainData.frames.length - 1}
                      value={rainFrameIdx}
                      onChange={(e) => setRainFrameIdx(Number(e.target.value))}
                      aria-label="Timeline frame radar hujan"
                      style={{ width: '100%' }}
                    />
                  </div>
                )}

                <div style={{ flex: 1, overflowY: 'auto', padding: '8px 10px', display: 'flex', flexDirection: 'column', gap: 5 }}>
                  {INTEL_LAYERS.map((layer) => {
                    const enabled = activeLayers.has(layer.key);
                    return (
                      <div
                        key={layer.key}
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          gap: 10,
                          padding: '8px 10px',
                          borderRadius: 'var(--radius-sm)',
                          background: enabled ? 'var(--accent-soft)' : 'var(--bg-surface)',
                          border: `1px solid ${enabled ? 'var(--border-accent)' : 'var(--border-subtle)'}`,
                        }}
                      >
                        <div style={{ display: 'flex', alignItems: 'center', gap: 9, minWidth: 0 }}>
                          <span style={{ color: enabled ? 'var(--accent)' : 'var(--text-muted)', flexShrink: 0 }}>
                            {layer.icon}
                          </span>
                          <div style={{ minWidth: 0 }}>
                            <div style={{ fontSize: '0.8rem', fontWeight: 700, lineHeight: 1.2 }}>{layer.label}</div>
                            <div style={{ fontSize: '0.71rem', color: 'var(--text-muted)' }}>{layer.desc}</div>
                          </div>
                        </div>
                        <button
                          type="button"
                          role="switch"
                          aria-checked={enabled}
                          aria-label={`Aktifkan layer ${layer.label}`}
                          className="toggle-switch"
                          onClick={() => toggleLayer(layer.key)}
                        >
                          <span className="toggle-switch-knob" />
                        </button>
                      </div>
                    );
                  })}
                </div>
              </>
            )}

            {dockTab === 'proximity' && (
              <ProximityPanel
                center={proxCenter}
                radiusKm={proxRadiusKm}
                onRadiusChange={setProxRadiusKm}
                roster={proximityRoster}
                onScanHere={handleScanProximityAtCenter}
                onSelectContact={handleSelectProximityContact}
              />
            )}

            {dockTab === 'route' && (
              <RoutePanel
                fromText={fromText}
                toText={toText}
                onFromTextChange={setFromText}
                onToTextChange={setToText}
                onRunRoute={handleRunRouteForm}
                onSelectPreset={handleSelectRoutePreset}
                onClearRoute={() => setRouteResult(null)}
                loading={routeLoading}
                routeResult={routeResult}
                routeCameras={routeCameras}
                onOpenCamera={openPlayer}
              />
            )}

            {dockTab === 'area' && (
              <AreaPanel
                drawActive={drawAreaActive}
                onToggleDraw={() => {
                  setMeasureActive(false);
                  setDrawAreaActive((v) => !v);
                }}
                points={areaPoints}
                areaName={areaName}
                onAreaNameChange={setAreaName}
                camerasInside={camerasInArea}
                savedAreas={savedAreas}
                onUndo={() => setAreaPoints((prev) => prev.slice(0, -1))}
                onClear={() => setAreaPoints([])}
                onSaveArea={handleSaveArea}
                onExportGeoJson={handleExportAreaGeoJson}
                onLoadPreset={handleLoadAreaPreset}
                onDeleteSaved={(id) => setSavedAreas((prev) => prev.filter((x) => x.id !== id))}
                onOpenCamera={openPlayer}
              />
            )}

            {dockTab === 'measure' && (
              <MeasurePanel
                measureActive={measureActive}
                onToggleMeasure={() => {
                  setDrawAreaActive(false);
                  setMeasureActive((v) => !v);
                }}
                points={measurePoints}
                onUndo={() => setMeasurePoints((prev) => prev.slice(0, -1))}
                onClear={() => setMeasurePoints([])}
              />
            )}
          </aside>
        )}

        {/* Target Lock Telemetry HUD */}
        {lockedTarget && !playingRadio && (
          <TargetLockHud
            target={lockedTarget}
            onScanProximity={(lat, lng) => {
              setProxCenter({ lat, lng });
              setDockOpen(true);
              setDockTab('proximity');
              mapRef.current?.flyTo([lat, lng], 10, { duration: 0.7 });
            }}
            onUnlock={() => setLockedTarget(null)}
          />
        )}

        {/* Inline World Radio Player bar */}
        {playingRadio && (
          <div className="map-bottom-bar">
            <div className="map-floating-group" style={{ gap: 10, padding: '8px 12px' }}>
              <Volume2 size={16} style={{ color: 'var(--accent)' }} />
              <div style={{ fontSize: '0.79rem' }}>
                <strong>{playingRadio.name}</strong> · {playingRadio.country}
              </div>
              <audio ref={audioRef} src={playingRadio.url} autoPlay controls style={{ height: 28 }} />
              <button
                type="button"
                className="icon-btn"
                style={{ width: 28, height: 28 }}
                onClick={() => setPlayingRadio(null)}
                aria-label="Hentikan radio"
              >
                <VolumeX size={14} />
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
