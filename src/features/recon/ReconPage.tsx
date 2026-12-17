import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  Bug,
  CheckCircle2,
  Coins,
  ExternalLink,
  Globe,
  Lock,
  MapPin,
  Network,
  Search,
  ShieldAlert,
  ShieldCheck,
  Terminal,
} from 'lucide-react';
import { useApp } from '../../store/AppContext';
import {
  fetchReconCrypto,
  fetchReconCve,
  fetchReconDns,
  fetchReconIp,
  fetchReconPorts,
  fetchReconSanctions,
  fetchReconSsl,
  fetchReconWhois,
  type CryptoReconResult,
  type CveItem,
  type DnsReconResult,
  type IpReconResult,
  type PortScanResult,
  type SanctionsSearchResult,
  type SslReconResult,
  type WhoisReconResult,
} from '../../services/api';
import { SplitHeading } from '../../components/SplitHeading';
import { SlidingTabs } from '../../components/SlidingTabs';

type ReconTab = 'dns' | 'ssl' | 'ip' | 'cve' | 'crypto' | 'sanctions';

export function ReconPage() {
  const { reducedMotion, query, focusMapAt, pushToast } = useApp();

  const [tab, setTab] = useState<ReconTab>(() => {
    const t = query.get('tab');
    if (t === 'dns' || t === 'ssl' || t === 'ip' || t === 'cve' || t === 'crypto' || t === 'sanctions') return t;
    return 'dns';
  });

  // DNS & WHOIS
  const [dnsHost, setDnsHost] = useState('cloudflare.com');
  const [dnsLoading, setDnsLoading] = useState(false);
  const [dnsError, setDnsError] = useState<string | null>(null);
  const [dnsResult, setDnsResult] = useState<DnsReconResult | null>(null);
  const [whoisResult, setWhoisResult] = useState<WhoisReconResult | null>(null);

  // SSL
  const [sslHost, setSslHost] = useState('github.com');
  const [sslLoading, setSslLoading] = useState(false);
  const [sslError, setSslError] = useState<string | null>(null);
  const [sslResult, setSslResult] = useState<SslReconResult | null>(null);

  // IP & Ports
  const [ipQuery, setIpQuery] = useState('8.8.8.8');
  const [ipLoading, setIpLoading] = useState(false);
  const [ipError, setIpError] = useState<string | null>(null);
  const [ipResult, setIpResult] = useState<IpReconResult | null>(null);
  const [portResult, setPortResult] = useState<PortScanResult | null>(null);

  // CVE
  const [cveQuery, setCveQuery] = useState('');
  const [cveLoading, setCveLoading] = useState(false);
  const [cveError, setCveError] = useState<string | null>(null);
  const [cveResult, setCveResult] = useState<{ total: number; items: CveItem[] } | null>(null);

  // Crypto
  const [cryptoAddr, setCryptoAddr] = useState('1A1zP1eP5QGefi2DMPTfTL5SLmv7DivfNa');
  const [cryptoLoading, setCryptoLoading] = useState(false);
  const [cryptoError, setCryptoError] = useState<string | null>(null);
  const [cryptoResult, setCryptoResult] = useState<CryptoReconResult | null>(null);

  // Sanctions
  const [sdnQuery, setSdnQuery] = useState('');
  const [sdnLoading, setSdnLoading] = useState(false);
  const [sdnError, setSdnError] = useState<string | null>(null);
  const [sdnResult, setSdnResult] = useState<SanctionsSearchResult | null>(null);

  const runDnsWhois = async (target = dnsHost) => {
    const clean = target.trim();
    if (!clean) return;
    setDnsHost(clean);
    setDnsLoading(true);
    setDnsError(null);
    try {
      const [d, w] = await Promise.all([fetchReconDns(clean), fetchReconWhois(clean)]);
      setDnsResult(d);
      setWhoisResult(w);
    } catch (e) {
      setDnsError(e instanceof Error ? e.message : 'Gagal menjalankan DNS/WHOIS lookup');
    } finally {
      setDnsLoading(false);
    }
  };

  const runSsl = async (target = sslHost) => {
    const clean = target.trim();
    if (!clean) return;
    setSslHost(clean);
    setSslLoading(true);
    setSslError(null);
    try {
      const res = await fetchReconSsl(clean);
      setSslResult(res);
    } catch (e) {
      setSslError(e instanceof Error ? e.message : 'Gagal inspeksi SSL/TLS');
    } finally {
      setSslLoading(false);
    }
  };

  const runIpAndPorts = async (target = ipQuery) => {
    const clean = target.trim();
    if (!clean) return;
    setIpQuery(clean);
    setIpLoading(true);
    setIpError(null);
    try {
      const [ipData, portData] = await Promise.all([fetchReconIp(clean), fetchReconPorts(clean)]);
      setIpResult(ipData);
      setPortResult(portData);
    } catch (e) {
      setIpError(e instanceof Error ? e.message : 'Gagal memuat IP Intel & Port Check');
    } finally {
      setIpLoading(false);
    }
  };

  const runCve = async (q = cveQuery) => {
    setCveQuery(q);
    setCveLoading(true);
    setCveError(null);
    try {
      const data = await fetchReconCve(q.trim());
      setCveResult({ total: data.total, items: data.items });
    } catch (e) {
      setCveError(e instanceof Error ? e.message : 'Gagal mengambil data NIST NVD CVE');
    } finally {
      setCveLoading(false);
    }
  };

  const runCrypto = async (addr = cryptoAddr) => {
    const clean = addr.trim();
    if (!clean) return;
    setCryptoAddr(clean);
    setCryptoLoading(true);
    setCryptoError(null);
    try {
      const data = await fetchReconCrypto(clean);
      setCryptoResult(data);
      if (data.sanctioned) {
        pushToast('Peringatan: Alamat wallet tercantum dalam daftar sanksi US OFAC SDN!', 'danger');
      }
    } catch (e) {
      setCryptoError(e instanceof Error ? e.message : 'Gagal melacak alamat wallet');
    } finally {
      setCryptoLoading(false);
    }
  };

  const runSanctions = async (q = sdnQuery) => {
    setSdnQuery(q);
    setSdnLoading(true);
    setSdnError(null);
    try {
      const data = await fetchReconSanctions(q.trim());
      setSdnResult(data);
    } catch (e) {
      setSdnError(e instanceof Error ? e.message : 'Gagal memuat daftar sanksi OFAC SDN');
    } finally {
      setSdnLoading(false);
    }
  };

  // Load initial data on mount & handle deep-link query params (?tab=...&q=...)
  useEffect(() => {
    const qTab = query.get('tab') as ReconTab | null;
    const qVal = (query.get('q') || '').trim();
    const targetTab: ReconTab =
      qTab && ['dns', 'ssl', 'ip', 'cve', 'crypto', 'sanctions'].includes(qTab) ? qTab : tab;
    if (qTab && targetTab !== tab) setTab(targetTab);

    if (targetTab === 'dns') void runDnsWhois(qVal || dnsHost);
    else if (targetTab === 'ssl') void runSsl(qVal || sslHost);
    else if (targetTab === 'ip') void runIpAndPorts(qVal || ipQuery);
    else if (targetTab === 'cve') void runCve(qVal);
    else if (targetTab === 'crypto') void runCrypto(qVal || cryptoAddr);
    else if (targetTab === 'sanctions') void runSanctions(qVal);

    // Preload OFAC sanctions metadata in background so Crypto tab has live OFAC sample button
    if (targetTab !== 'sanctions' && !sdnResult) {
      fetchReconSanctions('').then(setSdnResult).catch(() => {});
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [query]);

  // Auto-fetch when switching tabs if empty
  useEffect(() => {
    if (tab === 'dns' && !dnsResult && !dnsLoading) void runDnsWhois();
    if (tab === 'ssl' && !sslResult && !sslLoading) void runSsl();
    if (tab === 'ip' && !ipResult && !ipLoading) void runIpAndPorts();
    if (tab === 'cve' && !cveResult && !cveLoading) void runCve('');
    if (tab === 'crypto' && !cryptoResult && !cryptoLoading) void runCrypto();
    if (tab === 'sanctions' && !sdnResult && !sdnLoading) void runSanctions('');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tab]);

  const sampleOfacEth = sdnResult?.samples?.find((s) => s.chain === 'ETH')?.address;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      <div className="page-header">
        <div>
          <SplitHeading text="RECON & OSINT Toolkit" reduced={reducedMotion} />
          <p className="page-subtitle">
            Suite intelijen siber & jaringan OSIRIS · DNS/RDAP, inspeksi SSL/TLS, geolokasi IP & port publik, NIST NVD CVE, pelacakan wallet BTC/ETH, dan cross-check US OFAC SDN.
          </p>
        </div>
        <span className="status-label is-ok" style={{ alignSelf: 'flex-start' }}>
          <ShieldCheck size={14} /> Proteksi SSRF Aktif (IP Privat Diblokir)
        </span>
      </div>

      <SlidingTabs<ReconTab>
        ariaLabel="Modul RECON OSINT"
        activeTab={tab}
        onChange={setTab}
        reduced={reducedMotion}
        tabs={[
          { id: 'dns', label: 'DNS & WHOIS' },
          { id: 'ssl', label: 'SSL / TLS' },
          { id: 'ip', label: 'IP & Port' },
          { id: 'cve', label: 'CVE (NVD)' },
          { id: 'crypto', label: 'Crypto & OFAC' },
          { id: 'sanctions', label: 'Sanksi OFAC SDN', count: sdnResult?.results.length },
        ]}
      />

      {/* TAB 1: DNS & WHOIS */}
      {tab === 'dns' && (
        <section style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <form
            className="surface-card"
            onSubmit={(e) => {
              e.preventDefault();
              void runDnsWhois();
            }}
            style={{ display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'center' }}
          >
            <div style={{ position: 'relative', flex: '1 1 260px', minWidth: 200 }}>
              <Globe size={15} style={{ position: 'absolute', left: 11, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
              <input
                type="text"
                className="input-field"
                style={{ paddingLeft: 34, width: '100%' }}
                value={dnsHost}
                onChange={(e) => setDnsHost(e.target.value)}
                placeholder="Masukkan domain publik (mis: cloudflare.com)"
                aria-label="Domain untuk DNS dan WHOIS"
              />
            </div>
            <button type="submit" className="btn btn-primary" disabled={dnsLoading}>
              <Search size={15} /> {dnsLoading ? 'Memeriksa...' : 'Analisis DNS & WHOIS'}
            </button>
            <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
              {['cloudflare.com', 'github.com', 'bmkg.go.id'].map((ex) => (
                <button key={ex} type="button" className="btn btn-sm btn-secondary" onClick={() => void runDnsWhois(ex)}>
                  {ex}
                </button>
              ))}
            </div>
          </form>

          {dnsError && (
            <div className="surface-card" style={{ borderColor: 'var(--status-danger)', color: 'var(--status-danger)' }}>
              {dnsError}
            </div>
          )}

          {whoisResult && whoisResult.sdnMatches.length > 0 && (
            <div
              className="surface-card"
              style={{ borderColor: 'var(--status-danger)', background: 'var(--status-danger-soft)', display: 'flex', alignItems: 'center', gap: 12 }}
            >
              <ShieldAlert size={20} style={{ color: 'var(--status-danger)', flexShrink: 0 }} />
              <div>
                <div style={{ fontWeight: 800, color: 'var(--status-danger)' }}>Peringatan Cross-Check US OFAC SDN</div>
                <div style={{ fontSize: '0.84rem' }}>
                  Kecocokan terdeteksi: {whoisResult.sdnMatches.map((m) => `${m.name} (${m.program})`).join(', ')}
                </div>
              </div>
            </div>
          )}

          <div className="grid-2">
            <div className="surface-card" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <h2 style={{ fontSize: '1.02rem', fontWeight: 700 }}>Record DNS ({dnsResult?.host || dnsHost})</h2>
                <span className="mono" style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>
                  Node DNS Native
                </span>
              </div>
              {dnsResult ? (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                  {[
                    { type: 'A (IPv4)', vals: dnsResult.records.A },
                    { type: 'AAAA (IPv6)', vals: dnsResult.records.AAAA },
                    { type: 'NS (Nameserver)', vals: dnsResult.records.NS },
                    {
                      type: 'MX (Mail)',
                      vals: dnsResult.records.MX.map((m) => `${m.priority} ${m.exchange}`),
                    },
                    { type: 'CNAME', vals: dnsResult.records.CNAME },
                    { type: 'TXT', vals: dnsResult.records.TXT.slice(0, 5) },
                  ].map((row) => (
                    <div
                      key={row.type}
                      style={{
                        padding: '8px 10px',
                        borderRadius: 'var(--radius-sm)',
                        background: 'var(--bg-surface-alt)',
                        border: '1px solid var(--border-subtle)',
                      }}
                    >
                      <div style={{ fontSize: '0.72rem', fontWeight: 700, color: 'var(--text-muted)', marginBottom: 4 }}>
                        {row.type}
                      </div>
                      {row.vals.length === 0 ? (
                        <div className="mono" style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>—</div>
                      ) : (
                        <div style={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
                          {row.vals.map((v, i) => (
                            <div key={`${row.type}-${i}`} className="mono" style={{ fontSize: '0.78rem', wordBreak: 'break-all' }}>
                              {v}
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              ) : (
                <div style={{ color: 'var(--text-muted)', fontSize: '0.86rem' }}>Memuat record DNS...</div>
              )}
            </div>

            <div className="surface-card" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <h2 style={{ fontSize: '1.02rem', fontWeight: 700 }}>WHOIS / RDAP Registry</h2>
                <span className="status-label is-ok">
                  {whoisResult?.sdnMatches.length ? 'OFAC Match' : 'OFAC Clean'}
                </span>
              </div>
              {whoisResult ? (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                  <div className="grid-2" style={{ gap: 10 }}>
                    <div style={{ padding: 10, borderRadius: 'var(--radius-sm)', background: 'var(--bg-surface-alt)' }}>
                      <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>Registrar / Otoritas</div>
                      <div style={{ fontWeight: 700, fontSize: '0.88rem', marginTop: 2 }}>{whoisResult.registrar}</div>
                    </div>
                    <div style={{ padding: 10, borderRadius: 'var(--radius-sm)', background: 'var(--bg-surface-alt)' }}>
                      <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>Sumber Data</div>
                      <div style={{ fontWeight: 700, fontSize: '0.88rem', marginTop: 2 }}>{whoisResult.source}</div>
                    </div>
                    <div style={{ padding: 10, borderRadius: 'var(--radius-sm)', background: 'var(--bg-surface-alt)' }}>
                      <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>Terdaftar Sejak</div>
                      <div className="mono" style={{ fontSize: '0.78rem', marginTop: 2 }}>
                        {whoisResult.created ? new Date(whoisResult.created).toLocaleDateString('id-ID') : '—'}
                      </div>
                    </div>
                    <div style={{ padding: 10, borderRadius: 'var(--radius-sm)', background: 'var(--bg-surface-alt)' }}>
                      <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>Masa Berlaku</div>
                      <div className="mono" style={{ fontSize: '0.78rem', marginTop: 2 }}>
                        {whoisResult.expires ? new Date(whoisResult.expires).toLocaleDateString('id-ID') : '—'}
                      </div>
                    </div>
                  </div>
                  <div style={{ padding: 10, borderRadius: 'var(--radius-sm)', background: 'var(--bg-surface-alt)' }}>
                    <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)', marginBottom: 4 }}>Nameservers</div>
                    <div className="mono" style={{ fontSize: '0.78rem' }}>
                      {whoisResult.nameservers.length ? whoisResult.nameservers.join(' · ') : '—'}
                    </div>
                  </div>
                  {whoisResult.status.length > 0 && (
                    <div style={{ padding: 10, borderRadius: 'var(--radius-sm)', background: 'var(--bg-surface-alt)' }}>
                      <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)', marginBottom: 4 }}>Status EPP</div>
                      <div className="mono" style={{ fontSize: '0.76rem' }}>{whoisResult.status.join(' · ')}</div>
                    </div>
                  )}
                </div>
              ) : (
                <div style={{ color: 'var(--text-muted)', fontSize: '0.86rem' }}>Memuat data RDAP...</div>
              )}
            </div>
          </div>
        </section>
      )}

      {/* TAB 2: SSL / TLS */}
      {tab === 'ssl' && (
        <section style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <form
            className="surface-card"
            onSubmit={(e) => {
              e.preventDefault();
              void runSsl();
            }}
            style={{ display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'center' }}
          >
            <div style={{ position: 'relative', flex: '1 1 260px', minWidth: 200 }}>
              <Lock size={15} style={{ position: 'absolute', left: 11, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
              <input
                type="text"
                className="input-field"
                style={{ paddingLeft: 34, width: '100%' }}
                value={sslHost}
                onChange={(e) => setSslHost(e.target.value)}
                placeholder="Domain HTTPS publik (mis: github.com)"
                aria-label="Domain untuk inspeksi SSL TLS"
              />
            </div>
            <button type="submit" className="btn btn-primary" disabled={sslLoading}>
              <Search size={15} /> {sslLoading ? 'Memeriksa TLS...' : 'Inspeksi Sertifikat TLS'}
            </button>
            <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
              {['github.com', 'cloudflare.com', 'wikipedia.org'].map((ex) => (
                <button key={ex} type="button" className="btn btn-sm btn-secondary" onClick={() => void runSsl(ex)}>
                  {ex}
                </button>
              ))}
            </div>
          </form>

          {sslError && (
            <div className="surface-card" style={{ borderColor: 'var(--status-danger)', color: 'var(--status-danger)' }}>
              {sslError}
            </div>
          )}

          {sslResult && (
            <div className="surface-card" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
                <div>
                  <h2 style={{ fontSize: '1.08rem', fontWeight: 800 }}>{sslResult.subject}</h2>
                  <div className="mono" style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                    {sslResult.host} ({sslResult.resolvedIp}) · {sslResult.protocol} · {sslResult.cipher}
                  </div>
                </div>
                <span className={`status-label ${sslResult.authorized ? 'is-ok' : 'is-warn'}`}>
                  {sslResult.authorized ? <CheckCircle2 size={14} /> : <AlertTriangle size={14} />}
                  {sslResult.authorized ? 'Rantai Sertifikat Terpercaya' : 'Self-Signed / Tidak Terverifikasi'}
                </span>
              </div>

              <div className="grid-4">
                <div style={{ padding: 12, borderRadius: 'var(--radius-sm)', background: 'var(--bg-surface-alt)' }}>
                  <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>Penerbit (Issuer CA)</div>
                  <div style={{ fontWeight: 700, fontSize: '0.9rem', marginTop: 4 }}>{sslResult.issuer}</div>
                </div>
                <div style={{ padding: 12, borderRadius: 'var(--radius-sm)', background: 'var(--bg-surface-alt)' }}>
                  <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>Sisa Masa Berlaku</div>
                  <div className="tabular-nums" style={{ fontWeight: 800, fontSize: '1.05rem', marginTop: 4, color: (sslResult.daysRemaining ?? 0) < 15 ? 'var(--status-danger)' : 'var(--status-ok)' }}>
                    {sslResult.daysRemaining != null ? `${sslResult.daysRemaining} hari` : '—'}
                  </div>
                </div>
                <div style={{ padding: 12, borderRadius: 'var(--radius-sm)', background: 'var(--bg-surface-alt)' }}>
                  <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>Berlaku Mulai</div>
                  <div className="mono" style={{ fontSize: '0.78rem', marginTop: 4 }}>{sslResult.validFrom || '—'}</div>
                </div>
                <div style={{ padding: 12, borderRadius: 'var(--radius-sm)', background: 'var(--bg-surface-alt)' }}>
                  <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>Kedaluwarsa</div>
                  <div className="mono" style={{ fontSize: '0.78rem', marginTop: 4 }}>{sslResult.validTo || '—'}</div>
                </div>
              </div>

              {sslResult.san.length > 0 && (
                <div>
                  <div style={{ fontSize: '0.76rem', fontWeight: 700, color: 'var(--text-muted)', marginBottom: 6 }}>
                    Subject Alternative Names (SAN · {sslResult.san.length})
                  </div>
                  <div className="mono" style={{ fontSize: '0.78rem', padding: 10, borderRadius: 'var(--radius-sm)', background: 'var(--bg-surface-alt)', lineHeight: 1.6 }}>
                    {sslResult.san.join(' · ')}
                  </div>
                </div>
              )}

              {sslResult.fingerprint256 && (
                <div>
                  <div style={{ fontSize: '0.76rem', fontWeight: 700, color: 'var(--text-muted)', marginBottom: 4 }}>
                    SHA-256 Fingerprint
                  </div>
                  <div className="mono" style={{ fontSize: '0.74rem', color: 'var(--text-secondary)', wordBreak: 'break-all' }}>
                    {sslResult.fingerprint256}
                  </div>
                </div>
              )}
            </div>
          )}
        </section>
      )}

      {/* TAB 3: IP & SAFE PORT CHECK */}
      {tab === 'ip' && (
        <section style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <form
            className="surface-card"
            onSubmit={(e) => {
              e.preventDefault();
              void runIpAndPorts();
            }}
            style={{ display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'center' }}
          >
            <div style={{ position: 'relative', flex: '1 1 260px', minWidth: 200 }}>
              <Network size={15} style={{ position: 'absolute', left: 11, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
              <input
                type="text"
                className="input-field"
                style={{ paddingLeft: 34, width: '100%' }}
                value={ipQuery}
                onChange={(e) => setIpQuery(e.target.value)}
                placeholder="IP publik atau domain (mis: 8.8.8.8 atau 1.1.1.1)"
                aria-label="Target IP atau domain"
              />
            </div>
            <button type="submit" className="btn btn-primary" disabled={ipLoading}>
              <Search size={15} /> {ipLoading ? 'Memindai...' : 'Cek IP Intel & Port'}
            </button>
            <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
              {['8.8.8.8', '1.1.1.1', 'cloudflare.com'].map((ex) => (
                <button key={ex} type="button" className="btn btn-sm btn-secondary" onClick={() => void runIpAndPorts(ex)}>
                  {ex}
                </button>
              ))}
            </div>
          </form>

          {ipError && (
            <div className="surface-card" style={{ borderColor: 'var(--status-danger)', color: 'var(--status-danger)' }}>
              {ipError}
            </div>
          )}

          <div className="grid-2">
            <div className="surface-card" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <h2 style={{ fontSize: '1.02rem', fontWeight: 700 }}>Geolokasi & ASN IP</h2>
                {ipResult && Number.isFinite(ipResult.lat) && (
                  <button
                    type="button"
                    className="btn btn-sm btn-secondary"
                    onClick={() => focusMapAt(ipResult.lat, ipResult.lng, 10, `IP ${ipResult.ip} · ${ipResult.city || ipResult.country}`)}
                  >
                    <MapPin size={13} /> Fokus di Peta
                  </button>
                )}
              </div>
              {ipResult ? (
                <div className="grid-2" style={{ gap: 10 }}>
                  {[
                    { label: 'Alamat IP', val: `${ipResult.ip} (${ipResult.type})` },
                    { label: 'ASN', val: ipResult.asn },
                    { label: 'Organisasi / ISP', val: `${ipResult.org} · ${ipResult.isp}` },
                    { label: 'Lokasi', val: `${ipResult.city || '—'}, ${ipResult.region || ''} ${ipResult.country}` },
                    { label: 'Koordinat', val: `${Number(ipResult.lat).toFixed(4)}, ${Number(ipResult.lng).toFixed(4)}` },
                    { label: 'Zona Waktu', val: ipResult.timezone },
                  ].map((item) => (
                    <div key={item.label} style={{ padding: 10, borderRadius: 'var(--radius-sm)', background: 'var(--bg-surface-alt)' }}>
                      <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>{item.label}</div>
                      <div className="mono" style={{ fontWeight: 700, fontSize: '0.82rem', marginTop: 3 }}>
                        {item.val}
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div style={{ color: 'var(--text-muted)', fontSize: '0.86rem' }}>Memuat intelijen IP...</div>
              )}
            </div>

            <div className="surface-card" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <h2 style={{ fontSize: '1.02rem', fontWeight: 700 }}>Pemeriksaan Port Layanan Publik</h2>
                <span className="mono" style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>
                  6 Port Allowlist
                </span>
              </div>
              {portResult ? (
                <div className="table-wrap">
                  <table className="data-table">
                    <thead>
                      <tr>
                        <th>Port</th>
                        <th>Layanan</th>
                        <th>Status</th>
                        <th>Latensi</th>
                      </tr>
                    </thead>
                    <tbody>
                      {portResult.ports.map((p) => (
                        <tr key={p.port}>
                          <td className="mono" style={{ fontWeight: 700 }}>{p.port}</td>
                          <td>{p.service}</td>
                          <td>
                            <span className={`status-label ${p.open ? 'is-ok' : 'is-neutral'}`}>
                              {p.open ? 'TERBUKA' : 'Tertutup / Timeout'}
                            </span>
                          </td>
                          <td className="mono tabular-nums">{p.latencyMs != null ? `${p.latencyMs} ms` : '—'}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <div style={{ color: 'var(--text-muted)', fontSize: '0.86rem' }}>Memeriksa port publik...</div>
              )}
            </div>
          </div>
        </section>
      )}

      {/* TAB 4: NIST NVD CVE */}
      {tab === 'cve' && (
        <section style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <form
            className="surface-card"
            onSubmit={(e) => {
              e.preventDefault();
              void runCve();
            }}
            style={{ display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'center' }}
          >
            <div style={{ position: 'relative', flex: '1 1 260px', minWidth: 200 }}>
              <Bug size={15} style={{ position: 'absolute', left: 11, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
              <input
                type="text"
                className="input-field"
                style={{ paddingLeft: 34, width: '100%' }}
                value={cveQuery}
                onChange={(e) => setCveQuery(e.target.value)}
                placeholder="Cari CVE ID (mis: CVE-2024-3094) atau kata kunci (nginx, openssl, camera)"
                aria-label="Kata kunci pencarian CVE NVD"
              />
            </div>
            <button type="submit" className="btn btn-primary" disabled={cveLoading}>
              <Search size={15} /> {cveLoading ? 'Memuat NVD...' : 'Cari di NIST NVD 2.0'}
            </button>
            <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
              {['', 'openssl', 'nginx', 'CVE-2024-3094'].map((ex) => (
                <button key={ex || 'latest'} type="button" className="btn btn-sm btn-secondary" onClick={() => void runCve(ex)}>
                  {ex || 'Terbaru'}
                </button>
              ))}
            </div>
          </form>

          {cveError && (
            <div className="surface-card" style={{ borderColor: 'var(--status-warn)', color: 'var(--status-warn)' }}>
              {cveError}
            </div>
          )}

          <div className="surface-card" style={{ padding: 0, overflow: 'hidden' }}>
            <div style={{ padding: '14px 18px', borderBottom: '1px solid var(--border-subtle)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <strong style={{ fontSize: '0.94rem' }}>Basis Data Kerentanan NIST NVD 2.0</strong>
              <span className="mono" style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                {cveResult ? `${cveResult.items.length} ditampilkan dari ${cveResult.total.toLocaleString('id-ID')} hasil` : 'Memuat...'}
              </span>
            </div>
            <div className="table-wrap" style={{ border: 0, borderRadius: 0 }}>
              <table className="data-table">
                <thead>
                  <tr>
                    <th>CVE ID</th>
                    <th>Severity / CVSS</th>
                    <th>Deskripsi</th>
                    <th>Publikasi</th>
                    <th style={{ textAlign: 'right' }}>Referensi</th>
                  </tr>
                </thead>
                <tbody>
                  {(cveResult?.items || []).map((item) => {
                    const sev = item.severity.toUpperCase();
                    const cls = sev === 'CRITICAL' || sev === 'HIGH' ? 'is-danger' : sev === 'MEDIUM' ? 'is-warn' : 'is-neutral';
                    return (
                      <tr key={item.id}>
                        <td className="mono" style={{ fontWeight: 700, whiteSpace: 'nowrap' }}>{item.id}</td>
                        <td style={{ whiteSpace: 'nowrap' }}>
                          <span className={`status-label ${cls}`}>
                            {sev} {item.score != null ? `(${item.score})` : ''}
                          </span>
                        </td>
                        <td style={{ maxWidth: 460, fontSize: '0.82rem', lineHeight: 1.45 }}>{item.description}</td>
                        <td className="mono" style={{ fontSize: '0.76rem', color: 'var(--text-muted)', whiteSpace: 'nowrap' }}>
                          {item.published ? new Date(item.published).toLocaleDateString('id-ID') : '—'}
                        </td>
                        <td style={{ textAlign: 'right' }}>
                          <a href={item.url} target="_blank" rel="noopener noreferrer" className="btn btn-sm btn-secondary">
                            NVD <ExternalLink size={12} />
                          </a>
                        </td>
                      </tr>
                    );
                  })}
                  {!cveLoading && (cveResult?.items.length || 0) === 0 && (
                    <tr>
                      <td colSpan={5} style={{ textAlign: 'center', padding: 28, color: 'var(--text-muted)' }}>
                        Tidak ada entri CVE yang cocok.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </section>
      )}

      {/* TAB 5: CRYPTO WALLET TRACE + OFAC SDN */}
      {tab === 'crypto' && (
        <section style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <form
            className="surface-card"
            onSubmit={(e) => {
              e.preventDefault();
              void runCrypto();
            }}
            style={{ display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'center' }}
          >
            <div style={{ position: 'relative', flex: '1 1 320px', minWidth: 220 }}>
              <Coins size={15} style={{ position: 'absolute', left: 11, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
              <input
                type="text"
                className="input-field mono"
                style={{ paddingLeft: 34, fontSize: '0.82rem', width: '100%' }}
                value={cryptoAddr}
                onChange={(e) => setCryptoAddr(e.target.value)}
                placeholder="Alamat BTC (1.../bc1...) atau ETH (0x...)"
                aria-label="Alamat wallet BTC atau ETH"
              />
            </div>
            <button type="submit" className="btn btn-primary" disabled={cryptoLoading}>
              <Search size={15} /> {cryptoLoading ? 'Melacak...' : 'Trace Wallet + Cek OFAC'}
            </button>
            <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
              <button
                type="button"
                className="btn btn-sm btn-secondary"
                onClick={() => void runCrypto('1A1zP1eP5QGefi2DMPTfTL5SLmv7DivfNa')}
              >
                BTC Genesis
              </button>
              <button
                type="button"
                className="btn btn-sm btn-secondary"
                onClick={() => void runCrypto('0xd8dA6BF26964aF9D7eEd9e03E53415D37aA96045')}
              >
                ETH Vitalik
              </button>
              {sampleOfacEth && (
                <button
                  type="button"
                  className="btn btn-sm btn-secondary"
                  style={{ borderColor: 'var(--status-danger)', color: 'var(--status-danger)' }}
                  onClick={() => void runCrypto(sampleOfacEth)}
                >
                  Uji Alamat Sanksi OFAC
                </button>
              )}
            </div>
          </form>

          {cryptoError && (
            <div className="surface-card" style={{ borderColor: 'var(--status-danger)', color: 'var(--status-danger)' }}>
              {cryptoError}
            </div>
          )}

          {cryptoResult && (
            <div
              className="surface-card"
              style={{
                display: 'flex',
                flexDirection: 'column',
                gap: 14,
                borderColor: cryptoResult.sanctioned ? 'var(--status-danger)' : undefined,
              }}
            >
              {cryptoResult.sanctioned ? (
                <div
                  style={{
                    padding: '12px 14px',
                    borderRadius: 'var(--radius-sm)',
                    background: 'var(--status-danger-soft)',
                    border: '1px solid var(--status-danger)',
                    display: 'flex',
                    alignItems: 'center',
                    gap: 12,
                  }}
                >
                  <ShieldAlert size={22} style={{ color: 'var(--status-danger)', flexShrink: 0 }} />
                  <div>
                    <div style={{ fontWeight: 800, color: 'var(--status-danger)', fontSize: '0.96rem' }}>
                      TERCATAT SANKSI — US OFAC SDN
                    </div>
                    <div style={{ fontSize: '0.82rem', color: 'var(--text-primary)' }}>
                      Alamat {cryptoResult.chain} ini terdaftar pada {cryptoResult.sanctionSource}.
                    </div>
                  </div>
                </div>
              ) : (
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
                  <span className="status-label is-ok">
                    <ShieldCheck size={14} /> Bersih dari Daftar Sanksi US OFAC SDN
                  </span>
                  <a
                    href={cryptoResult.explorerUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="btn btn-sm btn-secondary"
                  >
                    Buka Explorer <ExternalLink size={12} />
                  </a>
                </div>
              )}

              <div className="grid-4">
                <div style={{ padding: 12, borderRadius: 'var(--radius-sm)', background: 'var(--bg-surface-alt)' }}>
                  <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>Jaringan</div>
                  <div style={{ fontWeight: 800, fontSize: '1.05rem', marginTop: 3 }}>{cryptoResult.chain}</div>
                </div>
                <div style={{ padding: 12, borderRadius: 'var(--radius-sm)', background: 'var(--bg-surface-alt)' }}>
                  <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>Saldo Terkini</div>
                  <div className="mono tabular-nums" style={{ fontWeight: 800, fontSize: '0.95rem', marginTop: 3 }}>
                    {cryptoResult.balance}
                  </div>
                </div>
                <div style={{ padding: 12, borderRadius: 'var(--radius-sm)', background: 'var(--bg-surface-alt)' }}>
                  <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>
                    {cryptoResult.chain === 'BTC' ? 'Total Diterima' : 'Label / ENS'}
                  </div>
                  <div className="mono" style={{ fontWeight: 700, fontSize: '0.86rem', marginTop: 3 }}>
                    {cryptoResult.chain === 'BTC'
                      ? cryptoResult.totalReceived || '—'
                      : cryptoResult.name || (cryptoResult.isContract ? 'Smart Contract' : 'EOA Wallet')}
                  </div>
                </div>
                <div style={{ padding: 12, borderRadius: 'var(--radius-sm)', background: 'var(--bg-surface-alt)' }}>
                  <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>Jumlah Transaksi</div>
                  <div className="mono tabular-nums" style={{ fontWeight: 800, fontSize: '1rem', marginTop: 3 }}>
                    {cryptoResult.txCount != null ? cryptoResult.txCount.toLocaleString('id-ID') : '—'}
                  </div>
                </div>
              </div>

              <div className="mono" style={{ fontSize: '0.76rem', color: 'var(--text-muted)', wordBreak: 'break-all' }}>
                Alamat: {cryptoResult.address}
              </div>
            </div>
          )}
        </section>
      )}

      {/* TAB 6: US OFAC SDN SANCTIONS SEARCH */}
      {tab === 'sanctions' && (
        <section style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <form
            className="surface-card"
            onSubmit={(e) => {
              e.preventDefault();
              void runSanctions();
            }}
            style={{ display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'center' }}
          >
            <div style={{ position: 'relative', flex: '1 1 280px', minWidth: 200 }}>
              <ShieldAlert size={15} style={{ position: 'absolute', left: 11, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
              <input
                type="text"
                className="input-field"
                style={{ paddingLeft: 34, width: '100%' }}
                value={sdnQuery}
                onChange={(e) => setSdnQuery(e.target.value)}
                placeholder="Cari entitas, kapal, maskapai, program, atau potongan alamat ETH/BTC..."
                aria-label="Pencarian sanksi OFAC SDN"
              />
            </div>
            <button type="submit" className="btn btn-primary" disabled={sdnLoading}>
              <Search size={15} /> {sdnLoading ? 'Mencari...' : 'Cari OFAC SDN'}
            </button>
            <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
              {['', 'Tornado Cash', 'Lazarus', 'Vessel', 'Iran'].map((ex) => (
                <button key={ex || 'all'} type="button" className="btn btn-sm btn-secondary" onClick={() => void runSanctions(ex)}>
                  {ex || 'Semua Entitas'}
                </button>
              ))}
            </div>
          </form>

          {sdnError && (
            <div className="surface-card" style={{ borderColor: 'var(--status-danger)', color: 'var(--status-danger)' }}>
              {sdnError}
            </div>
          )}

          <div className="surface-card" style={{ padding: 0, overflow: 'hidden' }}>
            <div style={{ padding: '14px 18px', borderBottom: '1px solid var(--border-subtle)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
              <div style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
                <Terminal size={15} style={{ color: 'var(--accent)' }} />
                <strong style={{ fontSize: '0.94rem' }}>Daftar Sanksi US OFAC SDN & Alamat Kripto</strong>
              </div>
              <span className="mono" style={{ fontSize: '0.76rem', color: 'var(--text-muted)' }}>
                Indeks live: {sdnResult?.ofacEthCount ?? 0} ETH · {sdnResult?.ofacBtcCount ?? 0} BTC tersinkronisasi
              </span>
            </div>
            <div className="table-wrap" style={{ border: 0, borderRadius: 0 }}>
              <table className="data-table">
                <thead>
                  <tr>
                    <th>ID</th>
                    <th>Entitas / Aset</th>
                    <th>Kategori</th>
                    <th>Program</th>
                    <th>Yurisdiksi</th>
                    <th>Keterangan</th>
                  </tr>
                </thead>
                <tbody>
                  {(sdnResult?.results || []).map((r) => (
                    <tr key={r.id}>
                      <td className="mono" style={{ fontSize: '0.76rem', whiteSpace: 'nowrap' }}>{r.id}</td>
                      <td style={{ fontWeight: 700, wordBreak: 'break-word' }}>{r.name}</td>
                      <td>
                        <span className="status-label is-danger">{r.type}</span>
                      </td>
                      <td className="mono" style={{ fontSize: '0.78rem' }}>{r.program}</td>
                      <td>{r.country}</td>
                      <td style={{ fontSize: '0.82rem', color: 'var(--text-secondary)' }}>{r.remarks}</td>
                    </tr>
                  ))}
                  {!sdnLoading && (sdnResult?.results.length || 0) === 0 && (
                    <tr>
                      <td colSpan={6} style={{ textAlign: 'center', padding: 28, color: 'var(--text-muted)' }}>
                        Tidak ditemukan kecocokan pada daftar sanksi OFAC SDN.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </section>
      )}
    </div>
  );
}
