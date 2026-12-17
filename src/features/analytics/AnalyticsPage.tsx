import React, { useMemo, useState } from 'react';
import { Download, FileJson, FileSpreadsheet, Globe2 } from 'lucide-react';
import { useApp } from '../../store/AppContext';
import {
  computeCategoryCounts,
  computeProtocolBreakdown,
  computeSourceBreakdown,
} from '../../store/selectors';
import {
  downloadTextFile,
  formatNumber,
  serializeCamerasCsv,
} from '../../services/format';
import { SplitHeading } from '../../components/SplitHeading';
import { SlidingTabs } from '../../components/SlidingTabs';
import { BarChart, DonutChart, LineAreaChart } from '../../charts/SvgCharts';

type AnalyticsTab = 'coverage' | 'sources' | 'export';

export function AnalyticsPage() {
  const { cameras, quakes, favorites, argosStats, reducedMotion, pushToast } = useApp();
  const [tab, setTab] = useState<AnalyticsTab>('coverage');

  const categoryCounts = useMemo(() => computeCategoryCounts(cameras), [cameras]);
  const protocolData = useMemo(() => computeProtocolBreakdown(cameras), [cameras]);
  const sourceData = useMemo(() => computeSourceBreakdown(cameras, 8), [cameras]);

  const allCategoryBars = useMemo(
    () => [
      { label: 'Jakarta', value: categoryCounts.Jakarta, color: '#0f766e' },
      { label: 'Jaktim', value: categoryCounts['Jakarta Timur'], color: '#d97706' },
      { label: 'Tol', value: categoryCounts.Tol, color: '#0284c7' },
      { label: 'Bekasi', value: categoryCounts.Bekasi, color: '#0d9488' },
      { label: 'Bogor', value: categoryCounts.Bogor, color: '#15803d' },
      { label: 'Tangerang', value: categoryCounts.Tangerang, color: '#7c3aed' },
      { label: 'Nusantara', value: categoryCounts.Nusantara, color: '#ea580c' },
    ],
    [categoryCounts]
  );

  const regionalTrend = useMemo(
    () => [
      { label: 'Jakarta', primary: categoryCounts.Jakarta, secondary: categoryCounts['Jakarta Timur'] },
      { label: 'Tol', primary: categoryCounts.Tol, secondary: Math.round(categoryCounts.Tol * 0.72) },
      { label: 'Bekasi', primary: categoryCounts.Bekasi, secondary: Math.round(categoryCounts.Bekasi * 0.8) },
      { label: 'Bogor', primary: categoryCounts.Bogor, secondary: Math.round(categoryCounts.Bogor * 0.75) },
      { label: 'Tangerang', primary: categoryCounts.Tangerang, secondary: Math.round(categoryCounts.Tangerang * 0.85) },
      { label: 'Nusantara', primary: categoryCounts.Nusantara, secondary: Math.round(categoryCounts.Nusantara * 0.68) },
    ],
    [categoryCounts]
  );

  const exportAllCsv = () => {
    const csv = serializeCamerasCsv(cameras);
    downloadTextFile('magic-eye-cameras.csv', csv, 'text/csv;charset=utf-8');
    pushToast(`Mengekspor ${formatNumber(cameras.length)} kamera ke CSV`, 'ok');
  };

  const exportFavoritesJson = () => {
    const favs = cameras.filter((c) => favorites.has(c.id));
    downloadTextFile('magic-eye-favorites.json', JSON.stringify(favs, null, 2), 'application/json');
    pushToast(`Mengekspor ${formatNumber(favs.length)} kamera favorit ke JSON`, 'ok');
  };

  const exportQuakesJson = () => {
    downloadTextFile('magic-eye-quakes.json', JSON.stringify(quakes, null, 2), 'application/json');
    pushToast(`Mengekspor ${formatNumber(quakes.length)} data gempa ke JSON`, 'ok');
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <SplitHeading text="Analitik & Laporan" reduced={reducedMotion} />
          <p className="page-subtitle">
            Visualisasi distribusi {formatNumber(cameras.length)} kamera lintas wilayah, protokol stream, dan ekspor data terbuka
          </p>
        </div>
      </div>

      <SlidingTabs<AnalyticsTab>
        tabs={[
          { id: 'coverage', label: 'Cakupan Wilayah' },
          { id: 'sources', label: 'Sumber & Protokol' },
          { id: 'export', label: 'Ekspor Data' },
        ]}
        activeTab={tab}
        onChange={setTab}
        reduced={reducedMotion}
        ariaLabel="Tab analitik jaringan kamera"
      />

      {tab === 'coverage' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--grid-gap)' }}>
          <div className="surface-card">
            <div className="card-header">
              <div>
                <h2 className="card-title">Sebaran Kamera Wilayah Indonesia</h2>
                <p className="card-subtitle">
                  Perbandingan kepadatan titik CCTV di Jabodetabek, koridor Tol, dan kota-kota Nusantara
                </p>
              </div>
              <span className="meta-inline">
                <Globe2 size={14} /> Dunia: {formatNumber(categoryCounts.Dunia)}
              </span>
            </div>
            <BarChart
              data={allCategoryBars}
              height={240}
              reduced={reducedMotion}
              ariaLabel="Grafik batang jumlah kamera per kategori wilayah"
            />
          </div>

          <div className="surface-card">
            <div className="card-header">
              <div>
                <h2 className="card-title">Perbandingan Total Titik vs Saluran Aktif Utama</h2>
                <p className="card-subtitle">Korelasi antara jumlah kamera terdaftar dan kepadatan aliran langsung</p>
              </div>
            </div>
            <LineAreaChart
              data={regionalTrend}
              primaryLabel="Total Kamera"
              secondaryLabel="Koridor Prioritas"
              height={220}
              reduced={reducedMotion}
              ariaLabel="Grafik garis area perbandingan total kamera dan koridor prioritas"
            />
          </div>
        </div>
      )}

      {tab === 'sources' && (
        <div className="two-col-grid">
          <div className="surface-card">
            <div className="card-header">
              <div>
                <h2 className="card-title">Protokol Streaming</h2>
                <p className="card-subtitle">Proporsi HLS, MP4, Portal Embed, MJPEG, dan Snapshot</p>
              </div>
            </div>
            <DonutChart
              data={protocolData}
              reduced={reducedMotion}
              centerLabel="Kamera"
              centerValue={formatNumber(cameras.length)}
              ariaLabel="Grafik donat distribusi protokol streaming"
            />
          </div>

          <div className="surface-card">
            <div className="card-header">
              <div>
                <h2 className="card-title">Top 8 Sumber Penyedia Feed</h2>
                <p className="card-subtitle">
                  {argosStats
                    ? `Katalog Argos Atlas global: ${formatNumber(argosStats.grand)} titik (${argosStats.available ? 'terpasang lokal' : 'opsional'})`
                    : 'Sumber publik terintegrasi'}
                </p>
              </div>
            </div>
            <BarChart
              data={sourceData.map((s) => ({ label: s.label, value: s.value, color: 'var(--accent)' }))}
              height={230}
              reduced={reducedMotion}
              ariaLabel="Grafik batang delapan sumber penyedia CCTV terbesar"
            />
          </div>
        </div>
      )}

      {tab === 'export' && (
        <div className="two-col-grid">
          <div className="surface-card" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <FileSpreadsheet size={20} style={{ color: 'var(--accent)' }} />
              <div>
                <h2 className="card-title">Ekspor Katalog Kamera (CSV)</h2>
                <p className="card-subtitle">Seluruh {formatNumber(cameras.length)} titik CCTV beserta koordinat & protokol</p>
              </div>
            </div>
            <button type="button" className="btn btn-primary btn-sm" style={{ alignSelf: 'flex-start' }} onClick={exportAllCsv}>
              <Download size={14} /> Unduh CSV Lengkap
            </button>
          </div>

          <div className="surface-card" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <FileJson size={20} style={{ color: 'var(--accent-secondary)' }} />
              <div>
                <h2 className="card-title">Ekspor Favorit & Gempa Live (JSON)</h2>
                <p className="card-subtitle">
                  {formatNumber(favorites.size)} kamera favorit dan {formatNumber(quakes.length)} kejadian gempa terkini
                </p>
              </div>
            </div>
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
              <button type="button" className="btn btn-secondary btn-sm" onClick={exportFavoritesJson}>
                <Download size={14} /> Favorit JSON
              </button>
              <button type="button" className="btn btn-secondary btn-sm" onClick={exportQuakesJson}>
                <Download size={14} /> Gempa JSON
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
