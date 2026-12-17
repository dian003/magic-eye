import React, { useEffect, useState } from 'react';
import {
  CheckCircle2,
  Copy,
  ExternalLink,
  KeyRound,
  Palette,
  RefreshCw,
  RotateCcw,
  Shield,
  Sliders,
} from 'lucide-react';
import { useApp } from '../../store/AppContext';
import type {
  BasemapMode,
  DensityMode,
  HeadingFont,
  PaletteName,
  SensorMode,
  SurfaceMode,
  ThemeMode,
} from '../../store/types';
import { fetchProvidersStatus, type ProvidersStatusResponse } from '../../services/api';
import { SplitHeading } from '../../components/SplitHeading';
import { SlidingTabs } from '../../components/SlidingTabs';
import { CameraCard3D } from '../../components/CameraCard3D';

type SettingsTab = 'appearance' | 'map' | 'providers' | 'sources';

const PALETTES: Array<{ id: PaletteName; label: string; swatch: string }> = [
  { id: 'emerald', label: 'Emerald Teal', swatch: '#0f766e' },
  { id: 'terracotta', label: 'Amber Terracotta', swatch: '#b45309' },
  { id: 'cobalt', label: 'Cobalt Marine', swatch: '#0369a1' },
  { id: 'pine', label: 'Forest Pine', swatch: '#15803d' },
  { id: 'graphite', label: 'Graphite Slate', swatch: '#334155' },
];

const DATA_SOURCES = [
  { name: 'Dishub DKI Jakarta & ATCS', scope: '423 kamera lalu lintas Jakarta & Jakarta Timur' },
  { name: 'BPJT / Jasa Marga / Bina Marga', scope: '360 kamera ruas Tol Jabodetabek & Trans Jawa' },
  { name: 'Bodetabek & Nusantara ATCS', scope: '488 kamera Bekasi, Bogor, Tangerang, Puncak, Bandung, Jogja, Surabaya, dll.' },
  { name: 'Global Traffic Feeds & Argos Atlas', scope: '4.199 kamera global terkurasi + fitur maritim & kanal TV' },
  { name: 'BMKG & USGS Earthquake API', scope: 'Feed gempa bumi real-time melalui Server-Sent Events (SSE)' },
  { name: 'NASA FIRMS, EONET & KLHK SiPongi', scope: 'Titik panas karhutla dan kejadian cuaca ekstrem global' },
  { name: 'ADS-B.lol, Open-Meteo AQI, iNaturalist, Panoramax', scope: 'Pesawat sipil/militer, kualitas udara PM2.5, satwa liar, dan foto jalanan' },
  { name: 'Photon, OSRM, CelesTrak, RainViewer, TransJakarta', scope: 'Pencarian lokasi global, rute + CCTV koridor, orbit satelit, radar hujan & bus TJ' },
  { name: 'OSIRIS RECON, NOAA SWPC, Telegram OSINT & US OFAC SDN', scope: 'DNS/RDAP, SSL/TLS, IP/Port, NIST NVD CVE, BTC/ETH wallet trace, Kp-Index, 15 zona konflik & Telegram publik' },
];

const ENV_SNIPPET = `# Salin ke file .env di root server (jangan pernah kirim ke browser)
CARTO_API_KEY=
NASA_FIRMS_API_KEY=
OPENAQ_API_KEY=
MAPILLARY_CLIENT_TOKEN=
WORLDNEWSAPI_KEY=
OPENSKY_CLIENT_ID=
OPENSKY_CLIENT_SECRET=
LL2_API_TOKEN=
OSIRIS_TELEGRAM_CHANNELS=
N2YO_API_KEY=
AIS_API_KEY=
TOMTOM_API_KEY=
LIVEUAMAP_API_KEY=
GOOGLE_MAPS_API_KEY=
CESIUM_ION_TOKEN=`;

export function SettingsPage() {
  const {
    appearance,
    updateAppearance,
    resetAppearance,
    reducedMotion,
    basemap,
    setBasemap,
    sensorMode,
    setSensorMode,
    cameras,
    query,
    pushToast,
  } = useApp();

  const [tab, setTab] = useState<SettingsTab>(() => {
    const qTab = query.get('tab');
    if (qTab === 'map' || qTab === 'providers' || qTab === 'sources') return qTab;
    return 'appearance';
  });
  const [providerStatus, setProviderStatus] = useState<ProvidersStatusResponse | null>(null);
  const [loadingProviders, setLoadingProviders] = useState(false);

  const loadProviders = async () => {
    setLoadingProviders(true);
    try {
      const data = await fetchProvidersStatus();
      setProviderStatus(data);
    } catch {
      pushToast('Gagal memeriksa status provider dari server', 'warn');
    } finally {
      setLoadingProviders(false);
    }
  };

  useEffect(() => {
    if (tab === 'providers' && !providerStatus) {
      void loadProviders();
    }
  }, [tab]);

  const handleCopyEnv = async () => {
    try {
      await navigator.clipboard.writeText(ENV_SNIPPET);
      pushToast('Template .env berhasil disalin ke clipboard', 'ok');
    } catch {
      pushToast('Salin manual template dari kotak kode di bawah', 'info');
    }
  };

  const previewCam = cameras[0] || {
    id: 'preview-hi',
    name: 'Bundaran HI · Koridor Utama',
    category: 'Jakarta',
    region: 'Jakarta Pusat',
    src: 'atcs',
    srcName: 'ATCS DKI Jakarta',
    lat: -6.195,
    lng: 106.823,
    channels: [{ label: 'Utara', type: 'hls' }],
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <SplitHeading text="Pengaturan & Tampilan" reduced={reducedMotion} />
          <p className="page-subtitle">
            Kustomisasi identitas visual, preferensi peta sensor, setup provider API server, dan atribusi sumber data
          </p>
        </div>
        <div className="page-actions">
          <button type="button" className="btn btn-secondary btn-sm" onClick={resetAppearance}>
            <RotateCcw size={14} /> Reset Bawaan
          </button>
        </div>
      </div>

      <SlidingTabs<SettingsTab>
        tabs={[
          { id: 'appearance', label: 'Tampilan & Motion' },
          { id: 'map', label: 'Peta & Sensor' },
          {
            id: 'providers',
            label: 'Setup Provider & API',
            count: providerStatus ? providerStatus.total : 12,
          },
          { id: 'sources', label: 'Sumber Data & Privasi' },
        ]}
        activeTab={tab}
        onChange={setTab}
        reduced={reducedMotion}
        ariaLabel="Kategori pengaturan aplikasi"
      />

      {tab === 'appearance' && (
        <div className="two-col-grid">
          <div className="surface-card" style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <Palette size={18} style={{ color: 'var(--accent)' }} />
              <h2 className="card-title">Personalisasi Antarmuka</h2>
            </div>

            {/* Theme */}
            <div>
              <div style={{ fontSize: '0.82rem', fontWeight: 700, marginBottom: 8 }}>Mode Tema</div>
              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                {(['light', 'dark', 'system'] as ThemeMode[]).map((t) => (
                  <button
                    key={t}
                    type="button"
                    className={`btn btn-sm ${appearance.theme === t ? 'btn-primary' : 'btn-secondary'}`}
                    onClick={() => updateAppearance({ theme: t })}
                  >
                    {t === 'light' ? 'Terang' : t === 'dark' ? 'Gelap' : 'Ikuti Sistem'}
                  </button>
                ))}
              </div>
            </div>

            {/* Palettes */}
            <div>
              <div style={{ fontSize: '0.82rem', fontWeight: 700, marginBottom: 8 }}>Palet Aksen</div>
              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                {PALETTES.map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    className={`btn btn-sm ${appearance.palette === p.id ? 'btn-primary' : 'btn-secondary'}`}
                    onClick={() => updateAppearance({ palette: p.id })}
                  >
                    <span
                      style={{
                        width: 11,
                        height: 11,
                        borderRadius: '50%',
                        background: p.swatch,
                        border: '1.5px solid rgba(255,255,255,0.75)',
                      }}
                    />
                    {p.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Surface & Font */}
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14 }}>
              <div>
                <div style={{ fontSize: '0.82rem', fontWeight: 700, marginBottom: 8 }}>Permukaan Kartu</div>
                <div style={{ display: 'flex', gap: 6 }}>
                  {(['solid', 'glass'] as SurfaceMode[]).map((s) => (
                    <button
                      key={s}
                      type="button"
                      className={`btn btn-sm ${appearance.surface === s ? 'btn-primary' : 'btn-secondary'}`}
                      onClick={() => updateAppearance({ surface: s })}
                    >
                      {s === 'solid' ? 'Solid' : 'Glass'}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <div style={{ fontSize: '0.82rem', fontWeight: 700, marginBottom: 8 }}>Font Judul</div>
                <div style={{ display: 'flex', gap: 6 }}>
                  {(['jakarta', 'oswald'] as HeadingFont[]).map((f) => (
                    <button
                      key={f}
                      type="button"
                      className={`btn btn-sm ${appearance.headingFont === f ? 'btn-primary' : 'btn-secondary'}`}
                      onClick={() => updateAppearance({ headingFont: f })}
                    >
                      {f === 'jakarta' ? 'Jakarta Sans' : 'Oswald'}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Density & Motion */}
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14 }}>
              <div>
                <div style={{ fontSize: '0.82rem', fontWeight: 700, marginBottom: 8 }}>Kepadatan Layout</div>
                <div style={{ display: 'flex', gap: 6 }}>
                  {(['comfortable', 'compact'] as DensityMode[]).map((d) => (
                    <button
                      key={d}
                      type="button"
                      className={`btn btn-sm ${appearance.density === d ? 'btn-primary' : 'btn-secondary'}`}
                      onClick={() => updateAppearance({ density: d })}
                    >
                      {d === 'comfortable' ? 'Nyaman' : 'Padat'}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <div style={{ fontSize: '0.82rem', fontWeight: 700, marginBottom: 8 }}>Sistem Motion GSAP</div>
                <div style={{ display: 'flex', gap: 6 }}>
                  {(['full', 'calm'] as const).map((m) => (
                    <button
                      key={m}
                      type="button"
                      className={`btn btn-sm ${appearance.motion === m ? 'btn-primary' : 'btn-secondary'}`}
                      onClick={() => updateAppearance({ motion: m })}
                    >
                      {m === 'full' ? 'Penuh' : 'Tenang (Calm)'}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Corner roundness slider */}
            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.82rem', fontWeight: 700, marginBottom: 6 }}>
                <label htmlFor="radius-slider">Kelengkungan Sudut</label>
                <span className="mono">{Math.round(appearance.radiusScale * 100)}%</span>
              </div>
              <input
                id="radius-slider"
                type="range"
                min={0.65}
                max={1.35}
                step={0.05}
                value={appearance.radiusScale}
                onChange={(e) => updateAppearance({ radiusScale: Number(e.target.value) })}
                style={{ width: '100%' }}
              />
            </div>
          </div>

          {/* Live Preview Card */}
          <div className="surface-card" style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            <div>
              <h2 className="card-title">Pratinjau Langsung</h2>
              <p className="card-subtitle">
                Perubahan tema, warna aksen, font judul, kelengkungan sudut, dan mode motion diterapkan seketika
              </p>
            </div>

            <CameraCard3D camera={previewCam} reduced={reducedMotion} />

            <div
              style={{
                padding: 14,
                borderRadius: 'var(--radius-md)',
                background: 'var(--bg-surface-alt)',
                border: '1px solid var(--border-subtle)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: 12,
              }}
            >
              <div>
                <div style={{ fontFamily: 'var(--font-heading)', fontWeight: 700 }}>Tipografi & Kontras Aktif</div>
                <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                  Motion: {reducedMotion ? 'Mode Tenang / Reduced Motion' : 'Penuh (GSAP + 3D Tilt)'}
                </div>
              </div>
              <span className="status-label is-ok">WCAG AA</span>
            </div>
          </div>
        </div>
      )}

      {tab === 'map' && (
        <div className="surface-card" style={{ maxWidth: 680, display: 'flex', flexDirection: 'column', gap: 18 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <Sliders size={18} style={{ color: 'var(--accent)' }} />
            <h2 className="card-title">Preferensi Bawaan Peta & Sensor Taktis</h2>
          </div>

          <div>
            <div style={{ fontSize: '0.82rem', fontWeight: 700, marginBottom: 8 }}>Peta Dasar (Basemap)</div>
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
              {(['osm', 'sat', 'dark'] as BasemapMode[]).map((bm) => (
                <button
                  key={bm}
                  type="button"
                  className={`btn btn-sm ${basemap === bm ? 'btn-primary' : 'btn-secondary'}`}
                  onClick={() => setBasemap(bm)}
                >
                  {bm === 'osm' ? 'OpenStreetMap' : bm === 'sat' ? 'Satelit Esri' : 'Gelap CARTO / Esri'}
                </button>
              ))}
            </div>
          </div>

          <div>
            <div style={{ fontSize: '0.82rem', fontWeight: 700, marginBottom: 8 }}>Mode Sensor Peta</div>
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
              {(['normal', 'flir', 'nvg', 'crt', 'noir'] as SensorMode[]).map((sm) => (
                <button
                  key={sm}
                  type="button"
                  className={`btn btn-sm ${sensorMode === sm ? 'btn-primary' : 'btn-secondary'}`}
                  onClick={() => setSensorMode(sm)}
                >
                  {sm === 'normal' ? 'Normal' : sm.toUpperCase()}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {tab === 'providers' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--grid-gap)' }}>
          {/* Summary Banner */}
          <div className="surface-card">
            <div className="card-header" style={{ marginBottom: 10 }}>
              <div>
                <h2 className="card-title" style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
                  <KeyRound size={18} style={{ color: 'var(--accent)', flexShrink: 0 }} /> Setup Provider & Kesiapan API Server
                </h2>
                <p className="card-subtitle">
                  Seluruh kunci API dikelola eksklusif di file <code className="mono">.env</code> server (tidak pernah disimpan di browser). Provider keyless langsung berjalan tanpa registrasi.
                </p>
              </div>
              <button type="button" className="btn btn-sm btn-secondary" onClick={loadProviders} disabled={loadingProviders}>
                <RefreshCw size={13} /> {loadingProviders ? 'Memeriksa...' : 'Cek Ulang'}
              </button>
            </div>

            {providerStatus && (
              <div className="meta-inline" style={{ fontSize: '0.82rem', gap: 14 }}>
                <span className="status-label is-ok">
                  <CheckCircle2 size={14} /> {providerStatus.configuredCount} / {providerStatus.total} Provider Aktif
                </span>
                <span>·</span>
                <span>{providerStatus.keylessCount} Tanpa Key (Keyless)</span>
                <span>·</span>
                <span>Fallback otomatis aktif untuk seluruh layer peta</span>
              </div>
            )}
          </div>

          {/* Provider Cards Grid */}
          {loadingProviders && !providerStatus ? (
            <div className="skeleton" style={{ height: 220 }} />
          ) : (
            <div className="provider-grid">
              {(providerStatus?.providers || []).map((p) => {
                const statusText =
                  p.tier === 'keyless'
                    ? 'Aktif (Tanpa Key)'
                    : p.configured
                      ? 'Aktif di .env Server'
                      : 'Fallback Aktif · Key Opsional';
                const statusCls = p.tier === 'keyless' || p.configured ? 'is-ok' : 'is-info';
                const tierText =
                  p.tier === 'keyless' ? 'Tanpa Key' : p.tier === 'free-key' ? 'Key Gratis Opsional' : 'Enterprise Opsional';

                return (
                  <div key={p.id} className="provider-card">
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 8 }}>
                      <div>
                        <div style={{ fontWeight: 700, fontSize: '0.9rem' }}>{p.name}</div>
                        <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                          {p.category} · {tierText}
                        </div>
                      </div>
                      <span className={`status-label ${statusCls}`} style={{ whiteSpace: 'nowrap' }}>
                        {statusText}
                      </span>
                    </div>

                    <div style={{ fontSize: '0.78rem', color: 'var(--text-secondary)' }}>
                      Layer: <strong>{p.layer}</strong>
                    </div>

                    <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                      Mode cadangan: {p.fallbackLabel}
                    </div>

                    {p.envVars.length > 0 && (
                      <div
                        className="mono"
                        style={{
                          fontSize: '0.72rem',
                          padding: '6px 8px',
                          borderRadius: 'var(--radius-sm)',
                          background: 'var(--bg-surface)',
                          border: '1px solid var(--border-subtle)',
                          color: 'var(--text-primary)',
                        }}
                      >
                        {p.envVars.join(' · ')}
                      </div>
                    )}

                    <div style={{ marginTop: 'auto', display: 'flex', justifyContent: 'flex-end' }}>
                      <a
                        href={p.docsUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="btn btn-sm btn-ghost"
                        style={{ height: 28, fontSize: '0.75rem' }}
                      >
                        Dokumentasi <ExternalLink size={12} />
                      </a>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {/* Server .env Template Reference */}
          <div className="surface-card">
            <div className="card-header">
              <div>
                <h2 className="card-title">Template Konfigurasi .env Server</h2>
                <p className="card-subtitle">
                  Tambahkan variabel berikut ke file <code className="mono">.env</code> di root server lalu restart server agar provider opsional otomatis aktif
                </p>
              </div>
              <button type="button" className="btn btn-sm btn-secondary" onClick={handleCopyEnv}>
                <Copy size={13} /> Salin Template
              </button>
            </div>
            <pre className="code-block-pre">{ENV_SNIPPET}</pre>
          </div>
        </div>
      )}

      {tab === 'sources' && (
        <div className="surface-card">
          <div className="card-header">
            <div>
              <h2 className="card-title">Atribusi Sumber Publik & Kebijakan Penyimpanan</h2>
              <p className="card-subtitle">
                Hanya preferensi tampilan dan ID kamera favorit yang disimpan secara lokal; tidak ada token atau kunci API yang disimpan di browser
              </p>
            </div>
            <Shield size={18} style={{ color: 'var(--status-ok)' }} />
          </div>

          <div className="data-table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Sumber Data</th>
                  <th>Cakupan Layanan</th>
                </tr>
              </thead>
              <tbody>
                {DATA_SOURCES.map((s) => (
                  <tr key={s.name}>
                    <td style={{ fontWeight: 700 }}>{s.name}</td>
                    <td style={{ color: 'var(--text-secondary)' }}>{s.scope}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
