import React, { useMemo, useState } from 'react';
import {
  Activity,
  ChevronLeft,
  ChevronRight,
  Compass,
  Heart,
  Layers,
  Map as MapIcon,
  Play,
  Radio,
  Search,
  Snowflake,
  Tv,
} from 'lucide-react';
import { useApp } from '../../store/AppContext';
import {
  computeCategoryCounts,
  computeProtocolBreakdown,
  pickFeaturedCameras,
} from '../../store/selectors';
import { formatNumber, formatRelativeTime, getPrimaryProtocol } from '../../services/format';
import { SplitHeading } from '../../components/SplitHeading';
import { MagneticButton } from '../../components/MagneticButton';
import { CameraCard3D } from '../../components/CameraCard3D';
import { BarChart, CountUpNumber, DonutChart, Sparkline } from '../../charts/SvgCharts';

export function OverviewPage() {
  const {
    cameras,
    camerasLoading,
    camerasError,
    reloadCameras,
    quakes,
    activeLayers,
    favorites,
    frozenCards,
    toggleFreezeCard,
    openPlayer,
    openDetail,
    navigate,
    focusMapAt,
    setPaletteOpen,
    reducedMotion,
  } = useApp();

  const [featuredIdx, setFeaturedIdx] = useState(0);

  const featured = useMemo(() => pickFeaturedCameras(cameras), [cameras]);
  const activeFeatured = featured[featuredIdx % Math.max(1, featured.length)] || null;

  const categoryCounts = useMemo(() => computeCategoryCounts(cameras), [cameras]);
  const protocolBreakdown = useMemo(() => computeProtocolBreakdown(cameras), [cameras]);

  const hlsCount = useMemo(
    () => cameras.filter((c) => getPrimaryProtocol(c) === 'HLS').length,
    [cameras]
  );

  const regionalBars = useMemo(
    () => [
      { label: 'Jakarta', value: categoryCounts.Jakarta, color: '#0f766e' },
      { label: 'Jaktim', value: categoryCounts['Jakarta Timur'], color: '#d97706' },
      { label: 'Tol', value: categoryCounts.Tol, color: '#0284c7' },
      { label: 'Nusantara', value: categoryCounts.Nusantara, color: '#15803d' },
      { label: 'Bodetabek', value: categoryCounts.Bekasi + categoryCounts.Bogor + categoryCounts.Tangerang + categoryCounts.Puncak, color: '#0d9488' },
    ],
    [categoryCounts]
  );

  const favoriteCameras = useMemo(
    () => cameras.filter((c) => favorites.has(c.id)).slice(0, 6),
    [cameras, favorites]
  );

  const wibHour = Number(
    new Intl.DateTimeFormat('en-US', {
      timeZone: 'Asia/Jakarta',
      hour: 'numeric',
      hour12: false,
    }).format(new Date())
  );
  const greeting =
    wibHour >= 4 && wibHour < 11
      ? 'Selamat pagi'
      : wibHour >= 11 && wibHour < 15
      ? 'Selamat siang'
      : wibHour >= 15 && wibHour < 18
      ? 'Selamat sore'
      : 'Selamat malam';

  return (
    <div>
      {/* Header + Magnetic Quick Actions */}
      <div className="page-header">
        <div>
          <SplitHeading text={`${greeting}, Pusat Pantau`} reduced={reducedMotion} />
          <p className="page-subtitle">
            {camerasLoading
              ? 'Memuat jaringan CCTV lalu lintas & lapisan intel...'
              : `${formatNumber(cameras.length)} kamera aktif · ${formatNumber(quakes.length)} gempa tercatat · ${activeLayers.size} layer intel aktif`}
          </p>
        </div>

        <div className="page-actions">
          <MagneticButton
            variant="secondary"
            reduced={reducedMotion}
            onClick={() => focusMapAt(-6.308, 106.8685, 14, 'Pasar Rebo · Jakarta Timur')}
          >
            <Compass size={16} /> Fokus Pasar Rebo
          </MagneticButton>
          <MagneticButton variant="secondary" reduced={reducedMotion} onClick={() => setPaletteOpen(true)}>
            <Search size={16} /> Cari Kamera
          </MagneticButton>
          <MagneticButton variant="primary" reduced={reducedMotion} onClick={() => navigate('/map')}>
            <MapIcon size={16} /> Buka Peta Live
          </MagneticButton>
        </div>
      </div>

      {camerasError && (
        <div
          className="surface-card"
          style={{
            marginBottom: 18,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 12,
            borderColor: 'var(--status-danger)',
          }}
        >
          <span style={{ color: 'var(--status-danger)', fontWeight: 600 }}>{camerasError}</span>
          <button type="button" className="btn btn-sm btn-secondary" onClick={reloadCameras}>
            Muat Ulang
          </button>
        </div>
      )}

      {/* KPI Row */}
      <section className="kpi-grid" aria-label="Ringkasan metrik operasional">
        <div className="surface-card kpi-card" data-stagger>
          <div className="kpi-top">
            <span>Total Kamera Terhubung</span>
            <Tv size={16} style={{ color: 'var(--accent)' }} />
          </div>
          <div className="kpi-value">
            <CountUpNumber value={cameras.length} reduced={reducedMotion} />
          </div>
          <div className="kpi-meta" style={{ justifyContent: 'space-between' }}>
            <span>Jakarta {formatNumber(categoryCounts.Jakarta)} · Dunia {formatNumber(categoryCounts.Dunia)}</span>
            <Sparkline values={[42, 54, 49, 68, 72, 85, 92]} color="var(--accent)" />
          </div>
        </div>

        <div className="surface-card kpi-card" data-stagger>
          <div className="kpi-top">
            <span>Stream HLS Real-Time</span>
            <Radio size={16} style={{ color: 'var(--status-ok)' }} />
          </div>
          <div className="kpi-value">
            <CountUpNumber value={hlsCount} reduced={reducedMotion} />
          </div>
          <div className="kpi-meta" style={{ justifyContent: 'space-between' }}>
            <span>Proxy lokal anti-CORS · Tol {formatNumber(categoryCounts.Tol)}</span>
            <Sparkline values={[58, 62, 60, 66, 74, 78, 81]} color="var(--status-ok)" />
          </div>
        </div>

        <div className="surface-card kpi-card" data-stagger>
          <div className="kpi-top">
            <span>Alert Gempa BMKG & USGS</span>
            <Activity size={16} style={{ color: 'var(--accent-secondary)' }} />
          </div>
          <div className="kpi-value">
            <CountUpNumber value={quakes.length} reduced={reducedMotion} />
          </div>
          <div className="kpi-meta" style={{ justifyContent: 'space-between' }}>
            <span>{quakes[0] ? `Terbaru M ${quakes[0].mag.toFixed(1)} · ${quakes[0].src}` : 'Sinkronisasi SSE'}</span>
            <Sparkline values={[12, 18, 15, 22, 19, 25, Math.max(10, quakes.length)]} color="var(--accent-secondary)" />
          </div>
        </div>

        <div className="surface-card kpi-card" data-stagger>
          <div className="kpi-top">
            <span>Layer Intel & Favorit</span>
            <Layers size={16} style={{ color: 'var(--status-info)' }} />
          </div>
          <div className="kpi-value">
            <CountUpNumber value={activeLayers.size} reduced={reducedMotion} suffix=" / 16" />
          </div>
          <div className="kpi-meta" style={{ justifyContent: 'space-between' }}>
            <span>{favorites.size} kamera tersimpan di favorit</span>
            <Sparkline values={[4, 6, 5, 8, 9, 11, Math.max(3, activeLayers.size)]} color="var(--status-info)" />
          </div>
        </div>
      </section>

      {/* Bento: Interactive 3D Featured Camera Pass + Regional Coverage Bar Chart */}
      <section className="overview-bento">
        <div className="surface-card" data-stagger style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div className="card-header" style={{ marginBottom: 0 }}>
            <div>
              <h2 className="card-title">Kartu Akses Kamera Utama</h2>
              <p className="card-subtitle">Arahkan kursor untuk efek 3D · klik Info untuk membalik</p>
            </div>
            {featured.length > 1 && (
              <div style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                <button
                  type="button"
                  className="icon-btn"
                  style={{ width: 30, height: 30 }}
                  onClick={() => setFeaturedIdx((i) => (i - 1 + featured.length) % featured.length)}
                  aria-label="Kamera unggulan sebelumnya"
                >
                  <ChevronLeft size={15} />
                </button>
                <span className="mono" style={{ fontSize: '0.74rem', color: 'var(--text-muted)', padding: '0 4px' }}>
                  {(featuredIdx % featured.length) + 1}/{featured.length}
                </span>
                <button
                  type="button"
                  className="icon-btn"
                  style={{ width: 30, height: 30 }}
                  onClick={() => setFeaturedIdx((i) => (i + 1) % featured.length)}
                  aria-label="Kamera unggulan berikutnya"
                >
                  <ChevronRight size={15} />
                </button>
              </div>
            )}
          </div>

          {camerasLoading || !activeFeatured ? (
            <div className="skeleton" style={{ width: '100%', aspectRatio: '1.62 / 1', borderRadius: 'var(--radius-xl)' }} />
          ) : (
            <>
              <CameraCard3D
                camera={activeFeatured}
                reduced={reducedMotion}
                frozen={frozenCards.has(activeFeatured.id)}
                onPlay={openPlayer}
                onInspect={openDetail}
              />

              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <button
                  type="button"
                  className="btn btn-primary btn-sm"
                  style={{ flex: 1 }}
                  disabled={frozenCards.has(activeFeatured.id)}
                  onClick={() => openPlayer(activeFeatured)}
                >
                  <Play size={14} fill="currentColor" /> Putar Stream
                </button>
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={() => toggleFreezeCard(activeFeatured.id)}
                >
                  <Snowflake size={14} /> {frozenCards.has(activeFeatured.id) ? 'Aktifkan' : 'Jeda'}
                </button>
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={() => openDetail(activeFeatured)}
                >
                  Detail
                </button>
              </div>
            </>
          )}
        </div>

        <div className="surface-card" data-stagger>
          <div className="card-header">
            <div>
              <h2 className="card-title">Distribusi Kamera Indonesia & Koridor Utama</h2>
              <p className="card-subtitle">Cakupan titik CCTV aktif di Jabodetabek, Tol, dan Nusantara</p>
            </div>
            <button type="button" className="btn btn-sm btn-ghost" onClick={() => navigate('/analytics')}>
              Analitik Lengkap
            </button>
          </div>
          <BarChart
            data={regionalBars}
            height={232}
            reduced={reducedMotion}
            ariaLabel="Grafik batang distribusi kamera per wilayah Indonesia"
          />
        </div>
      </section>

      {/* Bottom Grid: Protocol Donut + Live Intel Quakes / Favorites */}
      <section className="two-col-grid">
        <div className="surface-card" data-stagger>
          <div className="card-header">
            <div>
              <h2 className="card-title">Komposisi Protokol Streaming</h2>
              <p className="card-subtitle">Klasifikasi protokol pemutaran dari 5.470 kamera terindeks</p>
            </div>
            <button type="button" className="btn btn-sm btn-ghost" onClick={() => navigate('/cameras')}>
              Buka Direktori
            </button>
          </div>
          <DonutChart
            data={protocolBreakdown}
            reduced={reducedMotion}
            centerLabel="Total Kamera"
            centerValue={formatNumber(cameras.length)}
            ariaLabel="Grafik donat komposisi protokol stream CCTV"
          />
        </div>

        <div className="surface-card" data-stagger>
          <div className="card-header">
            <div>
              <h2 className="card-title">
                {favoriteCameras.length > 0 ? 'Kamera Favorit & Gempa Terbaru' : 'Feed Gempa Live (BMKG & USGS)'}
              </h2>
              <p className="card-subtitle">Klik baris untuk langsung memusatkan lokasi di Peta Live</p>
            </div>
            <button type="button" className="btn btn-sm btn-ghost" onClick={() => navigate('/intel')}>
              Semua Intel
            </button>
          </div>

          {favoriteCameras.length > 0 && (
            <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginBottom: 12 }}>
              {favoriteCameras.map((cam) => (
                <button
                  key={cam.id}
                  type="button"
                  className="btn btn-sm btn-secondary"
                  onClick={() => openPlayer(cam)}
                >
                  <Heart size={12} fill="currentColor" style={{ color: 'var(--accent)' }} />
                  {cam.name.slice(0, 22)}
                </button>
              ))}
            </div>
          )}

          {quakes.length === 0 ? (
            <div style={{ padding: '24px 0', color: 'var(--text-muted)', fontSize: '0.86rem' }}>
              Menunggu pembaruan gempa dari BMKG & USGS melalui SSE...
            </div>
          ) : (
            <div className="data-table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Mag</th>
                    <th>Lokasi</th>
                    <th>Sumber</th>
                    <th>Waktu</th>
                  </tr>
                </thead>
                <tbody>
                  {quakes.slice(0, 5).map((q) => (
                    <tr
                      key={q.id}
                      onClick={() => focusMapAt(q.lat, q.lng, 8, `Gempa M ${q.mag.toFixed(1)} · ${q.place}`)}
                      style={{ cursor: 'pointer' }}
                    >
                      <td>
                        <span className={`status-label ${q.mag >= 5 ? 'is-danger' : q.mag >= 4 ? 'is-warn' : 'is-info'} tabular-nums`}>
                          M {q.mag.toFixed(1)}
                        </span>
                      </td>
                      <td style={{ fontWeight: 600 }}>{q.place}</td>
                      <td style={{ color: 'var(--text-muted)' }}>{q.src}</td>
                      <td style={{ color: 'var(--text-muted)', whiteSpace: 'nowrap' }}>{formatRelativeTime(q.time)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
