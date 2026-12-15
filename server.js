// CCTV Lalu Lintas - server statis + proxy HLS (tanpa dependensi, Node 18+)
// Jalankan: node server.js   (PORT env, default 8899)
const http = require('http');
const fs = require('fs');
const zlib = require('zlib');
const path = require('path');

const PORT = process.env.PORT || 8899;
const ALLOW_HOSTS = new Set(["511in.org", "565c3c746b763.streamlock.net", "584b389d712f9.streamlock.net", "5b8d2cbe62ad6.streamlock.net", "601a43eea2819.streamlock.net", "601a55c88ec6d.streamlock.net", "61.40.94.13:1935", "6162417352ffd.streamlock.net", "637bef0325205.streamlock.net", "95.0.155.24", "ITSStreamingBR.dotd.la.gov", "ITSStreamingBR2.dotd.la.gov", "ITSStreamingNO.dotd.la.gov", "ITSstreamingbr2.dotd.la.gov", "atcs.tasikmalayakota.go.id", "balticlivecam.com", "bekasikota.go.id", "binamarga.pu.go.id", "bpjt.pu.go.id", "bsw.kotabogor.go.id", "cam.xcom.kz:8081", "camera.jtd.co.id", "camera.mics.kaiho.mlit.go.jp", "camera1.iticfoundation.org", "camerai1.iticfoundation.org", "camstreamer.com", "carcctv.daegu.go.kr", "cct.co.id", "cctv-dishub.tangerangkab.go.id", "cctv.asahankab.go.id", "cctv.bondowosokab.go.id", "cctv.citramarga.com", "cctv.ctptollways.com:2254", "cctv.dpuprkotang.info", "cctv.jogjaprov.go.id", "cctv.kkdm.co.id", "cctv.mms-corp.id", "cctv.balangankab.go.id", "cctv.paserkab.go.id", "cctv.dev.banyumaskab.go.id", "cctv.waskitabumiwira.com", "cctv.wikaserangpanimbang.com", "cctvc.freeway.gov.tw", "cctvjorrw1.com", "cctvn.freeway.gov.tw", "cctvn5.freeway.gov.tw", "cctvs.freeway.gov.tw", "cdn.cast-tv.com", "cityed1-winkcdn1.winkcdn.com", "d1wse1.its.nv.gov:443", "d1wse2.its.nv.gov:443", "d1wse3.its.nv.gov:443", "d1wse4.its.nv.gov:443", "d1wse5.its.nv.gov:443", "d2wse1.its.nv.gov:443", "d2wse2.its.nv.gov:443", "d3wse1.its.nv.gov:443", "digilive.rcs-rds.ro", "dimitrovgrad.biz", "dki-jkt.balitower.co.id:7028", "dvr.astrakhan.ru", "dvr2.astrakhan.ru", "dvr4.astrakhan.ru", "dvr5.astrakhan.ru", "edmontontrafficcam.com", "eofficev2.bekasikota.go.id", "extstream.hk-opt2.com", "g0.ipcamlive.com", "gimpo.cctvstream.net:8443", "gjtic.go.kr", "hls.m-ten.ru", "images-webcams.windy.com", "imgproxy.windy.com", "info.serbaraja-tollroad.co.id:20443", "ipcamlive.com", "ipeye.ru", "its-stream2.busan.go.kr:8443", "its-stream3.busan.go.kr:8443", "its-stream4.busan.go.kr:8443", "its-stream5.busan.go.kr:8443", "its-stream6.busan.go.kr:8443", "its.ansan.go.kr:50004", "its.ansan.go.kr:50005", "its.binamarga.pu.go.id:8989", "its.chungju.go.kr:4443", "its.goyang.go.kr", "itsstreamingbr.dotd.la.gov", "itsstreamingbr2.dotd.la.gov", "itsstreamingno.dotd.la.gov", "jakcctv.jakarta.go.id", "jmlive.jasamarga.com", "jtd.co.id", "kamere.amss.org.rs", "live2.freecam.ro:5443", "ls.tkchopin.pl", "office.dimitrovgrad.ddns.bulsat.com:82", "ok.ru", "osirisai.live", "pelindung.bandung.go.id", "pelindung.bandung.go.id:3443", "pics.smartburgas.eu", "play.player.im", "player.tvkur.com", "polyanaski.ru", "pub.hk-opt.com", "pub2.hk-opt.com", "restreamer.kotabogor.go.id", "restreamer2.kotabogor.go.id", "restreamer3.kotabogor.go.id", "restreamer4.kotabogor.go.id", "restreamer5.kotabogor.go.id", "restreamer6.kotabogor.go.id", "rtsp.me", "hls.belitung.go.id", "rtsp-pemko-bjm.aldilinux.my.id", "safe.town", "stream.pringsewukab.go.id", "sejongn2.kr", "shahedcctv.ir", "sipantau.dpuprkotang.info", "skysfs4.trafficwise.org", "stream.bantulkab.go.id", "cctvstream.situbondokab.go.id", "stream.is74.ru", "streaming-cct.co.id", "streaming.forecastweather.gr:8090", "streaming1.dsatmacau.com", "streaming1.highwaytraffic.go.th", "streaming1.neotel.net.mk", "streaming2.highwaytraffic.go.th", "topiscctv1.eseoul.go.kr", "utis.changwon.go.kr", "v.k-itv.ru", "video.autostrade.it", "videos-3.earthcam.com", "watcher.comnet.bg", "webcam-friesemeren.nl", "webcam-kampen.nl", "webcam-maastricht.nl", "webcam.elcat.kg", "webcam22.ru", "webcctv.its.ulsan.kr:7083", "wowza-1.novo-sibirsk.ru", "wowza-2.novo-sibirsk.ru", "wowza.pohang.go.kr", "www.ahtubinsk.ru", "www.cbr.mlit.go.jp", "www.intek-m.ru", "www.ipcamlive.com", "www.james-mac.com", "www.ktr.mlit.go.jp", "www.quebec511.info", "www.skylinewebcams.com", "www.slupsk.pl", "www.thr.mlit.go.jp", "www.weather-webcam.eu", "www.youtube-nocookie.com", "www.youtube.com", "argosatlas.com", "zmcctv.sukoharjokab.go.id", "de1.api.radio-browser.info", "meri.digitraffic.fi", "api.rainviewer.com", "celestrak.org"]);

let firesCache = { at: 0, data: null };
// ===== v19-Argos: data kamera Argos (preload + gzip cache) =====
let argosBuf = null, argosGz = null;
try { argosBuf = fs.readFileSync(path.join(__dirname, 'argos-cameras.json')); argosGz = zlib.gzipSync(argosBuf, { level: 6 }); } catch (e) { console.log('Argos data belum siap:', e.message); }
const argosCache = new Map(); // id/kind -> {at, status, ct, body}

// ===== v19.4: pemetaan kategori Argos berdasarkan LOKASI (bukan sumber) =====
// Bbox diground-kan dari kamera dasar v17 (min/max lat/lng per kategori).
// Urutan penting: Puncak (di dalam Bogor) -> Jakarta -> Bekasi -> Bogor ->
// Tangerang -> Nusantara (Indonesia) -> Dunia. HARUS sama dengan argosCat194
// di index.html dan cat194() di apply_v194.py.
function argosCat194(lat, lon) {
  if (lat >= -6.78 && lat <= -6.58 && lon >= 106.82 && lon <= 107.05) return 'Puncak';
  if (lat >= -6.42 && lat <= -6.02 && lon >= 106.70 && lon <= 106.99) return 'Jakarta';
  if (lat >= -6.45 && lat <= -5.95 && lon > 106.99 && lon <= 107.40) return 'Bekasi';
  if (lat >= -6.95 && lat < -6.42 && lon >= 106.55 && lon <= 107.25) return 'Bogor';
  if (lat >= -6.55 && lat <= -6.00 && lon >= 106.35 && lon < 106.70) return 'Tangerang';
  if (lat >= -11 && lat <= 6 && lon >= 95 && lon <= 141) return 'Nusantara';
  return 'Dunia';
}
function argosIsJaktim194(lat, lon) { return lat >= -6.42 && lat <= -6.15 && lon >= 106.84 && lon <= 106.99; }
let argosBaseKeys194 = null;
try { argosBaseKeys194 = new Set(JSON.parse(fs.readFileSync(path.join(__dirname, 'argos-base-keys.json'), 'utf8'))); } catch (e) { console.log('v19.4: argos-base-keys.json tidak ada — byCat tanpa koreksi overlap dasar:', e.message); }
let argosByCat194Cache = null;
function argosByCat194() {
  if (argosByCat194Cache) return argosByCat194Cache;
  const byCat = { Jakarta: 0, JakartaTimur: 0, Tol: 0, Bekasi: 0, Bogor: 0, Tangerang: 0, Puncak: 0, Nusantara: 0, Dunia: 0 };
  for (const row of argosDeduped()) {
    const nm = row[1], la = row[2], ln = row[3];
    if (argosBaseKeys194 && argosBaseKeys194.has(nm + '|' + Number(la).toFixed(4) + '|' + Number(ln).toFixed(4))) continue;
    const cat = argosCat194(la, ln);
    byCat[cat]++;
    if (cat === 'Jakarta' && argosIsJaktim194(la, ln)) byCat.JakartaTimur++;
  }
  argosByCat194Cache = byCat;
  return byCat;
}
// ===== v19.4: liveness Argos — live=true HANYA bila master m3u8 200 + #EXTM3U + segmen tengah 200 =====
const liveVerdict194 = new Map(); // id -> {at, live, kind, reason} (cache 30 mnt)
// v19.4: master saja tidak cukup — kamera "hidup" harus bisa mengirim segmen
// (kasus Ampera 1c164c34c0e7d3aacf: master 200 tapi segmen 502 / lambat).
// Probe 2 segmen (tengah + terakhir) SECARA KONKUREN: cukup SATU yang 200.
// Segmen pertama dari URL /api/sp/ baru ("cold") bisa 10-12 dtk (Dukuh 10,2 dtk,
// Ampera 12,4 dtk) lalu 1,3-1,7 dtk setelah hangat — jadi timeout BUKAN vonis
// mati, melainkan "tidak tahu" (timedOut -> live:null, dicek ulang nanti).
// Yang definitif mati: SEMUA segmen mengembalikan non-200 (502/404) dengan cepat.
async function probeHlsSegment194(masterText, masterUrl) {
  const fetchSeg = async (u) => {
    try {
      const r = await fetch(u, { signal: AbortSignal.timeout(12000), headers: UA_HDR });
      if (r.status === 429) return { rateLimited: true };
      if (!r.ok) return { status: r.status };
      const buf = await r.arrayBuffer();
      return { ok: buf.byteLength > 0 };
    } catch (e) { return { timedOut: /timed out|abort/i.test(e.message || '') }; }
  };
  try {
    const lines = masterText.split('\n').map((x) => x.trim()).filter(Boolean);
    let plText = masterText, plUrl = masterUrl;
    const vi = lines.findIndex((l) => l.startsWith('#EXT-X-STREAM-INF'));
    if (vi >= 0) {
      const vUri = lines.slice(vi + 1).find((l) => !l.startsWith('#'));
      if (!vUri) return { ok: false };
      const vUrl = new URL(vUri, masterUrl).toString();
      const vr = await fetch(vUrl, { signal: AbortSignal.timeout(8000), headers: UA_HDR });
      if (vr.status === 429) return { ok: false, rateLimited: true };
      if (!vr.ok) return { ok: false };
      plText = await vr.text(); plUrl = vUrl;
      if (!plText.startsWith('#EXTM3U')) return { ok: false };
    }
    const segs = plText.split('\n').map((x) => x.trim()).filter((l) => l && !l.startsWith('#'));
    if (!segs.length) return { ok: false };
    const urls = [...new Set([segs[Math.floor(segs.length / 2)], segs[segs.length - 1]].map((s) => new URL(s, plUrl).toString()))];
    const res = await Promise.all(urls.map(fetchSeg));
    if (res.some((r) => r.ok)) return { ok: true };
    if (res.some((r) => r.rateLimited)) return { ok: false, rateLimited: true };
    if (res.some((r) => r.timedOut)) return { ok: false, timedOut: true };
    return { ok: false };
  } catch (e) { return { ok: false, timedOut: /timed out|abort/i.test(e.message || '') }; }
}
async function argosResolve194(id) {
  const key = id + '/stream', now = Date.now();
  const hit = argosCache.get(key);
  if (hit && now - hit.at < 60000) {
    try { return { ok: hit.status === 200, status: hit.status, data: JSON.parse(hit.body.toString('utf8')) }; } catch (e) { return { ok: false, status: hit.status, data: null }; }
  }
  let r = null, lastErr = null;
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      r = await fetch('https://argosatlas.com/api/cam/' + id + '/stream', { signal: AbortSignal.timeout(8000), headers: UA_HDR });
      if (r.ok || (r.status !== 502 && r.status !== 503 && r.status !== 504)) break;
      lastErr = new Error('upstream HTTP ' + r.status);
    } catch (e) { lastErr = e; r = null; }
    await new Promise((res2) => setTimeout(res2, 400));
  }
  if (!r) return { ok: false, status: 0, data: null, err: lastErr };
  const ct = r.headers.get('content-type') || 'application/json';
  const buf = Buffer.from(await r.arrayBuffer());
  if (r.ok) argosCache.set(key, { at: now, status: r.status, ct, body: buf });
  let data = null; try { data = JSON.parse(buf.toString('utf8')); } catch (e) {}
  return { ok: r.ok, status: r.status, data };
}
async function checkOneLive194(id) {
  const now = Date.now();
  const hit = liveVerdict194.get(id);
  if (hit) { const ttl = hit.live === null ? 30 * 1000 : 30 * 60 * 1000; if (now - hit.at < ttl) return { id, live: hit.live, kind: hit.kind, reason: hit.reason }; }
  let out;
  try {
    const rs = await argosResolve194(id);
    if (rs.status === 429) out = { live: null, kind: null, reason: 'rate_limited' };
    else if (!rs.ok || !rs.data) { const _to = !!(rs.err && /timed out|abort/i.test(rs.err.message || '')); const _r = rs.status === 404 ? 'origin' : (_to ? 'timeout' : 'origin'); out = { live: _to ? null : false, kind: null, reason: _r }; }
    else if (rs.data.kind === 'youtube' && (rs.data.embed || rs.data.stream)) out = { live: true, kind: 'youtube', reason: 'youtube' };
    else if (rs.data.kind === 'hls' && rs.data.stream) {
      const masterUrl = rs.data.stream.startsWith('/') ? 'https://argosatlas.com' + rs.data.stream : rs.data.stream;
      try {
        const m = await fetch(masterUrl, { signal: AbortSignal.timeout(12000), headers: UA_HDR });
        if (m.status === 429) out = { live: null, kind: 'hls', reason: 'rate_limited' };
        else if (!m.ok) out = { live: false, kind: 'hls', reason: 'origin' };
        else {
          const txt = await m.text();
          if (!txt.startsWith('#EXTM3U')) { out = { live: false, kind: 'hls', reason: 'origin' }; }
          else { const seg = await probeHlsSegment194(txt, masterUrl); out = seg.ok ? { live: true, kind: 'hls', reason: 'master-ok' } : (seg.rateLimited ? { live: null, kind: 'hls', reason: 'rate_limited' } : (seg.timedOut ? { live: null, kind: 'hls', reason: 'timeout' } : { live: false, kind: 'hls', reason: 'segment' })); }
        }
      } catch (e) { const _to = /timed out|abort/i.test(e.message || ''); out = { live: _to ? null : false, kind: 'hls', reason: _to ? 'timeout' : 'origin' }; }
    } else if (rs.data.stream === null || rs.data.kind === null) out = { live: false, kind: 'image', reason: 'image' };
    else out = { live: false, kind: rs.data.kind || null, reason: 'origin' };
  } catch (e) { out = { live: null, kind: null, reason: 'timeout' }; }
  liveVerdict194.set(id, { at: now, live: out.live, kind: out.kind, reason: out.reason });
  return { id, live: out.live, kind: out.kind, reason: out.reason };
}
async function checkArgosLive194(ids) {
  const out = new Array(ids.length);
  let next = 0;
  const workers = Array.from({ length: Math.min(10, ids.length) }, async () => {
    while (next < ids.length) { const i = next++; out[i] = await checkOneLive194(ids[i]); }
  });
  await Promise.all(workers);
  return out;
}

// ===== v19.3: index.html pre-gzip (3,3 MB -> ~343 KB; payload awal <1 MB) =====
let indexGz = null;
try { indexGz = zlib.gzipSync(fs.readFileSync(path.join(__dirname, 'index.html')), { level: 6 }); } catch (e) { console.log('index gzip gagal:', e.message); }

// ===== v19.3: Argos viewport API (lazy — client tidak lagi mengunduh 22,8 MB sekaligus) =====
const ARGOS_STATS = { total: 232817, unique: 211344, base: 5470, grand: 216814, dunia: 215543, media: { image: 202254, stream: 27977, youtube: 2586 }, generated: '2026-12-03T08:34:58+00:00' };
let argosRowsDedup = null;
function argosDeduped() {
  if (argosRowsDedup) return argosRowsDedup;
  if (!argosBuf) return [];
  const rows = JSON.parse(argosBuf.toString('utf8'));
  const seenIds = new Set(), seenKeys = new Set(), out = [];
  for (let i = 0; i < rows.length; i++) {
    const row = rows[i], id = row[0], nm = row[1], la = row[2], ln = row[3];
    if (!Number.isFinite(la) || !Number.isFinite(ln) || (la === 0 && ln === 0)) continue;
    const k = nm + '|' + Number(la).toFixed(4) + '|' + Number(ln).toFixed(4);
    if (seenIds.has(id) || seenKeys.has(k)) continue;
    seenIds.add(id); seenKeys.add(k);
    const r2 = row.slice(); r2.push(i); out.push(r2); // r2[8] = indeks asli (id CAMERAS = 100001+i)
  }
  argosRowsDedup = out;
  return out;
}


let flightCache = { key: '', at: 0, data: null };
const windCache = new Map();
function sendJson(res, code, obj) { res.writeHead(code, { 'Content-Type': 'application/json' }); res.end(JSON.stringify(obj)); }

// ===== SSE state + pollers =====
const sseClients = new Set();
const flightSubs = new Map();
let quakeCache = { at: 0, data: null, hash: '' };
const UA_HDR = { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0 Safari/537.36', 'Accept': 'application/json' };
function broadcast(ev, data) { const msg = 'event: ' + ev + '\ndata: ' + JSON.stringify(data) + '\n\n'; for (const c of sseClients) { try { c.res.write(msg); } catch (e) {} } }
async function pushFlights(key) {
  const sub = flightSubs.get(key); if (!sub) return;
  try {
    const resp = await fetch('https://api.adsb.lol/v2/point/' + sub.la + '/' + sub.ln + '/' + sub.ds, { signal: AbortSignal.timeout(15000), headers: UA_HDR });
    if (!resp.ok) return;
    const d = await resp.json();
    sub.last = d.ac || [];
    const msg = 'event: flights\ndata: ' + JSON.stringify({ ac: sub.last }) + '\n\n';
    for (const c of sub.clients) { try { c.res.write(msg); } catch (e) {} }
  } catch (e) {}
}
async function refreshQuakes() {
  const out = [];
  try {
    const r = await fetch('https://earthquake.usgs.gov/earthquakes/feed/v1.0/summary/2.5_day.geojson', { signal: AbortSignal.timeout(12000), headers: UA_HDR });
    const d = await r.json();
    for (const f of (d.features || []).slice(0, 250)) out.push({ lat: f.geometry.coordinates[1], lng: f.geometry.coordinates[0], mag: f.properties.mag, place: f.properties.place, time: f.properties.time, depth: Math.round(f.geometry.coordinates[2] || 0), src: 'USGS' });
  } catch (e) {}
  const bmkg = async (path, latest) => {
    try {
      const r = await fetch('https://data.bmkg.go.id/DataMKG/TEWS/' + path, { signal: AbortSignal.timeout(10000), headers: UA_HDR });
      const d = await r.json();
      for (const g of [].concat(d.Infogempa.gempa || [])) {
        const [la, ln] = String(g.Coordinates || '').split(',').map(Number);
        if (!isFinite(la)) continue;
        out.push({ lat: la, lng: ln, mag: parseFloat(g.Magnitude) || 0, place: g.Wilayah || g.Dirasakan || 'Indonesia', time: Date.parse(g.DateTime) || Date.now(), depth: parseInt(g.Kedalaman) || null, src: 'BMKG', latest: !!latest });
      }
    } catch (e) {}
  };
  await Promise.all([bmkg('autogempa.json', true), bmkg('gempaterkini.json', false), bmkg('gempadirasakan.json', false)]);
  const seen = new Set(); const merged = [];
  for (const q of out) { const k = q.src + '|' + q.lat.toFixed(2) + '|' + q.lng.toFixed(2) + '|' + Math.floor(q.time / 60000); if (seen.has(k)) continue; seen.add(k); merged.push(q); }
  merged.sort((a, b) => b.time - a.time);
  const top = merged.slice(0, 300);
  const hash = top.map((q) => q.src + q.time + q.mag).join(';');
  quakeCache = { at: Date.now(), data: top, hash };
  if (hash !== refreshQuakes._last) { refreshQuakes._last = hash; broadcast('quakes', top); }
}
refreshQuakes._last = '';
setTimeout(() => { refreshQuakes().catch(() => {}); }, 5000);
setInterval(() => { refreshQuakes().catch(() => {}); }, 120000);


// ===== V12: TransJakarta (port fitur trafik.live) =====
// Bridge WebSocket -> SSE: satu koneksi ke wss://trafik.live/api/live, diteruskan apa adanya.
// Data statis (halte/rute/pola) disajikan dari tj-static.json + tj-patterns.json di folder ini,
// disegarkan otomatis bila versi di /api/meta berubah (cek saat start + tiap 12 jam).
const tjState = { feed: null, info: new Map(), pos: new Map(), wsUp: false, ver: '' };
function tjSnapMsg() {
  return { kind: 'snap', feed: tjState.feed, info: Array.from(tjState.info.values()), pos: Array.from(tjState.pos.values()) };
}
function tjApply(m) {
  if (!m || typeof m !== 'object') return;
  if (m.t === 'hello') { tjState.feed = m.feed || null; if (m.static) tjState.ver = m.static; broadcast('tj', { kind: 'hello', feed: tjState.feed }); }
  else if (m.t === 'snap') {
    tjState.info = new Map((m.info || []).map((x) => [x && x.id, x])); tjState.info.delete(undefined);
    tjState.pos = new Map((m.pos || []).map((x) => [x && x.id, x])); tjState.pos.delete(undefined);
    broadcast('tj', { kind: 'snap', feed: tjState.feed, info: m.info || [], pos: m.pos || [] });
  } else if (m.t === 'delta') {
    for (const x of (m.info || [])) if (x && x.id) tjState.info.set(x.id, x);
    for (const x of (m.pos || [])) if (x && x.id) tjState.pos.set(x.id, x);
    for (const id of (m.rm || [])) { tjState.info.delete(id); tjState.pos.delete(id); }
    broadcast('tj', { kind: 'delta', info: m.info || [], pos: m.pos || [], rm: m.rm || [] });
  }
}
let tjWsRetry = 0;
function tjConnect() {
  if (typeof WebSocket === 'undefined') { return; }
  let ws;
  try { ws = new WebSocket('wss://trafik.live/api/live'); } catch (e) { setTimeout(tjConnect, 30000); return; }
  const guard = setTimeout(() => { try { ws.close(); } catch (e) {} }, 15000);
  ws.onopen = () => { clearTimeout(guard); tjWsRetry = 0; tjState.wsUp = true; };
  ws.onmessage = (ev) => { try { tjApply(JSON.parse(typeof ev.data === 'string' ? ev.data : '')); } catch (e) {} };
  ws.onclose = () => { tjState.wsUp = false; tjWsRetry = Math.min(tjWsRetry + 1, 6); setTimeout(tjConnect, 5000 * tjWsRetry + 3000); };
  ws.onerror = () => { try { ws.close(); } catch (e) {} };
}
setTimeout(tjConnect, 4000);
async function tjRefreshStatic() {
  try {
    const m = await (await fetch('https://trafik.live/api/meta', { signal: AbortSignal.timeout(15000), headers: UA_HDR })).json();
    if (!m || !m.static || m.static === tjState.ver) return;
    const st = await (await fetch('https://trafik.live' + m.staticUrl, { signal: AbortSignal.timeout(60000), headers: UA_HDR })).json();
    const pa = await (await fetch('https://trafik.live' + m.patternsUrl, { signal: AbortSignal.timeout(60000), headers: UA_HDR })).json();
    if (!st.routes || !st.halte || !pa.trips) return;
    // pertahankan flag 'cam' (kedekatan CCTV) per rute dari file lama
    let oldCam = {};
    try { const old = JSON.parse(fs.readFileSync(path.join(__dirname, 'tj-static.json'), 'utf8')); for (const r of (old.routes || [])) oldCam[r.id] = r.cam || 0; } catch (e) {}
    const routes = st.routes.map((r) => ({ ...r, cam: oldCam[r.id] || 0 }));
    const halte = st.halte.map((h) => ({ id: h.id, name: h.name, lat: Math.round(h.lat * 1e5) / 1e5, lng: Math.round(h.lng * 1e5) / 1e5, r: h.r, brt: !!h.brt }));
    const shapes = {}; for (const s of st.shapes) shapes[s.id] = { r: s.route, d: s.dir || 0, p: s.p };
    const routePatterns = {}; for (const [pid, sid] of Object.entries(st.trips || {})) { const sh = shapes[sid]; if (sh) (routePatterns[sh.r] = routePatterns[sh.r] || []).push(pid); }
    for (const k of Object.keys(routePatterns)) routePatterns[k].sort();
    const w = (name, obj) => { const tmp = path.join(__dirname, name + '.tmp'); fs.writeFileSync(tmp, JSON.stringify(obj)); fs.renameSync(tmp, path.join(__dirname, name)); };
    w('tj-static.json', { v: m.static, routes, halte });
    w('tj-patterns.json', { v: m.static, trips: pa.trips, tripShape: st.trips, shapes, routePatterns });
    tjState.ver = m.static;
    console.log('TJ statis diperbarui ke', m.static);
  } catch (e) {}
}
setTimeout(tjRefreshStatic, 20000);
setInterval(tjRefreshStatic, 12 * 3600 * 1000);
const tjHalteCache = new Map();
const tjGeoCache = new Map();


// ===== V13: Titik Api KLHK (SiPongi via GoodStats) =====
// Panen berkala dataset titik api Indonesia yang diterbitkan GoodStats (sumber dasar:
// SiPongi+ Ditjen Gakkum Kementerian Kehutanan; olahan citra FIRMS NASA MODIS/SNPP/NOAA20).
// Rantai panen: halaman -> bundle index-*.js -> chunk hotspots-*.js. Nama file ber-hash dan
// berubah tiap rilis, jadi ditemukan via regex (tidak di-hardcode). Chunk diparse lewat
// pernyataan export{}-nya sehingga tahan perubahan nama variabel minified.
// Cache terakhir selalu dipertahankan bila panen gagal. Segar saat start + tiap 6 jam.
let hsCache = { at: 0, data: null };
function hsParseChunk(src) {
  const m = src.match(/export\s*\{([^}]*)\}\s*;?\s*$/);
  if (!m) throw new Error('export tidak ditemukan');
  const map = {};
  for (const part of m[1].split(',')) {
    const mm = part.trim().match(/^([A-Za-z_$][\w$]*)(?:\s+as\s+([A-Za-z_$][\w$]*))?$/);
    if (mm) map[mm[2] || mm[1]] = mm[1];
  }
  for (const k of ['hotspots', 'areas', 'window']) if (!map[k]) throw new Error('export ' + k + ' hilang');
  const body = src.slice(0, m.index) + '\n;return { hotspots: ' + map.hotspots + ', areas: ' + map.areas + ', window: ' + map.window + ' };';
  const d = new Function(body)();
  if (!d || !Array.isArray(d.hotspots) || !Array.isArray(d.areas)) throw new Error('struktur data berubah');
  return d;
}
const HS_HDR = { 'User-Agent': UA_HDR['User-Agent'], 'Accept': 'text/html,application/xhtml+xml,application/javascript,*/*;q=0.8' };
async function hsHarvest() {
  const page = await (await fetch('https://goodstats.id/pantau/sebaran-titik-api', { signal: AbortSignal.timeout(20000), headers: HS_HDR })).text();
  const im = page.match(/assets\/index-[A-Za-z0-9_-]+\.js/);
  if (!im) throw new Error('bundle index tidak ditemukan');
  const app = await (await fetch('https://goodstats.id/pantau/' + im[0], { signal: AbortSignal.timeout(30000), headers: HS_HDR })).text();
  const hm = app.match(/hotspots-[A-Za-z0-9_-]+\.js/);
  if (!hm) throw new Error('chunk hotspots tidak ditemukan');
  const chunk = await (await fetch('https://goodstats.id/pantau/assets/' + hm[0], { signal: AbortSignal.timeout(45000), headers: HS_HDR })).text();
  const d = hsParseChunk(chunk);
  const confIdx = { low: 0, medium: 1, high: 2 };
  const satIdx = {}; const sats = [];
  const areas = d.areas.map((a) => ({ p: a.province || '', r: a.regency || '', d: a.district || '', v: a.village || '', i: a.island || '' }));
  const pts = [];
  const byConf = { low: 0, medium: 0, high: 0 }; const provCount = {};
  for (const h of d.hotspots) {
    if (!h || !isFinite(h.latitude) || !isFinite(h.longitude)) continue;
    let si = satIdx[h.satellite]; if (si === undefined) { si = sats.length; satIdx[h.satellite] = si; sats.push(h.satellite); }
    const ci = confIdx[h.confidence] !== undefined ? confIdx[h.confidence] : 1;
    if (ci === 0) byConf.low++; else if (ci === 2) byConf.high++; else byConf.medium++;
    const a = areas[h.areaId]; if (a && a.p) provCount[a.p] = (provCount[a.p] || 0) + 1;
    pts.push([Math.round(h.latitude * 1e5) / 1e5, Math.round(h.longitude * 1e5) / 1e5, h.detectedAt || '', si, ci, (h.areaId | 0)]);
  }
  const topProv = Object.entries(provCount).sort((a, b) => b[1] - a[1]).slice(0, 8);
  hsCache = { at: Date.now(), data: { source: 'SiPongi+ KLHK via GoodStats', window: d.window || null, count: pts.length, byConf, sats, topProv, areas, pts } };
  console.log('HS titik api dipanen:', pts.length, 'titik; jendela s.d.', d.window && d.window.to);
}
function hsRefresh() { hsHarvest().catch((e) => console.log('HS panen gagal (cache dipertahankan):', e.message)); }
setTimeout(hsRefresh, 15000);
setInterval(hsRefresh, 6 * 3600 * 1000);


const server = http.createServer(async (req, res) => {
  const u = new URL(req.url, 'http://localhost');
  res.setHeader('Access-Control-Allow-Origin', '*');
  if (req.method === 'OPTIONS') { res.writeHead(204); return res.end(); }

  if (u.pathname === '/' || u.pathname === '/index.html') {
    const ae = req.headers['accept-encoding'] || '';
    if (ae.includes('gzip') && indexGz) { res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', 'Content-Encoding': 'gzip', 'Cache-Control': 'no-cache' }); return res.end(indexGz); }
    const file = path.join(__dirname, 'index.html');
    res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-cache' });
    return fs.createReadStream(file).pipe(res);
  }
  if (u.pathname === '/api/health') {
    res.writeHead(200, { 'Content-Type': 'application/json' });
    return res.end(JSON.stringify({ ok: true, service: 'cctv-lalu-lintas', allowHosts: ALLOW_HOSTS.size }));
  }
  if (u.pathname === '/api/proxy/stream') {
    const target = u.searchParams.get('url');
    if (!target) { res.writeHead(400); return res.end('missing url'); }
    let t;
    try { t = new URL(target); } catch { res.writeHead(400); return res.end('bad url'); }
    if (t.protocol !== 'https:' || !ALLOW_HOSTS.has(t.host)) {
      res.writeHead(403); return res.end('host not in allowlist');
    }
    try {
      const up = await fetch(t.toString(), {
        headers: { 'User-Agent': 'Mozilla/5.0 (compatible; CCTVProxy/1.0)', 'Referer': t.origin + '/' },
        redirect: 'follow',
        signal: AbortSignal.timeout(45000),
      });
      const ct = up.headers.get('content-type') || '';
      const isPlaylist = ct.includes('mpegurl') || t.pathname.endsWith('.m3u8');
      if (isPlaylist) {
        let text = await up.text();
        const base = t.toString();
        const proxify = (raw) => {
          try {
            const abs = new URL(raw, base).toString();
            const ah = new URL(abs);
            if (ah.protocol !== 'https:' || !ALLOW_HOSTS.has(ah.host)) return raw;
            return '/api/proxy/stream?url=' + encodeURIComponent(abs);
          } catch { return raw; }
        };
        text = text.split('\n').map(line => {
          const s = line.trim();
          if (!s) return line;
          if (s.startsWith('#')) {
            return line.replace(/URI="([^"]+)"/g, (m, g1) => 'URI="' + proxify(g1) + '"');
          }
          return proxify(s);
        }).join('\n');
        res.writeHead(200, { 'Content-Type': 'application/vnd.apple.mpegurl', 'Cache-Control': 'no-cache' });
        return res.end(text);
      }
      res.writeHead(up.status, { 'Content-Type': ct || 'application/octet-stream', 'Cache-Control': 'no-cache' });
      if (!up.body) return res.end();
      const reader = up.body.getReader();
      while (true) { const { done, value } = await reader.read(); if (done) break; res.write(Buffer.from(value)); }
      return res.end();
    } catch (e) {
      if (!res.headersSent) { res.writeHead(502); return res.end('upstream error: ' + e.message); } try { res.end(); } catch (_) {} return;
    }
  }
  // Vendor statics (YOLOX model for in-browser CCTV AI)
  if (u.pathname.startsWith('/vendor/')) {
    const fp = path.normalize(path.join(__dirname, u.pathname));
    if (!fp.startsWith(path.join(__dirname, 'vendor'))) { res.writeHead(403); res.end('forbidden'); return; }
    fs.readFile(fp, (err, data) => {
      if (err) { res.writeHead(404); res.end('not found'); return; }
      // v19.1: MIME benar per ekstensi — Chrome menolak stylesheet/script yang
      // disajikan application/octet-stream (leaflet.css 0 rule -> pane/marker
      // position:static -> pin jatuh ~1500px di bawah posisi benar).
      const MIME = { '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8', '.json': 'application/json; charset=utf-8', '.map': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.gif': 'image/gif', '.svg': 'image/svg+xml', '.woff': 'font/woff', '.woff2': 'font/woff2', '.ttf': 'font/ttf', '.otf': 'font/otf' };
      const ct = MIME[path.extname(fp).toLowerCase()] || 'application/octet-stream';
      res.writeHead(200, { 'Content-Type': ct, 'Cache-Control': 'public, max-age=86400' });
      res.end(data);
    });
    return;
  }

  // NASA FIRMS active fires (VIIRS 24h CSV, cached 30 min, capped)
  if (u.pathname === '/api/layers/fires') {
    const now = Date.now();
    if (firesCache.data && now - firesCache.at < 30 * 60 * 1000 && u.searchParams.get('warm') !== '1') { sendJson(res, 200, firesCache.data); return; }
    try {
      const resp = await fetch('https://firms.modaps.eosdis.nasa.gov/data/active_fire/suomi-npp-viirs-c2/csv/SUOMI_VIIRS_C2_Global_24h.csv');
      if (!resp.ok) throw new Error('FIRMS HTTP ' + resp.status);
      const csv = await resp.text();
      const lines = csv.split('\n'); const pts = [];
      const stride = Math.max(1, Math.floor((lines.length - 1) / 15000));
      for (let i = 1; i < lines.length && pts.length < 15000; i += stride) {
        const c = lines[i].split(',');
        if (c.length < 13) continue;
        const lat = parseFloat(c[0]), lng = parseFloat(c[1]);
        if (!isFinite(lat) || !isFinite(lng)) continue;
        pts.push({ lat, lng, b: parseFloat(c[2]) || 0, dn: c[12] || 'D' });
      }
      firesCache = { at: now, data: pts };
      try { broadcast('fires', { count: pts.length, at: now }); } catch (e) {}
      sendJson(res, 200, pts);
    } catch (e) { sendJson(res, 502, { error: 'FIRMS fetch failed' }); }
    return;
  }


  // ADS-B live flights via adsb.lol (upstream sends no CORS headers -> proxied, 30 s cache)
  if (u.pathname === '/api/layers/flights') {
    const lat = parseFloat(u.searchParams.get('lat')), lng = parseFloat(u.searchParams.get('lng'));
    let dist = parseInt(u.searchParams.get('dist') || '60', 10);
    if (!isFinite(lat) || !isFinite(lng)) { sendJson(res, 400, { error: 'lat/lng wajib' }); return; }
    if (!isFinite(dist) || dist < 1) dist = 60; if (dist > 250) dist = 250;
    const key = lat.toFixed(1) + ',' + lng.toFixed(1) + ',' + dist;
    const now = Date.now();
    if (flightCache.key === key && now - flightCache.at < 30000) { sendJson(res, 200, flightCache.data); return; }
    try {
      const resp = await fetch('https://api.adsb.lol/v2/point/' + lat + '/' + lng + '/' + dist, { signal: AbortSignal.timeout(15000), headers: { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0 Safari/537.36', 'Accept': 'application/json' } });
      if (!resp.ok) throw new Error('adsb HTTP ' + resp.status);
      const data = await resp.json();
      flightCache = { key, at: now, data };
      sendJson(res, 200, data);
    } catch (e) { sendJson(res, 502, { error: 'ADS-B fetch failed' }); }
    return;
  }


  // Wind grid via Open-Meteo (batched, 10-min cache). Returns [{lat,lng,spd,dir,gust}]
  if (u.pathname === '/api/layers/wind') {
    const S = parseFloat(u.searchParams.get('s')), W = parseFloat(u.searchParams.get('w'));
    const N = parseFloat(u.searchParams.get('n')), E = parseFloat(u.searchParams.get('e'));
    if (![S, W, N, E].every(isFinite)) { sendJson(res, 400, { error: 'bbox wajib' }); return; }
    const key = [S, W, N, E].map((x) => x.toFixed(1)).join(',');
    const now = Date.now();
    const hit = windCache.get(key);
    if (hit && now - hit.at < 10 * 60 * 1000) { sendJson(res, 200, hit.data); return; }
    try {
      const NX = 6, NY = 4, lats = [], lngs = [];
      for (let j = 0; j < NY; j++) for (let i = 0; i < NX; i++) {
        lats.push((S + (N - S) * (NY === 1 ? 0.5 : j / (NY - 1))).toFixed(3));
        lngs.push((W + (E - W) * (NX === 1 ? 0.5 : i / (NX - 1))).toFixed(3));
      }
      const om = 'https://api.open-meteo.com/v1/forecast?latitude=' + lats.join(',') + '&longitude=' + lngs.join(',') + '&current=wind_speed_10m,wind_direction_10m,wind_gusts_10m';
      const resp = await fetch(om, { signal: AbortSignal.timeout(20000), headers: { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0 Safari/537.36', 'Accept': 'application/json' } });
      if (!resp.ok) throw new Error('Open-Meteo HTTP ' + resp.status);
      const raw = await resp.json();
      const arr = Array.isArray(raw) ? raw : [raw];
      const pts = arr.filter((x) => x && x.current).map((x) => ({ lat: x.latitude, lng: x.longitude, spd: Math.round(x.current.wind_speed_10m || 0), dir: x.current.wind_direction_10m || 0, gust: Math.round(x.current.wind_gusts_10m || 0) }));
      windCache.set(key, { at: now, data: pts });
      sendJson(res, 200, pts);
    } catch (e) { sendJson(res, 502, { error: 'wind fetch failed' }); }
    return;
  }


  // ===== SSE live hub: quakes broadcast, per-area flight subs, fires meta =====
  if (u.pathname === '/api/layers/quakes') {
    if (!quakeCache.data) refreshQuakes().catch(() => {});
    sendJson(res, 200, quakeCache.data || []);
    return;
  }
  if (u.pathname === '/api/sse') {
    res.writeHead(200, { 'Content-Type': 'text/event-stream', 'Cache-Control': 'no-cache', 'Connection': 'keep-alive', 'X-Accel-Buffering': 'no' });
    const client = { res, fltKey: null };
    sseClients.add(client);
    const send = (ev, data) => { try { res.write('event: ' + ev + '\ndata: ' + JSON.stringify(data) + '\n\n'); } catch (e) {} };
    send('hello', { v: 9, ts: Date.now() });
    if (quakeCache.data) send('quakes', quakeCache.data);
    send('tj', { kind: 'hello', feed: tjState.feed });
    if (tjState.pos.size) send('tj', tjSnapMsg());
    const flt = u.searchParams.get('flt');
    if (flt) {
      const [la, ln, ds] = flt.split(',').map(Number);
      if (isFinite(la) && isFinite(ln)) {
        const key = la.toFixed(1) + ',' + ln.toFixed(1) + ',' + (isFinite(ds) ? Math.min(250, Math.max(10, ds)) : 60);
        client.fltKey = key;
        let sub = flightSubs.get(key);
        if (!sub) { sub = { clients: new Set(), timer: null, la, ln, ds: isFinite(ds) ? ds : 60 }; flightSubs.set(key, sub); pushFlights(key); sub.timer = setInterval(() => pushFlights(key), 30000); }
        sub.clients.add(client);
        if (sub.last) send('flights', { ac: sub.last });
      }
    }
    const hb = setInterval(() => { try { res.write(': hb\n\n'); } catch (e) {} }, 25000);
    req.on('close', () => {
      clearInterval(hb); sseClients.delete(client);
      if (client.fltKey) { const sub = flightSubs.get(client.fltKey); if (sub) { sub.clients.delete(client); if (!sub.clients.size) { clearInterval(sub.timer); flightSubs.delete(client.fltKey); } } }
    });
    return;
  }


  // ===== V12: endpoint TransJakarta =====
  if (u.pathname === '/api/tj/static' || u.pathname === '/api/tj/patterns') {
    const fp = path.join(__dirname, u.pathname === '/api/tj/static' ? 'tj-static.json' : 'tj-patterns.json');
    fs.readFile(fp, (err, data) => {
      if (err) { sendJson(res, 503, { error: 'data TJ belum siap' }); return; }
      res.writeHead(200, { 'Content-Type': 'application/json', 'Cache-Control': 'public, max-age=3600' });
      res.end(data);
    });
    return;
  }
  if (u.pathname === '/api/tj/feed') {
    sendJson(res, 200, { wsUp: tjState.wsUp, feed: tjState.feed, buses: tjState.pos.size, ver: tjState.ver });
    return;
  }
  if (u.pathname.startsWith('/api/tj/halte/')) {
    const id = decodeURIComponent(u.pathname.slice('/api/tj/halte/'.length));
    if (!/^[A-Za-z0-9._-]+$/.test(id)) { sendJson(res, 400, { error: 'id halte tidak valid' }); return; }
    const now = Date.now(), hit = tjHalteCache.get(id);
    if (hit && now - hit.at < 8000) { sendJson(res, 200, hit.data); return; }
    try {
      const r = await fetch('https://trafik.live/api/halte/' + encodeURIComponent(id), { signal: AbortSignal.timeout(12000), headers: UA_HDR });
      const d = await r.json();
      tjHalteCache.set(id, { at: now, data: d });
      sendJson(res, 200, d);
    } catch (e) { sendJson(res, 200, { id, arrivals: [], error: 'sumber kedatangan tidak terjangkau' }); }
    return;
  }
  if (u.pathname === '/api/tj/geo') {
    const q = (u.searchParams.get('q') || '').trim();
    if (q.length < 3) { sendJson(res, 200, []); return; }
    const key = q.toLowerCase(), now = Date.now(), hit = tjGeoCache.get(key);
    if (hit && now - hit.at < 60000) { sendJson(res, 200, hit.data); return; }
    try {
      const url = 'https://nominatim.openstreetmap.org/search?format=jsonv2&limit=5&countrycodes=id&viewbox=106.55,6.05,107.15,-6.55&bounded=0&q=' + encodeURIComponent(q);
      const r = await fetch(url, { signal: AbortSignal.timeout(12000), headers: { 'User-Agent': 'MagicEye/12 (personal traffic dashboard)', 'Accept': 'application/json' } });
      const raw = await r.json();
      const out = (Array.isArray(raw) ? raw : []).map((x) => ({ name: x.display_name, lat: parseFloat(x.lat), lng: parseFloat(x.lon), type: x.type || '', cls: x.class || '' })).filter((x) => isFinite(x.lat));
      tjGeoCache.set(key, { at: now, data: out });
      sendJson(res, 200, out);
    } catch (e) { sendJson(res, 200, []); }
    return;
  }


  // ===== V13: endpoint Titik Api KLHK =====
  if (u.pathname === '/api/layers/hotspots') {
    if (!hsCache.data) { hsRefresh(); sendJson(res, 503, { error: 'data titik api belum siap, coba lagi sebentar' }); return; }
    sendJson(res, 200, hsCache.data);
    return;
  }



  // ===== v19-Argos: file fitur statis (snapshot 2026-12-03, allowlist nama) =====
  if (u.pathname.startsWith('/api/argos/feat/')) {
    const fname = u.pathname.slice('/api/argos/feat/'.length);
    const allowed = new Set(['estrechos','frontlines','frontlines-world','tv-canales','puertos','overlays','regions-index']);
    if (!allowed.has(fname)) { res.writeHead(404); return res.end('unknown feature'); }
    try {
      const fb = fs.readFileSync(path.join(__dirname, 'features', fname + '.json'));
      const ae = req.headers['accept-encoding'] || '';
      if (ae.includes('gzip')) { res.writeHead(200, {'Content-Type': 'application/json; charset=utf-8', 'Content-Encoding': 'gzip', 'Cache-Control': 'public, max-age=3600'}); return res.end(zlib.gzipSync(fb, {level: 6})); }
      res.writeHead(200, {'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'public, max-age=3600'});
      return res.end(fb);
    } catch (e) { res.writeHead(503); return res.end('feature not ready'); }
  }


  // ===== v19.3: Argos stats + viewport/search (lazy loading) =====
  if (u.pathname === '/api/argos-stats') {
    res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'public, max-age=3600' });
    return res.end(JSON.stringify({ ...ARGOS_STATS, byCat: argosByCat194() }));
  }
  if (u.pathname === '/api/argos-cameras' && (u.searchParams.has('bbox') || u.searchParams.has('q'))) {
    if (!argosBuf) { res.writeHead(503, { 'Content-Type': 'application/json' }); return res.end(JSON.stringify({ error: 'argos-cameras.json belum siap' })); }
    try {
      const rows = argosDeduped();
      const ae = req.headers['accept-encoding'] || '';
      const send193 = (obj) => {
        const body = JSON.stringify(obj);
        if (ae.includes('gzip')) { res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8', 'Content-Encoding': 'gzip', 'Cache-Control': 'public, max-age=300' }); return res.end(zlib.gzipSync(body, { level: 6 })); }
        res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'public, max-age=300' });
        return res.end(body);
      };
      const q = (u.searchParams.get('q') || '').trim().toLowerCase();
      if (q.length >= 2) {
        const out = []; let total = 0;
        for (const row of rows) { if (String(row[1]).toLowerCase().includes(q)) { total++; if (out.length < 200) out.push(row); } }
        return send193({ rows: out, total, capped: total > out.length, stats: ARGOS_STATS });
      }
      const bb = (u.searchParams.get('bbox') || '').split(',').map(Number);
      if (bb.length !== 4 || bb.some((v) => !Number.isFinite(v)) || bb[0] > bb[2] || bb[1] > bb[3]) {
        res.writeHead(400, { 'Content-Type': 'application/json' });
        return res.end(JSON.stringify({ error: 'bbox harus minLon,minLat,maxLon,maxLat (min<=max)' }));
      }
      const limit = Math.min(8000, Math.max(1, parseInt(u.searchParams.get('limit') || '5000', 10) || 5000));
      const out = []; let total = 0;
      for (const row of rows) {
        const la = row[2], ln = row[3];
        if (ln >= bb[0] && ln <= bb[2] && la >= bb[1] && la <= bb[3]) { total++; if (out.length < limit) out.push(row); }
      }
      return send193({ rows: out, total, capped: total > out.length, stats: ARGOS_STATS });
    } catch (e) {
      res.writeHead(500, { 'Content-Type': 'application/json' });
      return res.end(JSON.stringify({ error: String((e && e.message) || e) }));
    }
  }

  // ===== v19-Argos: data kamera (gzip bila diminta) =====
  if (u.pathname === '/api/argos-cameras') {
    if (!argosBuf) { res.writeHead(503, { 'Content-Type': 'application/json' }); return res.end(JSON.stringify({ error: 'argos-cameras.json belum siap' })); }
    const ae = req.headers['accept-encoding'] || '';
    if (ae.includes('gzip') && argosGz) { res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8', 'Content-Encoding': 'gzip', 'Cache-Control': 'public, max-age=3600' }); return res.end(argosGz); }
    res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'public, max-age=3600' });
    return res.end(argosBuf);
  }

  // ===== v19.4: cek liveness Argos (GET /api/argos-check?ids=a,b,... maks 80) =====
  if (u.pathname === '/api/argos-check') {
    const ids = (u.searchParams.get('ids') || '').split(',').map((x) => x.trim()).filter((x) => /^[0-9a-f]{12,32}$/.test(x)).slice(0, 80);
    if (!ids.length) { sendJson(res, 400, { error: 'ids wajib (hex 12-32, maks 80)' }); return; }
    const results = await checkArgosLive194(ids);
    sendJson(res, 200, { results, checkedAt: new Date().toISOString(), rateLimited: results.some((r) => r.reason === 'rate_limited') });
    return;
  }

  // ===== v19-Argos: proxy per-kamera (CORS Argos diblokir utk fetch browser langsung) =====
  const am = u.pathname.match(/^\/api\/argos\/cam\/([0-9a-f]{12,32})\/(stream|image|meta)$/);
  if (am) {
    const argosId = am[1], kind = am[2];
    const key = argosId + '/' + kind, now = Date.now();
    const ttl = kind === 'image' ? 110000 : kind === 'meta' ? 300000 : 60000; // stream: 60 dtk saja — URL /api/sp/ bertanda tangan & kedaluwarsa
    const hit = argosCache.get(key);
    if (hit && now - hit.at < ttl) { res.writeHead(hit.status, { 'Content-Type': hit.ct, 'Cache-Control': 'public, max-age=' + Math.floor(ttl / 1000) }); return res.end(hit.body); }
    // retry 1x: Argos kadang lambat/rate-limit sesaat (kasus 2026-12-03: 4x timeout 12 dtk beruntun, retry 1 mnt kemudian OK ~1 dtk)
    let r = null, lastErr = null;
    for (let attempt = 0; attempt < 2; attempt++) {
      try {
        r = await fetch('https://argosatlas.com/api/cam/' + argosId + '/' + kind, { signal: AbortSignal.timeout(12000), headers: UA_HDR });
        if (r.ok || (r.status !== 502 && r.status !== 503 && r.status !== 504)) break;
        lastErr = new Error('upstream HTTP ' + r.status);
      } catch (e) { lastErr = e; r = null; }
      await new Promise((res2) => setTimeout(res2, 400));
    }
    if (!r) { res.writeHead(502); return res.end('argos upstream error: ' + (lastErr && lastErr.message)); }
    try {
      const ct = r.headers.get('content-type') || (kind === 'image' ? 'application/octet-stream' : 'application/json');
      const buf = Buffer.from(await r.arrayBuffer());
      if (r.ok) argosCache.set(key, { at: now, status: r.status, ct, body: buf });
      res.writeHead(r.status, { 'Content-Type': ct, 'Cache-Control': 'public, max-age=' + Math.floor(ttl / 1000) });
      return res.end(buf);
    } catch (e) { res.writeHead(502); return res.end('argos upstream error: ' + e.message); }
  }

  res.writeHead(404); res.end('not found');
});
server.listen(PORT, () => {
  console.log('CCTV server jalan di http://localhost:' + PORT);
  const warm = () => fetch('http://127.0.0.1:' + PORT + '/api/layers/fires?warm=1').catch(() => {});
  setTimeout(warm, 3000);
  setInterval(warm, 25 * 60 * 1000);
});
