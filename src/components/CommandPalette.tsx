import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  BarChart3,
  Camera as CameraIcon,
  Compass,
  LayoutDashboard,
  Map as MapIcon,
  Radar,
  Search,
  Settings,
  Terminal,
  X,
} from 'lucide-react';
import { useApp } from '../store/AppContext';
import type { Camera, RoutePath } from '../store/types';
import { FocusTrapOverlay } from './FocusTrapOverlay';

interface PaletteAction {
  id: string;
  group: 'Navigasi' | 'Aksi Cepat' | 'Kamera Live';
  title: string;
  subtitle: string;
  icon: React.ReactNode;
  run: () => void;
}

export function CommandPalette() {
  const {
    cameras,
    navigate,
    focusMapAt,
    openPlayer,
    setPaletteOpen,
    setLayerEnabled,
    setSensorMode,
    reducedMotion,
    pushToast,
  } = useApp();

  const [query, setQuery] = useState('');
  const [activeIdx, setActiveIdx] = useState(0);
  const inputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    inputRef.current?.focus();
  }, []);

  const close = () => setPaletteOpen(false);

  const items = useMemo<PaletteAction[]>(() => {
    const q = query.trim().toLowerCase();

    const navItems: PaletteAction[] = [
      {
        id: 'nav-overview',
        group: 'Navigasi',
        title: 'Ringkasan Operasional',
        subtitle: 'KPI, kartu kamera 3D & grafik cakupan',
        icon: <LayoutDashboard size={16} />,
        run: () => { navigate('/'); close(); },
      },
      {
        id: 'nav-map',
        group: 'Navigasi',
        title: 'Peta Live & Intel',
        subtitle: 'Leaflet 2D, 16+ layer intel & sensor taktis',
        icon: <MapIcon size={16} />,
        run: () => { navigate('/map'); close(); },
      },
      {
        id: 'nav-cameras',
        group: 'Navigasi',
        title: 'Direktori Kamera',
        subtitle: 'Jelajahi 5.470 kamera lintas wilayah',
        icon: <CameraIcon size={16} />,
        run: () => { navigate('/cameras'); close(); },
      },
      {
        id: 'nav-intel',
        group: 'Navigasi',
        title: 'Feed Intel & Pemantauan',
        subtitle: 'Gempa BMKG/USGS, FIRMS, ADS-B, TransJakarta, Berita',
        icon: <Radar size={16} />,
        run: () => { navigate('/intel'); close(); },
      },
      {
        id: 'nav-recon',
        group: 'Navigasi',
        title: 'RECON & OSINT Toolkit',
        subtitle: 'DNS, WHOIS, SSL/TLS, IP Intel, NVD CVE, Crypto & OFAC SDN',
        icon: <Terminal size={16} />,
        run: () => { navigate('/recon'); close(); },
      },
      {
        id: 'nav-analytics',
        group: 'Navigasi',
        title: 'Analitik & Ekspor',
        subtitle: 'Distribusi wilayah, protokol, ekspor CSV/JSON',
        icon: <BarChart3 size={16} />,
        run: () => { navigate('/analytics'); close(); },
      },
      {
        id: 'nav-settings',
        group: 'Navigasi',
        title: 'Pengaturan & Tampilan',
        subtitle: 'Tema, palet, kepadatan, animasi & sumber data',
        icon: <Settings size={16} />,
        run: () => { navigate('/settings'); close(); },
      },
    ];

    const quickItems: PaletteAction[] = [
      {
        id: 'act-pasarrebo',
        group: 'Aksi Cepat',
        title: 'Fokus Pasar Rebo & Jakarta Timur',
        subtitle: 'Pusatkan peta ke -6.3080, 106.8685 (Zoom 14)',
        icon: <Compass size={16} />,
        run: () => {
          focusMapAt(-6.308, 106.8685, 14, 'Pasar Rebo · Jakarta Timur');
          close();
        },
      },
      {
        id: 'act-flir',
        group: 'Aksi Cepat',
        title: 'Aktifkan Mode Sensor FLIR Termal',
        subtitle: 'Peta taktis dengan reticle HUD',
        icon: <Radar size={16} />,
        run: () => {
          setSensorMode('flir');
          navigate('/map');
          pushToast('Mode sensor FLIR diaktifkan', 'info');
          close();
        },
      },
      {
        id: 'act-quakes',
        group: 'Aksi Cepat',
        title: 'Tampilkan Layer Gempa BMKG + USGS',
        subtitle: 'Buka peta dengan overlay gempa live',
        icon: <Radar size={16} />,
        run: () => {
          setLayerEnabled('quakes', true);
          navigate('/map');
          close();
        },
      },
      {
        id: 'act-mil-flights',
        group: 'Aksi Cepat',
        title: 'Pantau Pesawat Militer Live (ADS-B.lol)',
        subtitle: 'Aktifkan transponder militer global di peta',
        icon: <Radar size={16} />,
        run: () => {
          setLayerEnabled('milFlights', true);
          navigate('/map');
          close();
        },
      },
      {
        id: 'act-proximity',
        group: 'Aksi Cepat',
        title: 'Buka Radar Proksimitas & Kontak Terdekat',
        subtitle: 'Scan CCTV, pesawat, gempa & bus dalam radius peta',
        icon: <Compass size={16} />,
        run: () => {
          navigate('/map', { tool: 'proximity' });
          close();
        },
      },
      {
        id: 'act-route-cctv',
        group: 'Aksi Cepat',
        title: 'Cari Rute & CCTV Sepanjang Jalan (OSRM)',
        subtitle: 'Rute perjalanan otomatis dengan daftar kamera koridor',
        icon: <MapIcon size={16} />,
        run: () => {
          navigate('/map', { tool: 'route' });
          close();
        },
      },
      {
        id: 'act-provider-setup',
        group: 'Aksi Cepat',
        title: 'Setup Provider & Status API Key',
        subtitle: 'Cek kesiapan 12 provider data & konfigurasi .env server',
        icon: <Settings size={16} />,
        run: () => {
          navigate('/settings', { tab: 'providers' });
          close();
        },
      },
      {
        id: 'act-conflicts-tg',
        group: 'Aksi Cepat',
        title: 'Aktifkan Zona Konflik (15) & Telegram OSINT',
        subtitle: 'Tampilkan zona ketegangan geopolitik + feed Telegram tergeolokasi',
        icon: <Radar size={16} />,
        run: () => {
          setLayerEnabled('conflictZones', true);
          setLayerEnabled('telegramOsint', true);
          navigate('/map');
          close();
        },
      },
      {
        id: 'act-draw-area',
        group: 'Aksi Cepat',
        title: 'Gambar Area Pantauan & Ekspor GeoJSON',
        subtitle: 'Analisis poligon CCTV dalam area + unduh file .geojson',
        icon: <MapIcon size={16} />,
        run: () => {
          navigate('/map', { tool: 'area' });
          close();
        },
      },
      {
        id: 'act-recon-crypto',
        group: 'Aksi Cepat',
        title: 'Trace Wallet BTC/ETH + Cross-Check OFAC SDN',
        subtitle: 'Lacak saldo & verifikasi daftar sanksi US OFAC',
        icon: <Terminal size={16} />,
        run: () => {
          navigate('/recon', { tab: 'crypto' });
          close();
        },
      },
    ];

    const matchedNav = q
      ? navItems.filter((i) => `${i.title} ${i.subtitle}`.toLowerCase().includes(q))
      : navItems;
    const matchedQuick = q
      ? quickItems.filter((i) => `${i.title} ${i.subtitle}`.toLowerCase().includes(q))
      : quickItems;

    const camMatches: Camera[] = [];
    if (q.length >= 2) {
      for (const c of cameras) {
        if (`${c.name} ${c.region || ''} ${c.category} ${c.srcName || ''}`.toLowerCase().includes(q)) {
          camMatches.push(c);
          if (camMatches.length >= 12) break;
        }
      }
    } else {
      for (const c of cameras.slice(0, 6)) camMatches.push(c);
    }

    const camActions: PaletteAction[] = camMatches.map((cam) => ({
      id: `cam-${cam.id}`,
      group: 'Kamera Live',
      title: cam.name,
      subtitle: `${cam.category} · ${cam.region || cam.srcName || cam.src}`,
      icon: <CameraIcon size={16} />,
      run: () => {
        close();
        openPlayer(cam);
      },
    }));

    return [...matchedNav, ...matchedQuick, ...camActions];
  }, [query, cameras, navigate, focusMapAt, openPlayer, setLayerEnabled, setSensorMode, pushToast]);

  useEffect(() => {
    setActiveIdx(0);
  }, [query]);

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActiveIdx((i) => Math.min(items.length - 1, i + 1));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActiveIdx((i) => Math.max(0, i - 1));
    } else if (e.key === 'Enter' && items[activeIdx]) {
      e.preventDefault();
      items[activeIdx].run();
    }
  };

  return (
    <FocusTrapOverlay variant="palette" ariaLabel="Pencarian cepat global" onClose={close} reduced={reducedMotion}>
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: 10,
          padding: '14px 16px',
          borderBottom: '1px solid var(--border-subtle)',
        }}
        onKeyDown={handleKeyDown}
      >
        <Search size={18} style={{ color: 'var(--text-muted)', flexShrink: 0 }} />
        <input
          ref={inputRef}
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Cari 5.470 kamera, ruas tol, kota, atau halaman..."
          aria-label="Kata kunci pencarian global"
          style={{
            flex: 1,
            border: 0,
            outline: 0,
            background: 'transparent',
            fontSize: '0.96rem',
            color: 'var(--text-primary)',
          }}
        />
        <button type="button" className="icon-btn" style={{ width: 30, height: 30 }} onClick={close} aria-label="Tutup pencarian">
          <X size={15} />
        </button>
      </div>

      <div style={{ overflowY: 'auto', padding: '10px 10px 14px', maxHeight: '56vh' }}>
        {items.length === 0 ? (
          <div style={{ padding: '28px 16px', textAlign: 'center', color: 'var(--text-muted)', fontSize: '0.88rem' }}>
            Tidak ada hasil untuk &ldquo;{query}&rdquo;. Coba kata seperti Bundaran HI, Tol, Pasar Rebo, atau Gempa.
          </div>
        ) : (
          (['Navigasi', 'Aksi Cepat', 'Kamera Live'] as const).map((group) => {
            const groupItems = items.filter((i) => i.group === group);
            if (!groupItems.length) return null;
            return (
              <div key={group} style={{ marginBottom: 10 }}>
                <div
                  style={{
                    fontSize: '0.72rem',
                    fontWeight: 700,
                    color: 'var(--text-muted)',
                    padding: '4px 10px',
                    textTransform: 'uppercase',
                    letterSpacing: '0.05em',
                  }}
                >
                  {group}
                </div>
                {groupItems.map((item) => {
                  const flatIdx = items.indexOf(item);
                  const selected = flatIdx === activeIdx;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onMouseEnter={() => setActiveIdx(flatIdx)}
                      onClick={item.run}
                      style={{
                        width: '100%',
                        display: 'flex',
                        alignItems: 'center',
                        gap: 11,
                        padding: '9px 10px',
                        borderRadius: 'var(--radius-md)',
                        background: selected ? 'var(--accent-soft)' : 'transparent',
                        color: selected ? 'var(--accent)' : 'var(--text-primary)',
                        textAlign: 'left',
                        transition: 'background-color 120ms ease',
                      }}
                    >
                      <span style={{ color: selected ? 'var(--accent)' : 'var(--text-muted)', flexShrink: 0 }}>
                        {item.icon}
                      </span>
                      <div style={{ flex: 1, minWidth: 0 }}>
                        <div style={{ fontSize: '0.88rem', fontWeight: 600, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                          {item.title}
                        </div>
                        <div style={{ fontSize: '0.76rem', color: 'var(--text-muted)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                          {item.subtitle}
                        </div>
                      </div>
                      <ArrowRight size={14} style={{ opacity: selected ? 1 : 0.35 }} />
                    </button>
                  );
                })}
              </div>
            );
          })
        )}
      </div>

      <div
        style={{
          padding: '10px 16px',
          borderTop: '1px solid var(--border-subtle)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          fontSize: '0.75rem',
          color: 'var(--text-muted)',
        }}
      >
        <span>↑↓ pilih · Enter buka · Esc tutup</span>
        <button
          type="button"
          style={{ color: 'var(--accent)', fontWeight: 700 }}
          onClick={() => {
            navigate('/cameras' as RoutePath, query ? { q: query } : undefined);
            close();
          }}
        >
          Lihat semua di Direktori
        </button>
      </div>
    </FocusTrapOverlay>
  );
}
