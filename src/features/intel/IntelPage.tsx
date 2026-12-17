import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  Bus,
  Cable,
  ExternalLink,
  Flame,
  Leaf,
  MapPin,
  Radio,
  RefreshCw,
  Rocket,
  Search,
  Send,
  ShieldAlert,
  Sun,
  Tv,
  Volume2,
  VolumeX,
  Wind,
} from 'lucide-react';
import { useApp } from '../../store/AppContext';
import {
  fetchAirQuality,
  fetchConflictZones,
  fetchFires,
  fetchGlobalAlerts,
  fetchHotspots,
  fetchMilFlights,
  fetchRocketLaunches,
  fetchSpaceWeather,
  fetchSubseaCables,
  fetchTelegramOsint,
  fetchTjHalteArrivals,
  fetchTjStatic,
  fetchWildlife,
  fetchWorldRadio,
  searchTjGeo,
  type AirQualityPoint,
  type ConflictZoneItem,
  type GlobalAlertItem,
  type MilFlightItem,
  type RadioStationItem,
  type RocketLaunchItem,
  type SpaceWeatherResponse,
  type SubseaCableData,
  type TelegramPostItem,
  type WildlifeItem,
} from '../../services/api';
import { classifyAqi } from '../../services/spatial';
import type { FirePoint, HotspotData } from '../../store/types';
import { formatCoords, formatNumber, formatRelativeTime } from '../../services/format';
import { SplitHeading } from '../../components/SplitHeading';
import { SlidingTabs } from '../../components/SlidingTabs';
import { BarChart } from '../../charts/SvgCharts';

type IntelTab = 'earth' | 'sky' | 'osint' | 'env' | 'media' | 'transit';

export function IntelPage() {
  const { quakes, tjBuses, newsStreams, focusMapAt, setLayerEnabled, reducedMotion, pushToast } = useApp();

  const [tab, setTab] = useState<IntelTab>('earth');
  const [fires, setFires] = useState<FirePoint[]>([]);
  const [hotspots, setHotspots] = useState<HotspotData | null>(null);
  const [rockets, setRockets] = useState<RocketLaunchItem[]>([]);
  const [milFlights, setMilFlights] = useState<MilFlightItem[]>([]);
  const [spaceWeather, setSpaceWeather] = useState<SpaceWeatherResponse | null>(null);
  const [conflictZones, setConflictZones] = useState<ConflictZoneItem[]>([]);
  const [telegramPosts, setTelegramPosts] = useState<TelegramPostItem[]>([]);
  const [tgChannelFilter, setTgChannelFilter] = useState<string>('ALL');
  const [aqiPoints, setAqiPoints] = useState<AirQualityPoint[]>([]);
  const [wildlife, setWildlife] = useState<WildlifeItem[]>([]);
  const [globalAlerts, setGlobalAlerts] = useState<GlobalAlertItem[]>([]);
  const [cablesData, setCablesData] = useState<SubseaCableData | null>(null);
  const [radios, setRadios] = useState<RadioStationItem[]>([]);
  const [playingRadio, setPlayingRadio] = useState<RadioStationItem | null>(null);
  const [tjStops, setTjStops] = useState<Array<{ id: string; name: string; lat: number; lng: number }>>([]);
  const [halteQuery, setHalteQuery] = useState('');
  const [selectedHalte, setSelectedHalte] = useState<{
    id: string;
    name: string;
    arrivals?: Array<{ route?: string; headsign?: string; etaMin?: number }>;
    error?: string;
  } | null>(null);
  const [geoQuery, setGeoQuery] = useState('');
  const [geoResults, setGeoResults] = useState<Array<{ name: string; lat: number; lng: number; type: string }>>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const ac = new AbortController();
    setLoading(true);
    if (tab === 'earth') {
      Promise.allSettled([fetchFires(ac.signal), fetchHotspots(ac.signal)]).then(([fRes, hRes]) => {
        if (fRes.status === 'fulfilled') setFires(fRes.value);
        if (hRes.status === 'fulfilled') setHotspots(hRes.value);
        setLoading(false);
      });
    } else if (tab === 'sky') {
      Promise.allSettled([
        fetchRocketLaunches(ac.signal),
        fetchMilFlights(ac.signal),
        fetchSpaceWeather(ac.signal),
      ]).then(([rRes, mRes, sRes]) => {
        if (rRes.status === 'fulfilled') setRockets(rRes.value);
        if (mRes.status === 'fulfilled') setMilFlights(mRes.value);
        if (sRes.status === 'fulfilled') setSpaceWeather(sRes.value);
        setLoading(false);
      });
    } else if (tab === 'osint') {
      Promise.allSettled([fetchConflictZones(ac.signal), fetchTelegramOsint(ac.signal)]).then(([cRes, tRes]) => {
        if (cRes.status === 'fulfilled') setConflictZones(cRes.value.zones || []);
        if (tRes.status === 'fulfilled') setTelegramPosts(tRes.value.posts || []);
        setLoading(false);
      });
    } else if (tab === 'env') {
      Promise.allSettled([
        fetchAirQuality({ s: -6.5, w: 106.5, n: -6.0, e: 107.2 }, ac.signal),
        fetchWildlife(-6.2297, 106.8295, 55, ac.signal),
        fetchGlobalAlerts(ac.signal),
        fetchSubseaCables(ac.signal),
      ]).then(([aRes, wRes, gRes, cRes]) => {
        if (aRes.status === 'fulfilled') setAqiPoints(aRes.value);
        if (wRes.status === 'fulfilled') setWildlife(wRes.value);
        if (gRes.status === 'fulfilled') setGlobalAlerts(gRes.value.alerts || []);
        if (cRes.status === 'fulfilled') setCablesData(cRes.value);
        setLoading(false);
      });
    } else if (tab === 'media') {
      fetchWorldRadio(ac.signal)
        .then(setRadios)
        .catch(() => {})
        .finally(() => setLoading(false));
    } else if (tab === 'transit') {
      fetchTjStatic(ac.signal)
        .then((d) => setTjStops(d.stops || []))
        .catch(() => {})
        .finally(() => setLoading(false));
    }
    return () => ac.abort();
  }, [tab]);

  const kpBars = useMemo(() => {
    return (spaceWeather?.series || []).slice(-10).map((pt) => {
      const day = pt.time.slice(8, 10);
      const hm = pt.time.slice(11, 16) || pt.time.slice(-5);
      return {
        label: day ? `${day}/${hm}` : hm,
        value: pt.kp,
        color: pt.kp >= 5 ? '#dc2626' : pt.kp >= 4 ? '#d97706' : '#0f766e',
      };
    });
  }, [spaceWeather]);

  const tgChannels = useMemo(
    () => Array.from(new Set(telegramPosts.map((p) => p.channel))),
    [telegramPosts]
  );

  const filteredTelegram = useMemo(
    () => (tgChannelFilter === 'ALL' ? telegramPosts : telegramPosts.filter((p) => p.channel === tgChannelFilter)),
    [telegramPosts, tgChannelFilter]
  );

  const hotspotBars = useMemo(() => {
    const byProv = hotspots?.byProv || {};
    return Object.entries(byProv)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 7)
      .map(([label, value]) => ({ label, value, color: '#ea580c' }));
  }, [hotspots]);

  const filteredStops = useMemo(() => {
    const q = halteQuery.trim().toLowerCase();
    if (!q) return tjStops.slice(0, 12);
    return tjStops.filter((s) => s.name.toLowerCase().includes(q)).slice(0, 16);
  }, [tjStops, halteQuery]);

  const handleCheckHalte = async (stop: { id: string; name: string }) => {
    setSelectedHalte({ id: stop.id, name: stop.name });
    try {
      const data = await fetchTjHalteArrivals(stop.id);
      setSelectedHalte({ id: stop.id, name: stop.name, arrivals: data.arrivals, error: data.error });
    } catch {
      setSelectedHalte({ id: stop.id, name: stop.name, error: 'Gagal memuat estimasi kedatangan bus' });
    }
  };

  const handleGeoSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (geoQuery.trim().length < 3) {
      pushToast('Ketik minimal 3 huruf nama lokasi', 'warn');
      return;
    }
    const res = await searchTjGeo(geoQuery);
    setGeoResults(res);
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <SplitHeading text="Feed Intel & Pemantauan" reduced={reducedMotion} />
          <p className="page-subtitle">
            Data real-time gempa BMKG/USGS, pesawat militer ADS-B, kualitas udara AQI, kabel bawah laut, titik api, berita & TransJakarta
          </p>
        </div>
        <div className="page-actions">
          <button
            type="button"
            className="btn btn-primary btn-sm"
            onClick={() => {
              setLayerEnabled('quakes', true);
              focusMapAt(-2.5, 118.0, 5, 'Cakupan Intel Nusantara');
            }}
          >
            <MapPin size={14} /> Buka Peta Intel
          </button>
        </div>
      </div>

      <SlidingTabs<IntelTab>
        tabs={[
          { id: 'earth', label: 'Gempa & Titik Api', count: quakes.length },
          { id: 'sky', label: 'Udara, Roket & Antariksa', count: milFlights.length || rockets.length || undefined },
          { id: 'osint', label: 'Konflik & Telegram OSINT', count: conflictZones.length || 15 },
          { id: 'env', label: 'Lingkungan, Kabel & Alert', count: globalAlerts.length || undefined },
          { id: 'media', label: 'Berita & Radio Dunia', count: newsStreams.length },
          { id: 'transit', label: 'TransJakarta Live', count: tjBuses.length },
        ]}
        activeTab={tab}
        onChange={setTab}
        reduced={reducedMotion}
        ariaLabel="Kategori feed intel"
      />

      {tab === 'earth' && (
        <div className="two-col-grid">
          <div className="surface-card">
            <div className="card-header">
              <div>
                <h2 className="card-title">Gempa Terkini (BMKG & USGS)</h2>
                <p className="card-subtitle">Disinkronkan otomatis lewat SSE · klik baris untuk melompat ke peta</p>
              </div>
              <span className="mono" style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                {quakes.length} kejadian
              </span>
            </div>

            {quakes.length === 0 ? (
              <div style={{ padding: '24px 0', color: 'var(--text-muted)' }}>Menunggu data gempa dari server...</div>
            ) : (
              <div className="data-table-wrap">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Mag</th>
                      <th>Lokasi</th>
                      <th>Kedalaman</th>
                      <th>Waktu</th>
                    </tr>
                  </thead>
                  <tbody>
                    {quakes.slice(0, 15).map((q) => (
                      <tr
                        key={q.id}
                        style={{ cursor: 'pointer' }}
                        onClick={() => {
                          setLayerEnabled('quakes', true);
                          focusMapAt(q.lat, q.lng, 8, `Gempa M ${q.mag.toFixed(1)} · ${q.place}`);
                        }}
                      >
                        <td>
                          <span className={`status-label ${q.mag >= 5 ? 'is-danger' : q.mag >= 4 ? 'is-warn' : 'is-info'} tabular-nums`}>
                            M {q.mag.toFixed(1)}
                          </span>
                        </td>
                        <td>
                          <div style={{ fontWeight: 600 }}>{q.place}</div>
                          <div style={{ fontSize: '0.74rem', color: 'var(--text-muted)' }}>{q.src}</div>
                        </td>
                        <td className="tabular-nums">{q.depth ? `${q.depth} km` : '—'}</td>
                        <td style={{ color: 'var(--text-muted)', whiteSpace: 'nowrap' }}>{formatRelativeTime(q.time)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--grid-gap)' }}>
            <div className="surface-card">
              <div className="card-header">
                <div>
                  <h2 className="card-title">Hotspot Karhutla (FIRMS & SiPongi KLHK)</h2>
                  <p className="card-subtitle">
                    NASA FIRMS 24 jam: {formatNumber(fires.length)} titik · SiPongi: {formatNumber(hotspots?.count || 0)} titik
                  </p>
                </div>
                <Flame size={18} style={{ color: 'var(--accent-secondary)' }} />
              </div>

              {hotspotBars.length > 0 ? (
                <BarChart
                  data={hotspotBars}
                  height={200}
                  reduced={reducedMotion}
                  ariaLabel="Grafik batang sebaran titik api per provinsi"
                />
              ) : (
                <div style={{ fontSize: '0.84rem', color: 'var(--text-muted)', padding: '16px 0' }}>
                  {hotspots?.error || (loading ? 'Memuat sebaran hotspot provinsi...' : 'Belum ada titik panas provinsi yang terlaporkan saat ini.')}
                </div>
              )}

              <div style={{ display: 'flex', gap: 8, marginTop: 12 }}>
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={() => {
                    setLayerEnabled('fires', true);
                    focusMapAt(-1.5, 113.5, 5, 'Sebaran Titik Api FIRMS');
                  }}
                >
                  Tampilkan FIRMS di Peta
                </button>
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={() => {
                    setLayerEnabled('hotspots', true);
                    focusMapAt(-1.5, 113.5, 5, 'Sebaran SiPongi KLHK');
                  }}
                >
                  Tampilkan SiPongi
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {tab === 'sky' && (
        <div className="two-col-grid">
          <div className="surface-card">
            <div className="card-header">
              <div>
                <h2 className="card-title">Pesawat Militer Global Live (ADS-B.lol)</h2>
                <p className="card-subtitle">
                  Transponder militer aktif saat ini: {formatNumber(milFlights.length)} pesawat · klik untuk fokus ke peta
                </p>
              </div>
              <ShieldAlert size={18} style={{ color: 'var(--status-danger)' }} />
            </div>

            {loading && milFlights.length === 0 ? (
              <div className="skeleton" style={{ height: 180 }} />
            ) : milFlights.length === 0 ? (
              <div style={{ padding: '20px 0', color: 'var(--text-muted)' }}>
                Data pesawat militer belum tersedia dari ADS-B.lol.
              </div>
            ) : (
              <div className="data-table-wrap">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Callsign</th>
                      <th>Tipe</th>
                      <th>Alt</th>
                      <th>Kecepatan</th>
                      <th style={{ textAlign: 'right' }}>Peta</th>
                    </tr>
                  </thead>
                  <tbody>
                    {milFlights.slice(0, 15).map((f) => (
                      <tr key={f.hex}>
                        <td style={{ fontWeight: 700 }} className="mono">
                          {(f.flight || f.r || f.hex).trim()}
                        </td>
                        <td style={{ color: 'var(--text-secondary)' }}>{f.t || f.desc || 'MIL'}</td>
                        <td className="mono tabular-nums">{f.alt_baro ?? '—'} ft</td>
                        <td className="mono tabular-nums">{f.gs != null ? `${f.gs} kt` : '—'}</td>
                        <td style={{ textAlign: 'right' }}>
                          <button
                            type="button"
                            className="btn btn-sm btn-secondary"
                            onClick={() => {
                              setLayerEnabled('milFlights', true);
                              focusMapAt(f.lat, f.lon, 7, `MIL ${(f.flight || f.hex).trim()}`);
                            }}
                          >
                            <MapPin size={13} /> Lacak
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          <div className="surface-card">
            <div className="card-header">
              <div>
                <h2 className="card-title">Jadwal Peluncuran Roket Mendatang</h2>
                <p className="card-subtitle">Sumber Launch Library 2 · klik tombol peta untuk melihat lokasi pad</p>
              </div>
              <Rocket size={18} style={{ color: 'var(--accent)' }} />
            </div>

            {loading && rockets.length === 0 ? (
              <div className="skeleton" style={{ height: 180 }} />
            ) : rockets.length === 0 ? (
              <div style={{ padding: '24px 0', color: 'var(--text-muted)' }}>
                Jadwal peluncuran sedang tidak tersedia dari API eksternal.
              </div>
            ) : (
              <div className="data-table-wrap">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Misi</th>
                      <th>Penyedia</th>
                      <th>Jadwal</th>
                      <th style={{ textAlign: 'right' }}>Peta</th>
                    </tr>
                  </thead>
                  <tbody>
                    {rockets.map((r) => (
                      <tr key={r.id}>
                        <td style={{ fontWeight: 700 }}>{r.name}</td>
                        <td style={{ color: 'var(--text-secondary)' }}>{r.provider}</td>
                        <td className="mono" style={{ fontSize: '0.76rem' }}>
                          {new Date(r.net).toLocaleString('id-ID')}
                        </td>
                        <td style={{ textAlign: 'right' }}>
                          <button
                            type="button"
                            className="btn btn-sm btn-secondary"
                            onClick={() => {
                              setLayerEnabled('rockets', true);
                              focusMapAt(r.lat, r.lng, 8, r.name);
                            }}
                          >
                            <MapPin size={13} /> Lokasi
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          <div className="surface-card" style={{ gridColumn: '1 / -1' }}>
            <div className="card-header">
              <div>
                <h2 className="card-title">Cuaca Antariksa — NOAA SWPC Planetary Kp-Index</h2>
                <p className="card-subtitle">
                  Pemantauan badai geomagnetik untuk kestabilan GPS, satelit orbit & komunikasi radio HF
                </p>
              </div>
              <div style={{ display: 'inline-flex', alignItems: 'center', gap: 10 }}>
                {spaceWeather && (
                  <span className={`status-label is-${spaceWeather.tone}`}>
                    <Sun size={14} /> {spaceWeather.scale} · Kp {spaceWeather.latestKp.toFixed(1)} · {spaceWeather.status}
                  </span>
                )}
              </div>
            </div>
            {kpBars.length > 0 ? (
              <BarChart
                data={kpBars}
                height={180}
                reduced={reducedMotion}
                ariaLabel="Grafik NOAA SWPC Planetary Kp-Index"
              />
            ) : (
              <div style={{ color: 'var(--text-muted)', fontSize: '0.84rem', padding: '12px 0' }}>
                {loading ? 'Memuat telemetri NOAA SWPC...' : 'Data NOAA SWPC belum tersedia.'}
              </div>
            )}
          </div>
        </div>
      )}

      {tab === 'osint' && (
        <div className="two-col-grid">
          <div className="surface-card">
            <div className="card-header">
              <div>
                <h2 className="card-title">15 Zona Konflik & Ketegangan Global (OSIRIS)</h2>
                <p className="card-subtitle">
                  Zona terkurasi yang dipadukan otomatis dengan headline live BBC World & Al Jazeera
                </p>
              </div>
              <ShieldAlert size={18} style={{ color: 'var(--status-danger)' }} />
            </div>

            {loading && conflictZones.length === 0 ? (
              <div className="skeleton" style={{ height: 220 }} />
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8, maxHeight: 560, overflowY: 'auto' }}>
                {conflictZones.map((z) => {
                  const sevClass = z.severity === 'active' ? 'is-danger' : z.severity === 'high' ? 'is-warn' : 'is-info';
                  return (
                    <div
                      key={z.id}
                      style={{
                        padding: '10px 12px',
                        borderRadius: 'var(--radius-sm)',
                        background: 'var(--bg-surface-alt)',
                        border: '1px solid var(--border-subtle)',
                        display: 'flex',
                        flexDirection: 'column',
                        gap: 6,
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
                        <div>
                          <div style={{ fontWeight: 700, fontSize: '0.88rem' }}>{z.name}</div>
                          <span className={`status-label ${sevClass}`}>{z.label}</span>
                        </div>
                        <button
                          type="button"
                          className="btn btn-sm btn-secondary"
                          onClick={() => {
                            setLayerEnabled('conflictZones', true);
                            focusMapAt(z.lat, z.lng, 6, z.name);
                          }}
                        >
                          <MapPin size={12} /> Peta
                        </button>
                      </div>
                      {z.headlines.length > 0 && (
                        <div style={{ display: 'flex', flexDirection: 'column', gap: 4, borderTop: '1px solid var(--border-subtle)', paddingTop: 6 }}>
                          {z.headlines.slice(0, 2).map((h, idx) => (
                            <div key={idx} style={{ fontSize: '0.78rem', display: 'flex', justifyContent: 'space-between', gap: 8 }}>
                              <span>
                                <strong>{h.outlet}:</strong> {h.title}
                              </span>
                              {h.url && (
                                <a href={h.url} target="_blank" rel="noopener noreferrer" style={{ color: 'var(--accent)', flexShrink: 0 }}>
                                  <ExternalLink size={12} />
                                </a>
                              )}
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          <div className="surface-card">
            <div className="card-header">
              <div>
                <h2 className="card-title">Telegram Public OSINT Feed ({filteredTelegram.length})</h2>
                <p className="card-subtitle">
                  Postingan kanal publik tergeolokasi otomatis · klik Peta untuk melompat ke lokasi laporan
                </p>
              </div>
              <Send size={18} style={{ color: 'var(--accent)' }} />
            </div>

            {tgChannels.length > 0 && (
              <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginBottom: 12 }}>
                <button
                  type="button"
                  className={`btn btn-sm ${tgChannelFilter === 'ALL' ? 'btn-primary' : 'btn-secondary'}`}
                  onClick={() => setTgChannelFilter('ALL')}
                >
                  Semua ({telegramPosts.length})
                </button>
                {tgChannels.map((ch) => (
                  <button
                    key={ch}
                    type="button"
                    className={`btn btn-sm ${tgChannelFilter === ch ? 'btn-primary' : 'btn-secondary'}`}
                    onClick={() => setTgChannelFilter(ch)}
                  >
                    {ch}
                  </button>
                ))}
              </div>
            )}

            {loading && telegramPosts.length === 0 ? (
              <div className="skeleton" style={{ height: 220 }} />
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8, maxHeight: 520, overflowY: 'auto' }}>
                {filteredTelegram.map((p) => (
                  <div
                    key={p.id}
                    style={{
                      padding: '10px 12px',
                      borderRadius: 'var(--radius-sm)',
                      background: 'var(--bg-surface-alt)',
                      border: '1px solid var(--border-subtle)',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: 6,
                    }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                      <div style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
                        <span className="mono" style={{ fontWeight: 700, fontSize: '0.78rem', color: 'var(--accent)' }}>
                          {p.channel}
                        </span>
                        {p.place && (
                          <span className="status-label is-info">{p.place}</span>
                        )}
                      </div>
                      <span className="mono" style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>
                        {p.time ? formatRelativeTime(Date.parse(p.time)) : ''}
                      </span>
                    </div>
                    <div style={{ fontSize: '0.82rem', lineHeight: 1.48 }}>{p.text}</div>
                    <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 6 }}>
                      {Number.isFinite(p.lat) && Number.isFinite(p.lng) && (
                        <button
                          type="button"
                          className="btn btn-sm btn-secondary"
                          onClick={() => {
                            setLayerEnabled('telegramOsint', true);
                            focusMapAt(p.lat as number, p.lng as number, 7, `${p.channel} · ${p.place || 'OSINT'}`);
                          }}
                        >
                          <MapPin size={12} /> Fokus Peta
                        </button>
                      )}
                      {/^https?:\/\//i.test(p.url) && (
                        <a href={p.url} target="_blank" rel="noopener noreferrer" className="btn btn-sm btn-ghost">
                          Telegram <ExternalLink size={12} />
                        </a>
                      )}
                    </div>
                  </div>
                ))}
                {!loading && filteredTelegram.length === 0 && (
                  <div style={{ color: 'var(--text-muted)', fontSize: '0.84rem', padding: '14px 0' }}>
                    Belum ada kiriman publik yang termuat dari kanal Telegram saat ini.
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      )}

      {tab === 'env' && (
        <div className="two-col-grid">
          <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--grid-gap)' }}>
            <div className="surface-card">
              <div className="card-header">
                <div>
                  <h2 className="card-title">Kualitas Udara Jabodetabek (US AQI & PM2.5)</h2>
                  <p className="card-subtitle">Grid pemantauan langsung dari Open-Meteo Air Quality</p>
                </div>
                <Wind size={18} style={{ color: 'var(--accent)' }} />
              </div>

              {loading && aqiPoints.length === 0 ? (
                <div className="skeleton" style={{ height: 140 }} />
              ) : (
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: 8 }}>
                  {aqiPoints.slice(0, 8).map((pt) => {
                    const cls = classifyAqi(pt.usAqi);
                    return (
                      <button
                        key={pt.id}
                        type="button"
                        onClick={() => {
                          setLayerEnabled('airQuality', true);
                          focusMapAt(pt.lat, pt.lng, 11, `AQI ${pt.usAqi} (${cls.label})`);
                        }}
                        style={{
                          textAlign: 'left',
                          padding: '10px 12px',
                          borderRadius: 'var(--radius-sm)',
                          background: 'var(--bg-surface-alt)',
                          border: '1px solid var(--border-subtle)',
                        }}
                      >
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                          <span className="mono tabular-nums" style={{ fontWeight: 800, fontSize: '1rem' }}>
                            AQI {pt.usAqi}
                          </span>
                          <span className={`status-label is-${cls.tone}`}>{cls.label}</span>
                        </div>
                        <div className="mono" style={{ fontSize: '0.72rem', color: 'var(--text-muted)', marginTop: 4 }}>
                          PM2.5 {pt.pm25.toFixed(1)} · PM10 {pt.pm10.toFixed(1)} µg/m³
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            <div className="surface-card">
              <div className="card-header">
                <div>
                  <h2 className="card-title">Koridor Kabel Bawah Laut ({cablesData?.cables.length || 0})</h2>
                  <p className="card-subtitle">Infrastruktur fiber optik subsea Nusantara & global</p>
                </div>
                <Cable size={18} style={{ color: 'var(--accent)' }} />
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                {(cablesData?.cables || []).slice(0, 8).map((cb) => (
                  <div
                    key={cb.id}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: 10,
                      padding: '8px 10px',
                      borderRadius: 'var(--radius-sm)',
                      border: '1px solid var(--border-subtle)',
                      background: 'var(--bg-surface-alt)',
                    }}
                  >
                    <div style={{ minWidth: 0 }}>
                      <div style={{ fontWeight: 700, fontSize: '0.84rem' }}>{cb.name}</div>
                      <div style={{ fontSize: '0.73rem', color: 'var(--text-muted)' }}>
                        {cb.capacityTbps} Tbps · {formatNumber(cb.lengthKm)} km · {cb.landings.slice(0, 3).join(', ')}
                      </div>
                    </div>
                    <button
                      type="button"
                      className="btn btn-sm btn-secondary"
                      onClick={() => {
                        setLayerEnabled('cables', true);
                        const pt = cb.coords[0];
                        if (pt) focusMapAt(pt[0], pt[1], 5, cb.name);
                      }}
                    >
                      Peta
                    </button>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--grid-gap)' }}>
            <div className="surface-card">
              <div className="card-header">
                <div>
                  <h2 className="card-title">Alert Global & Watchpoint Strategis</h2>
                  <p className="card-subtitle">NASA EONET + pemantauan chokepoint maritim & World News</p>
                </div>
                <AlertTriangle size={18} style={{ color: 'var(--status-warn)' }} />
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: 6, maxHeight: 280, overflowY: 'auto' }}>
                {globalAlerts.slice(0, 12).map((a) => (
                  <button
                    key={a.id}
                    type="button"
                    onClick={() => {
                      setLayerEnabled('gdelt', true);
                      focusMapAt(a.lat, a.lng, 6, a.title);
                    }}
                    style={{
                      textAlign: 'left',
                      padding: '8px 10px',
                      borderRadius: 'var(--radius-sm)',
                      border: '1px solid var(--border-subtle)',
                      background: 'var(--bg-surface-alt)',
                    }}
                  >
                    <div style={{ fontWeight: 700, fontSize: '0.82rem' }}>{a.title}</div>
                    <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)', marginTop: 2 }}>
                      <span className={`status-label is-${a.severity}`}>{a.category}</span> · {a.source}
                    </div>
                  </button>
                ))}
              </div>
            </div>

            <div className="surface-card">
              <div className="card-header">
                <div>
                  <h2 className="card-title">Observasi Satwa Liar (iNaturalist)</h2>
                  <p className="card-subtitle">Temuan keanekaragaman hayati terbaru sekitar Jakarta</p>
                </div>
                <Leaf size={18} style={{ color: 'var(--status-ok)' }} />
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: 6, maxHeight: 260, overflowY: 'auto' }}>
                {wildlife.slice(0, 10).map((w) => (
                  <button
                    key={w.id}
                    type="button"
                    onClick={() => {
                      setLayerEnabled('wildlife', true);
                      focusMapAt(w.lat, w.lng, 13, w.species);
                    }}
                    style={{
                      textAlign: 'left',
                      display: 'flex',
                      alignItems: 'center',
                      gap: 10,
                      padding: '8px 10px',
                      borderRadius: 'var(--radius-sm)',
                      border: '1px solid var(--border-subtle)',
                      background: 'var(--bg-surface-alt)',
                    }}
                  >
                    {w.photo && (
                      <img
                        src={w.photo}
                        alt={w.species}
                        style={{ width: 40, height: 40, borderRadius: 6, objectFit: 'cover', flexShrink: 0 }}
                      />
                    )}
                    <div style={{ minWidth: 0 }}>
                      <div style={{ fontWeight: 700, fontSize: '0.82rem' }}>{w.species}</div>
                      <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>
                        {w.scientificName || w.iconicTaxon} · {w.place}
                      </div>
                    </div>
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {tab === 'media' && (
        <div className="two-col-grid">
          <div className="surface-card">
            <div className="card-header">
              <div>
                <h2 className="card-title">Siaran Berita Dunia ({newsStreams.length} Kanal)</h2>
                <p className="card-subtitle">Lokasi studio & jaringan berita internasional</p>
              </div>
              <Tv size={18} style={{ color: 'var(--accent)' }} />
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {newsStreams.map((n, idx) => (
                <div
                  key={`${n.name}-${idx}`}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: 10,
                    padding: '10px 12px',
                    borderRadius: 'var(--radius-sm)',
                    border: '1px solid var(--border-subtle)',
                    background: 'var(--bg-surface-alt)',
                  }}
                >
                  <div>
                    <div style={{ fontWeight: 700, fontSize: '0.88rem' }}>{n.name}</div>
                    <div style={{ fontSize: '0.76rem', color: 'var(--text-muted)' }}>
                      {n.city || n.country || 'Internasional'} · {formatCoords(n.lat, n.lng)}
                    </div>
                  </div>
                  <div style={{ display: 'flex', gap: 6 }}>
                    <button
                      type="button"
                      className="btn btn-sm btn-secondary"
                      onClick={() => {
                        setLayerEnabled('news', true);
                        focusMapAt(n.lat, n.lng, 7, n.name);
                      }}
                    >
                      Peta
                    </button>
                    {n.ytId && (
                      <a
                        href={`https://www.youtube.com/watch?v=${n.ytId}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="btn btn-sm btn-primary"
                      >
                        Tonton
                      </a>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="surface-card">
            <div className="card-header">
              <div>
                <h2 className="card-title">Radio Dunia Live</h2>
                <p className="card-subtitle">Pemutar audio langsung dari Radio Browser</p>
              </div>
              <Radio size={18} style={{ color: 'var(--accent)' }} />
            </div>

            {playingRadio && (
              <div
                style={{
                  padding: 12,
                  borderRadius: 'var(--radius-md)',
                  background: 'var(--accent-soft)',
                  border: '1px solid var(--border-accent)',
                  marginBottom: 12,
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 8,
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                  <span style={{ fontWeight: 700, fontSize: '0.86rem', display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                    <Volume2 size={15} /> {playingRadio.name} ({playingRadio.country})
                  </span>
                  <button type="button" className="btn btn-sm btn-ghost" onClick={() => setPlayingRadio(null)}>
                    <VolumeX size={14} /> Stop
                  </button>
                </div>
                <audio src={playingRadio.url} autoPlay controls style={{ width: '100%', height: 34 }} />
              </div>
            )}

            <div style={{ display: 'flex', flexDirection: 'column', gap: 6, maxHeight: 420, overflowY: 'auto' }}>
              {radios.slice(0, 24).map((st) => (
                <div
                  key={st.id}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: 8,
                    padding: '8px 10px',
                    borderRadius: 'var(--radius-sm)',
                    border: '1px solid var(--border-subtle)',
                  }}
                >
                  <div style={{ minWidth: 0 }}>
                    <div style={{ fontWeight: 600, fontSize: '0.84rem', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                      {st.name}
                    </div>
                    <div style={{ fontSize: '0.73rem', color: 'var(--text-muted)' }}>{st.country}</div>
                  </div>
                  <button
                    type="button"
                    className={`btn btn-sm ${playingRadio?.id === st.id ? 'btn-primary' : 'btn-secondary'}`}
                    onClick={() => setPlayingRadio(st)}
                  >
                    Putar
                  </button>
                </div>
              ))}
              {!loading && radios.length === 0 && (
                <div style={{ color: 'var(--text-muted)', fontSize: '0.84rem' }}>
                  Daftar stasiun radio belum termuat.
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {tab === 'transit' && (
        <div className="two-col-grid">
          <div className="surface-card">
            <div className="card-header">
              <div>
                <h2 className="card-title">Pencarian Halte & Kedatangan TransJakarta</h2>
                <p className="card-subtitle">Armada aktif di SSE saat ini: {formatNumber(tjBuses.length)} bus</p>
              </div>
              <Bus size={18} style={{ color: 'var(--accent)' }} />
            </div>

            <div className="input-with-icon" style={{ marginBottom: 12 }}>
              <Search size={15} />
              <input
                type="search"
                className="input-field"
                placeholder="Cari nama halte TransJakarta..."
                aria-label="Cari halte TransJakarta"
                value={halteQuery}
                onChange={(e) => setHalteQuery(e.target.value)}
              />
            </div>

            {selectedHalte && (
              <div
                style={{
                  padding: 12,
                  borderRadius: 'var(--radius-md)',
                  background: 'var(--bg-surface-alt)',
                  border: '1px solid var(--border-accent)',
                  marginBottom: 12,
                }}
              >
                <div style={{ fontWeight: 700, fontSize: '0.88rem', marginBottom: 4 }}>
                  Halte {selectedHalte.name}
                </div>
                {selectedHalte.error ? (
                  <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>{selectedHalte.error}</div>
                ) : selectedHalte.arrivals && selectedHalte.arrivals.length > 0 ? (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                    {selectedHalte.arrivals.slice(0, 6).map((a, i) => (
                      <div key={i} style={{ fontSize: '0.82rem', display: 'flex', justifyContent: 'space-between' }}>
                        <span>
                          <strong>{a.route || 'TJ'}</strong> · {a.headsign || 'Menuju halte'}
                        </span>
                        <span className="mono">{a.etaMin != null ? `${a.etaMin} mnt` : 'Tiba'}</span>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                    Belum ada jadwal kedatangan real-time pada halte ini.
                  </div>
                )}
              </div>
            )}

            <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
              {filteredStops.map((s) => (
                <div
                  key={s.id}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    padding: '8px 10px',
                    borderRadius: 'var(--radius-sm)',
                    border: '1px solid var(--border-subtle)',
                  }}
                >
                  <span style={{ fontWeight: 600, fontSize: '0.84rem' }}>{s.name}</span>
                  <div style={{ display: 'flex', gap: 6 }}>
                    <button type="button" className="btn btn-sm btn-secondary" onClick={() => handleCheckHalte(s)}>
                      <RefreshCw size={12} /> ETA
                    </button>
                    <button
                      type="button"
                      className="btn btn-sm btn-ghost"
                      onClick={() => {
                        setLayerEnabled('tj', true);
                        focusMapAt(s.lat, s.lng, 15, `Halte ${s.name}`);
                      }}
                    >
                      Peta
                    </button>
                  </div>
                </div>
              ))}
              {filteredStops.length === 0 && (
                <div style={{ fontSize: '0.84rem', color: 'var(--text-muted)', padding: '12px 0' }}>
                  Data statis halte TransJakarta sedang disiapkan oleh server. Anda tetap dapat mengaktifkan layer Bus TransJakarta di Peta Live.
                </div>
              )}
            </div>
          </div>

          <div className="surface-card">
            <div className="card-header">
              <div>
                <h2 className="card-title">Cari Lokasi Jabodetabek (OSM Geocoding)</h2>
                <p className="card-subtitle">Temukan ruas jalan, terminal, atau titik landmark lalu lompat ke peta CCTV terdekat</p>
              </div>
            </div>

            <form onSubmit={handleGeoSearch} style={{ display: 'flex', gap: 8, marginBottom: 14 }}>
              <input
                type="text"
                className="input-field"
                style={{ flex: 1 }}
                placeholder="Contoh: Stasiun Manggarai, Tol Cikampek KM 10..."
                aria-label="Cari alamat atau landmark Jabodetabek"
                value={geoQuery}
                onChange={(e) => setGeoQuery(e.target.value)}
              />
              <button type="submit" className="btn btn-primary btn-sm">
                Cari
              </button>
            </form>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {geoResults.map((g, i) => (
                <button
                  key={`${g.lat}-${i}`}
                  type="button"
                  onClick={() => focusMapAt(g.lat, g.lng, 15, g.name)}
                  style={{
                    textAlign: 'left',
                    padding: '10px 12px',
                    borderRadius: 'var(--radius-sm)',
                    border: '1px solid var(--border-subtle)',
                    background: 'var(--bg-surface-alt)',
                  }}
                >
                  <div style={{ fontWeight: 600, fontSize: '0.84rem' }}>{g.name}</div>
                  <div className="mono" style={{ fontSize: '0.73rem', color: 'var(--text-muted)', marginTop: 2 }}>
                    {formatCoords(g.lat, g.lng)}
                  </div>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
