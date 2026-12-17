import React, { useMemo, useState } from 'react';
import {
  Activity,
  ChevronDown,
  ChevronUp,
  GripVertical,
  Heart,
  LayoutGrid,
  List,
  MapPin,
  Play,
  Search,
} from 'lucide-react';
import { useApp } from '../../store/AppContext';
import { CAMERA_CATEGORIES, type Camera, type CameraCategory } from '../../store/types';
import {
  computeCategoryCounts,
  computeSourceBreakdown,
  filterAndSortCameras,
  type CameraSortMode,
} from '../../store/selectors';
import { formatCoords, formatNumber, getPrimaryProtocol } from '../../services/format';
import { SplitHeading } from '../../components/SplitHeading';
import { SlidingTabs } from '../../components/SlidingTabs';
import { CameraCard3D } from '../../components/CameraCard3D';

export function CamerasPage() {
  const {
    cameras,
    camerasLoading,
    query,
    favorites,
    toggleFavorite,
    customOrder,
    reorderCameras,
    frozenCards,
    cameraStatuses,
    checkCameraLive,
    openPlayer,
    openDetail,
    focusMapAt,
    reducedMotion,
    pushToast,
  } = useApp();

  const [category, setCategory] = useState<CameraCategory>('Semua');
  const [search, setSearch] = useState(() => query.get('q') || '');
  const [protocol, setProtocol] = useState<'ALL' | 'HLS' | 'MP4' | 'MJPEG' | 'IFRAME' | 'IMAGE'>('ALL');
  const [source, setSource] = useState('ALL');
  const [favoritesOnly, setFavoritesOnly] = useState(false);
  const [sort, setSort] = useState<CameraSortMode>('default');
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');
  const [collapsedAll, setCollapsedAll] = useState(false);
  const [visibleLimit, setVisibleLimit] = useState(24);
  const [dragId, setDragId] = useState<string | null>(null);

  const categoryCounts = useMemo(() => computeCategoryCounts(cameras), [cameras]);
  const topSources = useMemo(() => computeSourceBreakdown(cameras, 15), [cameras]);

  const filtered = useMemo(
    () =>
      filterAndSortCameras(
        cameras,
        { category, search, protocol, source, favoritesOnly, sort },
        favorites,
        customOrder
      ),
    [cameras, category, search, protocol, source, favoritesOnly, sort, favorites, customOrder]
  );

  const visibleCameras = useMemo(() => filtered.slice(0, visibleLimit), [filtered, visibleLimit]);

  const tabOptions = useMemo(
    () =>
      CAMERA_CATEGORIES.map((cat) => ({
        id: cat,
        label: cat,
        count: categoryCounts[cat],
      })),
    [categoryCounts]
  );

  const handleBatchProbe = async () => {
    const sample = visibleCameras.slice(0, 6);
    pushToast(`Memeriksa status live ${sample.length} kamera teratas...`, 'info');
    await Promise.all(sample.map((c) => checkCameraLive(c)));
    pushToast('Pemeriksaan status live selesai', 'ok');
  };

  const handleDrop = (targetId: string) => {
    if (!dragId || dragId === targetId) return;
    reorderCameras(dragId, targetId);
    setDragId(null);
    pushToast('Urutan kartu kamera diperbarui', 'ok');
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <SplitHeading text="Direktori Kamera" reduced={reducedMotion} />
          <p className="page-subtitle">
            Menampilkan {formatNumber(filtered.length)} dari {formatNumber(cameras.length)} kamera · seret kartu untuk mengatur urutan
          </p>
        </div>

        <div className="page-actions">
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={() => setCollapsedAll((v) => !v)}
          >
            {collapsedAll ? <ChevronDown size={14} /> : <ChevronUp size={14} />}
            {collapsedAll ? 'Perluas Kartu' : 'Ringkas Kartu'}
          </button>
          <button type="button" className="btn btn-secondary btn-sm" onClick={handleBatchProbe}>
            <Activity size={14} /> Cek Live 6 Teratas
          </button>
          <div style={{ display: 'inline-flex', border: '1px solid var(--border-subtle)', borderRadius: 'var(--radius-md)', overflow: 'hidden' }}>
            <button
              type="button"
              className={`btn btn-sm ${viewMode === 'grid' ? 'btn-primary' : 'btn-ghost'}`}
              style={{ borderRadius: 0 }}
              onClick={() => setViewMode('grid')}
              aria-label="Tampilan grid kartu 3D"
            >
              <LayoutGrid size={14} />
            </button>
            <button
              type="button"
              className={`btn btn-sm ${viewMode === 'list' ? 'btn-primary' : 'btn-ghost'}`}
              style={{ borderRadius: 0 }}
              onClick={() => setViewMode('list')}
              aria-label="Tampilan daftar tabel"
            >
              <List size={14} />
            </button>
          </div>
        </div>
      </div>

      {/* Category Sliding Tabs */}
      <SlidingTabs
        tabs={tabOptions}
        activeTab={category}
        onChange={(nextCat) => {
          setCategory(nextCat);
          setVisibleLimit(24);
        }}
        reduced={reducedMotion}
        ariaLabel="Filter kategori wilayah kamera"
      />

      {/* Filter Toolbar */}
      <div className="toolbar-row">
        <div className="input-with-icon" style={{ flex: '1 1 240px', maxWidth: 360 }}>
          <Search size={15} />
          <input
            type="search"
            className="input-field"
            placeholder="Cari nama jalan, tol, simpang, kota..."
            aria-label="Cari kamera di direktori"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setVisibleLimit(24);
            }}
          />
        </div>

        <select
          className="select-field"
          aria-label="Filter protokol stream"
          value={protocol}
          onChange={(e) => setProtocol(e.target.value as typeof protocol)}
        >
          <option value="ALL">Semua Protokol</option>
          <option value="HLS">HLS Live</option>
          <option value="MP4">MP4 Stream</option>
          <option value="IFRAME">Portal / Embed</option>
          <option value="MJPEG">MJPEG</option>
          <option value="IMAGE">Snapshot</option>
        </select>

        <select
          className="select-field"
          aria-label="Filter sumber kamera"
          value={source}
          onChange={(e) => setSource(e.target.value)}
        >
          <option value="ALL">Semua Sumber</option>
          {topSources.map((s) => (
            <option key={s.id} value={s.id}>
              {s.label} ({formatNumber(s.value)})
            </option>
          ))}
        </select>

        <select
          className="select-field"
          aria-label="Urutkan kamera"
          value={sort}
          onChange={(e) => setSort(e.target.value as CameraSortMode)}
        >
          <option value="default">Urutan Kustom / Bawaan</option>
          <option value="name-asc">Nama A–Z</option>
          <option value="channels-desc">Saluran Terbanyak</option>
          <option value="favorites-first">Favorit Dahulu</option>
        </select>

        <button
          type="button"
          className={`btn btn-sm ${favoritesOnly ? 'btn-primary' : 'btn-secondary'}`}
          onClick={() => setFavoritesOnly((v) => !v)}
        >
          <Heart size={14} fill={favoritesOnly ? 'currentColor' : 'none'} />
          Favorit ({favorites.size})
        </button>
      </div>

      {/* Results */}
      {camerasLoading ? (
        <div className="camera-grid">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="surface-card">
              <div className="skeleton" style={{ height: 165, marginBottom: 12 }} />
              <div className="skeleton" style={{ height: 18, width: '70%' }} />
            </div>
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <div className="surface-card" style={{ textAlign: 'center', padding: '44px 20px' }}>
          <div style={{ fontWeight: 700, fontSize: '1rem' }}>Tidak ada kamera yang cocok dengan filter</div>
          <p style={{ color: 'var(--text-muted)', fontSize: '0.86rem', marginTop: 6 }}>
            Ubah kata kunci pencarian atau pilih kategori wilayah lain.
          </p>
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            style={{ marginTop: 14 }}
            onClick={() => {
              setCategory('Semua');
              setSearch('');
              setProtocol('ALL');
              setSource('ALL');
              setFavoritesOnly(false);
            }}
          >
            Reset Semua Filter
          </button>
        </div>
      ) : viewMode === 'grid' ? (
        <div className="camera-grid">
          {visibleCameras.map((cam: Camera) => {
            const fav = favorites.has(cam.id);
            const status = cameraStatuses[cam.id];
            return (
              <article
                key={cam.id}
                className="surface-card"
                draggable
                onDragStart={() => setDragId(cam.id)}
                onDragOver={(e) => e.preventDefault()}
                onDrop={() => handleDrop(cam.id)}
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 12,
                  padding: 14,
                  opacity: dragId === cam.id ? 0.65 : 1,
                }}
              >
                {!collapsedAll && (
                  <CameraCard3D
                    camera={cam}
                    compact
                    reduced={reducedMotion}
                    frozen={frozenCards.has(cam.id)}
                    onPlay={openPlayer}
                    onInspect={openDetail}
                  />
                )}

                <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 8 }}>
                  <div style={{ minWidth: 0 }}>
                    <div style={{ fontWeight: 700, fontSize: '0.9rem', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                      {cam.name}
                    </div>
                    <div className="meta-inline" style={{ marginTop: 2 }}>
                      <span>{cam.category}</span>
                      <span>·</span>
                      <span>{getPrimaryProtocol(cam)}</span>
                      {status?.state === 'online' && <span className="status-label is-ok">· Online</span>}
                      {status?.state === 'offline' && <span className="status-label is-warn">· Portal</span>}
                    </div>
                  </div>
                  <span style={{ color: 'var(--text-muted)', cursor: 'grab' }} title="Seret untuk mengurutkan">
                    <GripVertical size={15} />
                  </span>
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                  <button
                    type="button"
                    className="btn btn-primary btn-sm"
                    style={{ flex: 1 }}
                    onClick={() => openPlayer(cam)}
                  >
                    <Play size={13} fill="currentColor" /> Live
                  </button>
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    onClick={() => openDetail(cam)}
                  >
                    Detail
                  </button>
                  <button
                    type="button"
                    className="icon-btn"
                    style={{ width: 32, height: 32 }}
                    onClick={() => focusMapAt(cam.lat, cam.lng, 15, cam.name, cam.id)}
                    aria-label={`Lihat ${cam.name} di peta`}
                  >
                    <MapPin size={14} />
                  </button>
                  <button
                    type="button"
                    className="icon-btn"
                    style={{ width: 32, height: 32, color: fav ? 'var(--accent)' : undefined }}
                    onClick={() => toggleFavorite(cam.id)}
                    aria-label={fav ? `Hapus ${cam.name} dari favorit` : `Simpan ${cam.name} ke favorit`}
                  >
                    <Heart size={14} fill={fav ? 'currentColor' : 'none'} />
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      ) : (
        <div className="surface-card" style={{ padding: 0, overflow: 'hidden' }}>
          <div className="data-table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Nama Kamera</th>
                  <th>Wilayah</th>
                  <th>Sumber</th>
                  <th>Protokol</th>
                  <th>Koordinat</th>
                  <th style={{ textAlign: 'right' }}>Aksi</th>
                </tr>
              </thead>
              <tbody>
                {visibleCameras.map((cam) => {
                  const fav = favorites.has(cam.id);
                  return (
                    <tr key={cam.id}>
                      <td style={{ fontWeight: 700 }}>{cam.name}</td>
                      <td style={{ color: 'var(--text-secondary)' }}>{cam.region || cam.category}</td>
                      <td style={{ color: 'var(--text-muted)' }}>{cam.srcName || cam.src}</td>
                      <td className="mono">{getPrimaryProtocol(cam)}</td>
                      <td className="mono" style={{ color: 'var(--text-muted)', fontSize: '0.78rem' }}>
                        {formatCoords(cam.lat, cam.lng)}
                      </td>
                      <td>
                        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 6 }}>
                          <button type="button" className="btn btn-primary btn-sm" onClick={() => openPlayer(cam)}>
                            Live
                          </button>
                          <button type="button" className="btn btn-secondary btn-sm" onClick={() => openDetail(cam)}>
                            Detail
                          </button>
                          <button
                            type="button"
                            className="icon-btn"
                            style={{ width: 32, height: 32, color: fav ? 'var(--accent)' : undefined }}
                            onClick={() => toggleFavorite(cam.id)}
                            aria-label={`Favorit ${cam.name}`}
                          >
                            <Heart size={14} fill={fav ? 'currentColor' : 'none'} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {visibleLimit < filtered.length && (
        <div style={{ display: 'flex', justifyContent: 'center', marginTop: 22 }}>
          <button
            type="button"
            className="btn btn-secondary"
            onClick={() => setVisibleLimit((n) => n + 30)}
          >
            Tampilkan 30 lagi ({formatNumber(filtered.length - visibleLimit)} tersisa)
          </button>
        </div>
      )}
    </div>
  );
}
