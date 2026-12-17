import React, { useEffect, useRef, useState } from 'react';
import {
  BarChart3,
  Bell,
  Camera as CameraIcon,
  Eye,
  Keyboard,
  LayoutDashboard,
  Map as MapIcon,
  Menu,
  Moon,
  Radar,
  Search,
  Settings,
  Sun,
  Terminal,
  X,
} from 'lucide-react';
import { useApp } from '../store/AppContext';
import type { RoutePath } from '../store/types';
import { formatNumber, formatWibTime } from '../services/format';
import { useRouteEnter, useSlidingIndicator } from '../motion/orchestrator';
import { CommandPalette } from '../components/CommandPalette';
import { NotificationsPanel } from '../components/NotificationsPanel';
import { ShortcutsModal } from '../components/ShortcutsModal';
import { CameraPlayerModal } from '../components/CameraPlayerModal';
import { CameraDetailDrawer } from '../components/CameraDetailDrawer';
import { ToastStack } from '../components/ToastStack';

interface NavEntry {
  path: RoutePath;
  label: string;
  icon: React.ReactNode;
  meta?: string;
}

export function AppShell({ children }: { children: React.ReactNode }) {
  const {
    route,
    navigate,
    cameras,
    quakes,
    sseStatus,
    resolvedTheme,
    updateAppearance,
    reducedMotion,
    unreadCount,
    paletteOpen,
    setPaletteOpen,
    notificationsOpen,
    setNotificationsOpen,
    shortcutsOpen,
    setShortcutsOpen,
    playingCamera,
    closePlayer,
    detailCamera,
    closeDetail,
    openPlayer,
    favorites,
    toggleFavorite,
    frozenCards,
    toggleFreezeCard,
    cameraStatuses,
    checkCameraLive,
    focusMapAt,
  } = useApp();

  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [wibClock, setWibClock] = useState(() => formatWibTime());
  const navListRef = useRef<HTMLElement | null>(null);
  const navPillRef = useRef<HTMLSpanElement | null>(null);
  const outletRef = useRef<HTMLDivElement | null>(null);

  useSlidingIndicator(navListRef, navPillRef, route, 'y', reducedMotion);
  useRouteEnter(outletRef, route, reducedMotion);

  useEffect(() => {
    const id = window.setInterval(() => setWibClock(formatWibTime()), 1000);
    return () => window.clearInterval(id);
  }, []);

  // Close mobile drawer on route change
  useEffect(() => {
    setMobileNavOpen(false);
  }, [route]);

  const navItems: NavEntry[] = [
    { path: '/', label: 'Ringkasan', icon: <LayoutDashboard size={17} /> },
    { path: '/map', label: 'Peta Live', icon: <MapIcon size={17} /> },
    {
      path: '/cameras',
      label: 'Direktori CCTV',
      icon: <CameraIcon size={17} />,
      meta: cameras.length ? formatNumber(cameras.length) : undefined,
    },
    {
      path: '/intel',
      label: 'Feed Intel',
      icon: <Radar size={17} />,
      meta: quakes.length ? String(quakes.length) : undefined,
    },
    {
      path: '/recon',
      label: 'RECON OSINT',
      icon: <Terminal size={17} />,
      meta: '6 alat',
    },
    { path: '/analytics', label: 'Analitik', icon: <BarChart3 size={17} /> },
    { path: '/settings', label: 'Pengaturan', icon: <Settings size={17} /> },
  ];

  const sseLabel =
    sseStatus === 'live'
      ? 'SSE Live Aktif'
      : sseStatus === 'reconnecting'
      ? 'Menghubungkan Ulang'
      : sseStatus === 'offline'
      ? 'Terputus'
      : 'Menghubungkan...';

  const sseDotClass =
    sseStatus === 'live' ? 'is-live' : sseStatus === 'reconnecting' || sseStatus === 'connecting' ? 'is-warn' : 'is-off';

  const toggleThemeQuick = () => {
    updateAppearance({ theme: resolvedTheme === 'dark' ? 'light' : 'dark' });
  };

  return (
    <div className="app-shell">
      {mobileNavOpen && (
        <div
          className="sidebar-mobile-backdrop"
          onClick={() => setMobileNavOpen(false)}
          aria-hidden="true"
        />
      )}

      {/* Persistent Sidebar */}
      <aside className={`app-sidebar ${mobileNavOpen ? 'is-mobile-open' : ''}`} aria-label="Navigasi utama">
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <button
            type="button"
            className="brand-lockup"
            onClick={() => navigate('/')}
            style={{ textAlign: 'left' }}
          >
            <span className="brand-mark" aria-hidden="true">
              <Eye size={19} strokeWidth={2.3} />
            </span>
            <div>
              <div className="brand-title">Magic Eye</div>
              <div className="brand-sub">Pantau CCTV & Intel</div>
            </div>
          </button>
          {mobileNavOpen && (
            <button
              type="button"
              className="icon-btn"
              onClick={() => setMobileNavOpen(false)}
              aria-label="Tutup menu navigasi"
            >
              <X size={18} />
            </button>
          )}
        </div>

        <nav ref={navListRef} className="sidebar-nav" aria-label="Halaman utama">
          <span ref={navPillRef} className="nav-active-pill" aria-hidden="true" style={{ opacity: 0 }} />
          {navItems.map((item) => {
            const active = route === item.path;
            return (
              <button
                key={item.path}
                type="button"
                data-active-key={item.path}
                className="nav-item"
                aria-current={active ? 'page' : undefined}
                onClick={() => navigate(item.path)}
              >
                {item.icon}
                <span>{item.label}</span>
                {item.meta && <span className="nav-item-meta">{item.meta}</span>}
              </button>
            );
          })}
        </nav>

        <div className="sidebar-footer">
          <div className="live-feed-status" title="Status koneksi real-time Server-Sent Events">
            <span className={`live-dot ${sseDotClass}`} aria-hidden="true" />
            <span style={{ fontWeight: 600 }}>{sseLabel}</span>
          </div>
        </div>
      </aside>

      {/* Main Column */}
      <div className="app-main-wrap">
        <header className="app-topbar">
          <button
            type="button"
            className="mobile-menu-btn"
            onClick={() => setMobileNavOpen(true)}
            aria-label="Buka menu navigasi"
          >
            <Menu size={18} />
          </button>

          <button
            type="button"
            className="topbar-search-btn"
            onClick={() => setPaletteOpen(true)}
            aria-label="Cari kamera, ruas tol, atau halaman (Ctrl+K)"
          >
            <Search size={16} />
            <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
              Cari 5.470 CCTV, tol, kota, intel...
            </span>
            <span className="kbd-hint">Ctrl K</span>
          </button>

          <div className="topbar-actions">
            <span className="wib-clock" aria-label="Waktu Indonesia Barat">
              {wibClock}
            </span>

            <button
              type="button"
              className="icon-btn"
              onClick={() => setNotificationsOpen(true)}
              aria-label={`Notifikasi (${unreadCount} belum dibaca)`}
            >
              <Bell size={17} />
              {unreadCount > 0 && <span className="icon-btn-dot" aria-hidden="true" />}
            </button>

            <button
              type="button"
              className="icon-btn"
              onClick={toggleThemeQuick}
              aria-label={resolvedTheme === 'dark' ? 'Beralih ke tema terang' : 'Beralih ke tema gelap'}
            >
              {resolvedTheme === 'dark' ? <Sun size={17} /> : <Moon size={17} />}
            </button>

            <button
              type="button"
              className="icon-btn topbar-shortcuts-btn"
              onClick={() => setShortcutsOpen(true)}
              aria-label="Pintasan keyboard (?)"
            >
              <Keyboard size={17} />
            </button>
          </div>
        </header>

        <main className={`app-outlet ${route === '/map' ? 'is-map-route' : ''}`}>
          <div
            ref={outletRef}
            className="route-stage"
            style={route === '/map' ? { display: 'flex', flexDirection: 'column', flex: 1, minHeight: 0 } : undefined}
          >
            {children}
          </div>
        </main>
      </div>

      {/* Global Overlays */}
      {paletteOpen && <CommandPalette />}
      {notificationsOpen && <NotificationsPanel />}
      {shortcutsOpen && <ShortcutsModal />}
      {playingCamera && (
        <CameraPlayerModal
          camera={playingCamera}
          isFavorite={favorites.has(playingCamera.id)}
          reduced={reducedMotion}
          onToggleFavorite={toggleFavorite}
          onJumpMap={(cam) => focusMapAt(cam.lat, cam.lng, 15, cam.name, cam.id)}
          onClose={closePlayer}
        />
      )}
      {detailCamera && (
        <CameraDetailDrawer
          camera={detailCamera}
          isFavorite={favorites.has(detailCamera.id)}
          isFrozen={frozenCards.has(detailCamera.id)}
          status={cameraStatuses[detailCamera.id]}
          reduced={reducedMotion}
          onPlay={openPlayer}
          onToggleFavorite={toggleFavorite}
          onToggleFreeze={toggleFreezeCard}
          onCheckLive={checkCameraLive}
          onJumpMap={(cam) => focusMapAt(cam.lat, cam.lng, 15, cam.name, cam.id)}
          onClose={closeDetail}
        />
      )}
      <ToastStack />
    </div>
  );
}
