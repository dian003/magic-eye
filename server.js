// Magic Eye - CCTV Lalu Lintas & Intel Live Server + Vite SPA Middleware
const express = require('express');
const fs = require('fs');
const zlib = require('zlib');
const path = require('path');
const { registerOsirisRoutes } = require('./osiris-routes');

// Load local .env into process.env without overriding existing environment variables
try {
  const envPath = path.join(__dirname, '.env');
  if (fs.existsSync(envPath)) {
    for (const line of fs.readFileSync(envPath, 'utf8').split(/\r?\n/)) {
      const trimmed = line.trim();
      if (!trimmed || trimmed.startsWith('#')) continue;
      const eq = trimmed.indexOf('=');
      if (eq > 0) {
        const key = trimmed.slice(0, eq).trim();
        const val = trimmed.slice(eq + 1).trim().replace(/^["']|["']$/g, '');
        if (!(key in process.env)) process.env[key] = val;
      }
    }
  }
} catch (_) {}

const PORT = Number(process.env.PORT) || 3000;
const IS_PROD = process.env.NODE_ENV === 'production';
const CARTO_API_KEY = process.env.CARTO_API_KEY || '';

const ALLOW_HOSTS = new Set([
  "511in.org", "565c3c746b763.streamlock.net", "584b389d712f9.streamlock.net", "5b8d2cbe62ad6.streamlock.net",
  "601a43eea2819.streamlock.net", "601a55c88ec6d.streamlock.net", "61.40.94.13:1935", "6162417352ffd.streamlock.net",
  "637bef0325205.streamlock.net", "95.0.155.24", "ITSStreamingBR.dotd.la.gov", "ITSStreamingBR2.dotd.la.gov",
  "ITSStreamingNO.dotd.la.gov", "ITSstreamingbr2.dotd.la.gov", "atcs.tasikmalayakota.go.id", "balticlivecam.com",
  "bekasikota.go.id", "binamarga.pu.go.id", "bpjt.pu.go.id", "bsw.kotabogor.go.id", "cam.xcom.kz:8081",
  "camera.jtd.co.id", "camera.mics.kaiho.mlit.go.jp", "camera1.iticfoundation.org", "camerai1.iticfoundation.org",
  "camstreamer.com", "carcctv.daegu.go.kr", "cct.co.id", "cctv-dishub.tangerangkab.go.id", "cctv.asahankab.go.id",
  "cctv.bondowosokab.go.id", "cctv.citramarga.com", "cctv.ctptollways.com:2254", "cctv.dpuprkotang.info",
  "cctv.jogjaprov.go.id", "cctv.kkdm.co.id", "cctv.mms-corp.id", "cctv.balangankab.go.id", "cctv.paserkab.go.id",
  "cctv.dev.banyumaskab.go.id", "cctv.waskitabumiwira.com", "cctv.wikaserangpanimbang.com", "cctvc.freeway.gov.tw",
  "cctvjorrw1.com", "cctvn.freeway.gov.tw", "cctvn5.freeway.gov.tw", "cctvs.freeway.gov.tw", "cdn.cast-tv.com",
  "cityed1-winkcdn1.winkcdn.com", "d1wse1.its.nv.gov:443", "d1wse2.its.nv.gov:443", "d1wse3.its.nv.gov:443",
  "d1wse4.its.nv.gov:443", "d1wse5.its.nv.gov:443", "d2wse1.its.nv.gov:443", "d2wse2.its.nv.gov:443",
  "d3wse1.its.nv.gov:443", "digilive.rcs-rds.ro", "dimitrovgrad.biz", "dki-jkt.balitower.co.id:7028",
  "dvr.astrakhan.ru", "dvr2.astrakhan.ru", "dvr4.astrakhan.ru", "dvr5.astrakhan.ru", "edmontontrafficcam.com",
  "eofficev2.bekasikota.go.id", "extstream.hk-opt2.com", "g0.ipcamlive.com", "gimpo.cctvstream.net:8443",
  "gjtic.go.kr", "hls.m-ten.ru", "images-webcams.windy.com", "imgproxy.windy.com", "info.serbaraja-tollroad.co.id:20443",
  "ipcamlive.com", "ipeye.ru", "its-stream2.busan.go.kr:8443", "its-stream3.busan.go.kr:8443", "its-stream4.busan.go.kr:8443",
  "its-stream5.busan.go.kr:8443", "its-stream6.busan.go.kr:8443", "its.ansan.go.kr:50004", "its.ansan.go.kr:50005",
  "its.binamarga.pu.go.id:8989", "its.chungju.go.kr:4443", "its.goyang.go.kr", "itsstreamingbr.dotd.la.gov",
  "itsstreamingbr2.dotd.la.gov", "itsstreamingno.dotd.la.gov", "jakcctv.jakarta.go.id", "jmlive.jasamarga.com",
  "jtd.co.id", "kamere.amss.org.rs", "live2.freecam.ro:5443", "ls.tkchopin.pl", "office.dimitrovgrad.ddns.bulsat.com:82",
  "ok.ru", "osirisai.live", "pelindung.bandung.go.id", "pelindung.bandung.go.id:3443", "pics.smartburgas.eu",
  "play.player.im", "player.tvkur.com", "polyanaski.ru", "pub.hk-opt.com", "pub2.hk-opt.com",
  "restreamer.kotabogor.go.id", "restreamer2.kotabogor.go.id", "restreamer3.kotabogor.go.id", "restreamer4.kotabogor.go.id",
  "restreamer5.kotabogor.go.id", "restreamer6.kotabogor.go.id", "rtsp.me", "hls.belitung.go.id",
  "rtsp-pemko-bjm.aldilinux.my.id", "safe.town", "stream.pringsewukab.go.id", "sejongn2.kr", "shahedcctv.ir",
  "sipantau.dpuprkotang.info", "skysfs4.trafficwise.org", "stream.bantulkab.go.id", "cctvstream.situbondokab.go.id",
  "stream.is74.ru", "streaming-cct.co.id", "streaming.forecastweather.gr:8090", "streaming1.dsatmacau.com",
  "streaming1.highwaytraffic.go.th", "streaming1.neotel.net.mk", "streaming2.highwaytraffic.go.th",
  "topiscctv1.eseoul.go.kr", "utis.changwon.go.kr", "v.k-itv.ru", "video.autostrade.it", "videos-3.earthcam.com",
  "watcher.comnet.bg", "webcam-friesemeren.nl", "webcam-kampen.nl", "webcam-maastricht.nl", "webcam.elcat.kg",
  "webcam22.ru", "webcctv.its.ulsan.kr:7083", "wowza-1.novo-sibirsk.ru", "wowza-2.novo-sibirsk.ru", "wowza.pohang.go.kr",
  "www.ahtubinsk.ru", "www.cbr.mlit.go.jp", "www.intek-m.ru", "www.ipcamlive.com", "www.james-mac.com",
  "www.ktr.mlit.go.jp", "www.quebec511.info", "www.skylinewebcams.com", "www.slupsk.pl", "www.thr.mlit.go.jp",
  "www.weather-webcam.eu", "www.youtube-nocookie.com", "www.youtube.com", "argosatlas.com",
  "zmcctv.sukoharjokab.go.id", "de1.api.radio-browser.info", "meri.digitraffic.fi", "api.rainviewer.com", "celestrak.org"
]);

// Pre-gzipped base cameras dataset (5,470 cameras)
let baseCamsBuf = null, baseCamsGz = null;
try {
  baseCamsBuf = fs.readFileSync(path.join(__dirname, 'data', 'cameras-base.json'));
  baseCamsGz = zlib.gzipSync(baseCamsBuf, { level: 6 });
} catch (e) { console.log('Base cameras data belum siap:', e.message); }

let newsBuf = null;
try {
  newsBuf = fs.readFileSync(path.join(__dirname, 'data', 'news-streams.json'));
} catch (e) { console.log('News streams data belum siap:', e.message); }

let firesCache = { at: 0, data: null };
let argosBuf = null, argosGz = null;
try {
  argosBuf = fs.readFileSync(path.join(__dirname, 'argos-cameras.json'));
  argosGz = zlib.gzipSync(argosBuf, { level: 6 });
} catch (e) { console.log('Argos data opsional belum tersedia:', e.message); }
const argosCache = new Map();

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
try { argosBaseKeys194 = new Set(JSON.parse(fs.readFileSync(path.join(__dirname, 'argos-base-keys.json'), 'utf8'))); } catch (e) {}
let argosByCat194Cache = null;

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
    const r2 = row.slice(); r2.push(i); out.push(r2);
  }
  argosRowsDedup = out;
  return out;
}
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

const liveVerdict194 = new Map();
const UA_HDR = { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0 Safari/537.36', 'Accept': 'application/json' };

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

let flightCache = { key: '', at: 0, data: null };
const windCache = new Map();

// ===== SSE state + pollers =====
const sseClients = new Set();
const flightSubs = new Map();
let quakeCache = { at: 0, data: null, hash: '' };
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
  const bmkg = async (p, latest) => {
    try {
      const r = await fetch('https://data.bmkg.go.id/DataMKG/TEWS/' + p, { signal: AbortSignal.timeout(10000), headers: UA_HDR });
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
setTimeout(() => { refreshQuakes().catch(() => {}); }, 3000);
setInterval(() => { refreshQuakes().catch(() => {}); }, 120000);

// ===== TransJakarta =====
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
  if (typeof WebSocket === 'undefined') return;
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
  } catch (e) {}
}
setTimeout(tjRefreshStatic, 18000);
setInterval(tjRefreshStatic, 12 * 3600 * 1000);
const tjHalteCache = new Map();
const tjGeoCache = new Map();

// ===== Titik Api KLHK (SiPongi via GoodStats) =====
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
}
function hsRefresh() { hsHarvest().catch(() => {}); }
setTimeout(hsRefresh, 15000);
setInterval(hsRefresh, 6 * 3600 * 1000);

async function startServer() {
  const app = express();

  app.use((req, res, next) => {
    res.setHeader('Access-Control-Allow-Origin', '*');
    if (req.method === 'OPTIONS') return res.status(204).end();
    next();
  });

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, service: 'cctv-lalu-lintas', allowHosts: ALLOW_HOSTS.size, baseCameras: 5470 });
  });

  app.get('/api/cameras-base', (req, res) => {
    if (!baseCamsBuf) return res.status(503).json({ error: 'cameras-base.json belum siap' });
    const ae = req.headers['accept-encoding'] || '';
    if (ae.includes('gzip') && baseCamsGz) {
      res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8', 'Content-Encoding': 'gzip', 'Cache-Control': 'public, max-age=3600' });
      return res.end(baseCamsGz);
    }
    res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'public, max-age=3600' });
    return res.end(baseCamsBuf);
  });

  app.get('/api/news-streams', (_req, res) => {
    if (!newsBuf) return res.json([]);
    res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'public, max-age=3600' });
    return res.end(newsBuf);
  });

  app.get('/api/proxy/stream', async (req, res) => {
    const target = String(req.query.url || '');
    if (!target) return res.status(400).send('missing url');
    let t;
    try { t = new URL(target); } catch { return res.status(400).send('bad url'); }
    if (t.protocol !== 'https:' || !ALLOW_HOSTS.has(t.host)) {
      return res.status(403).send('host not in allowlist');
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
            return line.replace(/URI="([^"]+)"/g, (_m, g1) => 'URI="' + proxify(g1) + '"');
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
      if (!res.headersSent) return res.status(502).send('upstream error: ' + e.message);
      try { res.end(); } catch (_) {}
    }
  });

  app.get('/api/layers/fires', async (req, res) => {
    const now = Date.now();
    if (firesCache.data && now - firesCache.at < 30 * 60 * 1000 && req.query.warm !== '1') return res.json(firesCache.data);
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
      return res.json(pts);
    } catch (e) { return res.status(502).json({ error: 'FIRMS fetch failed' }); }
  });

  app.get('/api/layers/flights', async (req, res) => {
    const lat = parseFloat(String(req.query.lat)), lng = parseFloat(String(req.query.lng));
    let dist = parseInt(String(req.query.dist || '60'), 10);
    if (!isFinite(lat) || !isFinite(lng)) return res.status(400).json({ error: 'lat/lng wajib' });
    if (!isFinite(dist) || dist < 1) dist = 60; if (dist > 250) dist = 250;
    const key = lat.toFixed(1) + ',' + lng.toFixed(1) + ',' + dist;
    const now = Date.now();
    if (flightCache.key === key && now - flightCache.at < 30000) return res.json(flightCache.data);
    try {
      const resp = await fetch('https://api.adsb.lol/v2/point/' + lat + '/' + lng + '/' + dist, { signal: AbortSignal.timeout(15000), headers: UA_HDR });
      if (!resp.ok) throw new Error('adsb HTTP ' + resp.status);
      const data = await resp.json();
      flightCache = { key, at: now, data };
      return res.json(data);
    } catch (e) { return res.status(502).json({ error: 'ADS-B fetch failed' }); }
  });

  app.get('/api/layers/wind', async (req, res) => {
    const S = parseFloat(String(req.query.s)), W = parseFloat(String(req.query.w));
    const N = parseFloat(String(req.query.n)), E = parseFloat(String(req.query.e));
    if (![S, W, N, E].every(isFinite)) return res.status(400).json({ error: 'bbox wajib' });
    const key = [S, W, N, E].map((x) => x.toFixed(1)).join(',');
    const now = Date.now();
    const hit = windCache.get(key);
    if (hit && now - hit.at < 10 * 60 * 1000) return res.json(hit.data);
    try {
      const NX = 6, NY = 4, lats = [], lngs = [];
      for (let j = 0; j < NY; j++) for (let i = 0; i < NX; i++) {
        lats.push((S + (N - S) * (NY === 1 ? 0.5 : j / (NY - 1))).toFixed(3));
        lngs.push((W + (E - W) * (NX === 1 ? 0.5 : i / (NX - 1))).toFixed(3));
      }
      const om = 'https://api.open-meteo.com/v1/forecast?latitude=' + lats.join(',') + '&longitude=' + lngs.join(',') + '&current=wind_speed_10m,wind_direction_10m,wind_gusts_10m';
      const resp = await fetch(om, { signal: AbortSignal.timeout(20000), headers: UA_HDR });
      if (!resp.ok) throw new Error('Open-Meteo HTTP ' + resp.status);
      const raw = await resp.json();
      const arr = Array.isArray(raw) ? raw : [raw];
      const pts = arr.filter((x) => x && x.current).map((x) => ({ lat: x.latitude, lng: x.longitude, spd: Math.round(x.current.wind_speed_10m || 0), dir: x.current.wind_direction_10m || 0, gust: Math.round(x.current.wind_gusts_10m || 0) }));
      windCache.set(key, { at: now, data: pts });
      return res.json(pts);
    } catch (e) { return res.status(502).json({ error: 'wind fetch failed' }); }
  });

  app.get('/api/layers/quakes', (_req, res) => {
    if (!quakeCache.data) refreshQuakes().catch(() => {});
    res.json(quakeCache.data || []);
  });

  app.get('/api/sse', (req, res) => {
    res.writeHead(200, { 'Content-Type': 'text/event-stream', 'Cache-Control': 'no-cache', 'Connection': 'keep-alive', 'X-Accel-Buffering': 'no' });
    const client = { res, fltKey: null };
    sseClients.add(client);
    const send = (ev, data) => { try { res.write('event: ' + ev + '\ndata: ' + JSON.stringify(data) + '\n\n'); } catch (e) {} };
    send('hello', { v: 20, ts: Date.now() });
    if (quakeCache.data) send('quakes', quakeCache.data);
    send('tj', { kind: 'hello', feed: tjState.feed });
    if (tjState.pos.size) send('tj', tjSnapMsg());
    const flt = String(req.query.flt || '');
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
  });

  app.get('/api/tj/static', (_req, res) => {
    const fp = path.join(__dirname, 'tj-static.json');
    fs.readFile(fp, (err, data) => {
      if (err) return res.status(503).json({ error: 'data TJ belum siap' });
      res.writeHead(200, { 'Content-Type': 'application/json', 'Cache-Control': 'public, max-age=3600' });
      res.end(data);
    });
  });

  app.get('/api/tj/patterns', (_req, res) => {
    const fp = path.join(__dirname, 'tj-patterns.json');
    fs.readFile(fp, (err, data) => {
      if (err) return res.status(503).json({ error: 'data TJ belum siap' });
      res.writeHead(200, { 'Content-Type': 'application/json', 'Cache-Control': 'public, max-age=3600' });
      res.end(data);
    });
  });

  app.get('/api/tj/feed', (_req, res) => {
    res.json({ wsUp: tjState.wsUp, feed: tjState.feed, buses: tjState.pos.size, ver: tjState.ver });
  });

  app.get('/api/tj/halte/:id', async (req, res) => {
    const id = decodeURIComponent(req.params.id || '');
    if (!/^[A-Za-z0-9._-]+$/.test(id)) return res.status(400).json({ error: 'id halte tidak valid' });
    const now = Date.now(), hit = tjHalteCache.get(id);
    if (hit && now - hit.at < 8000) return res.json(hit.data);
    try {
      const r = await fetch('https://trafik.live/api/halte/' + encodeURIComponent(id), { signal: AbortSignal.timeout(12000), headers: UA_HDR });
      const d = await r.json();
      tjHalteCache.set(id, { at: now, data: d });
      return res.json(d);
    } catch (e) { return res.json({ id, arrivals: [], error: 'sumber kedatangan tidak terjangkau' }); }
  });

  app.get('/api/tj/geo', async (req, res) => {
    const q = String(req.query.q || '').trim();
    if (q.length < 3) return res.json([]);
    const key = q.toLowerCase(), now = Date.now(), hit = tjGeoCache.get(key);
    if (hit && now - hit.at < 60000) return res.json(hit.data);
    try {
      const url = 'https://nominatim.openstreetmap.org/search?format=jsonv2&limit=5&countrycodes=id&viewbox=106.55,6.05,107.15,-6.55&bounded=0&q=' + encodeURIComponent(q);
      const r = await fetch(url, { signal: AbortSignal.timeout(12000), headers: { 'User-Agent': 'MagicEye/20 (traffic dashboard)', 'Accept': 'application/json' } });
      const raw = await r.json();
      const out = (Array.isArray(raw) ? raw : []).map((x) => ({ name: x.display_name, lat: parseFloat(x.lat), lng: parseFloat(x.lon), type: x.type || '', cls: x.class || '' })).filter((x) => isFinite(x.lat));
      tjGeoCache.set(key, { at: now, data: out });
      return res.json(out);
    } catch (e) { return res.json([]); }
  });

  app.get('/api/layers/hotspots', (_req, res) => {
    if (!hsCache.data) { hsRefresh(); return res.status(503).json({ error: 'data titik api belum siap, coba lagi sebentar' }); }
    res.json(hsCache.data);
  });

  app.get('/api/argos/feat/:fname', (req, res) => {
    const fname = req.params.fname;
    const allowed = new Set(['estrechos', 'frontlines', 'frontlines-world', 'tv-canales', 'puertos', 'overlays', 'regions-index']);
    if (!allowed.has(fname)) return res.status(404).send('unknown feature');
    try {
      const fb = fs.readFileSync(path.join(__dirname, 'features', fname + '.json'));
      const ae = req.headers['accept-encoding'] || '';
      if (ae.includes('gzip')) {
        res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8', 'Content-Encoding': 'gzip', 'Cache-Control': 'public, max-age=3600' });
        return res.end(zlib.gzipSync(fb, { level: 6 }));
      }
      res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'public, max-age=3600' });
      return res.end(fb);
    } catch (e) { return res.status(503).send('feature not ready'); }
  });

  app.get('/api/argos-stats', (_req, res) => {
    res.setHeader('Cache-Control', 'public, max-age=3600');
    res.json({ ...ARGOS_STATS, available: !!argosBuf, byCat: argosByCat194() });
  });

  app.get('/api/argos-cameras', (req, res) => {
    if (!argosBuf) {
      return res.json({ rows: [], total: 0, capped: false, available: false, stats: ARGOS_STATS });
    }
    const ae = req.headers['accept-encoding'] || '';
    if (req.query.bbox || req.query.q) {
      try {
        const rows = argosDeduped();
        const send193 = (obj) => {
          const body = JSON.stringify(obj);
          if (ae.includes('gzip')) { res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8', 'Content-Encoding': 'gzip', 'Cache-Control': 'public, max-age=300' }); return res.end(zlib.gzipSync(body, { level: 6 })); }
          res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'public, max-age=300' });
          return res.end(body);
        };
        const q = String(req.query.q || '').trim().toLowerCase();
        if (q.length >= 2) {
          const out = []; let total = 0;
          for (const row of rows) { if (String(row[1]).toLowerCase().includes(q)) { total++; if (out.length < 200) out.push(row); } }
          return send193({ rows: out, total, capped: total > out.length, available: true, stats: ARGOS_STATS });
        }
        const bb = String(req.query.bbox || '').split(',').map(Number);
        if (bb.length !== 4 || bb.some((v) => !Number.isFinite(v)) || bb[0] > bb[2] || bb[1] > bb[3]) {
          return res.status(400).json({ error: 'bbox harus minLon,minLat,maxLon,maxLat (min<=max)' });
        }
        const limit = Math.min(8000, Math.max(1, parseInt(String(req.query.limit || '5000'), 10) || 5000));
        const out = []; let total = 0;
        for (const row of rows) {
          const la = row[2], ln = row[3];
          if (ln >= bb[0] && ln <= bb[2] && la >= bb[1] && la <= bb[3]) { total++; if (out.length < limit) out.push(row); }
        }
        return send193({ rows: out, total, capped: total > out.length, available: true, stats: ARGOS_STATS });
      } catch (e) {
        return res.status(500).json({ error: String((e && e.message) || e) });
      }
    }
    if (ae.includes('gzip') && argosGz) {
      res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8', 'Content-Encoding': 'gzip', 'Cache-Control': 'public, max-age=3600' });
      return res.end(argosGz);
    }
    res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'public, max-age=3600' });
    return res.end(argosBuf);
  });

  app.get('/api/argos-check', async (req, res) => {
    const ids = String(req.query.ids || '').split(',').map((x) => x.trim()).filter((x) => /^[0-9a-f]{12,32}$/.test(x)).slice(0, 80);
    if (!ids.length) return res.status(400).json({ error: 'ids wajib (hex 12-32, maks 80)' });
    const results = await checkArgosLive194(ids);
    res.json({ results, checkedAt: new Date().toISOString(), rateLimited: results.some((r) => r.reason === 'rate_limited') });
  });

  app.get('/api/argos/cam/:id/:kind', async (req, res) => {
    const argosId = req.params.id, kind = req.params.kind;
    if (!/^[0-9a-f]{12,32}$/.test(argosId) || !['stream', 'image', 'meta'].includes(kind)) {
      return res.status(404).send('not found');
    }
    const key = argosId + '/' + kind, now = Date.now();
    const ttl = kind === 'image' ? 110000 : kind === 'meta' ? 300000 : 60000;
    const hit = argosCache.get(key);
    if (hit && now - hit.at < ttl) {
      res.writeHead(hit.status, { 'Content-Type': hit.ct, 'Cache-Control': 'public, max-age=' + Math.floor(ttl / 1000) });
      return res.end(hit.body);
    }
    let r = null, lastErr = null;
    for (let attempt = 0; attempt < 2; attempt++) {
      try {
        r = await fetch('https://argosatlas.com/api/cam/' + argosId + '/' + kind, { signal: AbortSignal.timeout(12000), headers: UA_HDR });
        if (r.ok || (r.status !== 502 && r.status !== 503 && r.status !== 504)) break;
        lastErr = new Error('upstream HTTP ' + r.status);
      } catch (e) { lastErr = e; r = null; }
      await new Promise((res2) => setTimeout(res2, 400));
    }
    if (!r) return res.status(502).send('argos upstream error: ' + (lastErr && lastErr.message));
    try {
      const ct = r.headers.get('content-type') || (kind === 'image' ? 'application/octet-stream' : 'application/json');
      const buf = Buffer.from(await r.arrayBuffer());
      if (r.ok) argosCache.set(key, { at: now, status: r.status, ct, body: buf });
      res.writeHead(r.status, { 'Content-Type': ct, 'Cache-Control': 'public, max-age=' + Math.floor(ttl / 1000) });
      return res.end(buf);
    } catch (e) { return res.status(502).send('argos upstream error: ' + e.message); }
  });

  // Server-side CARTO basemap tile proxy (keeps CARTO_API_KEY server-side + watermark-free fallback)
  const CARTO_STYLES = {
    dark: 'dark_all',
    light: 'light_all',
    voyager: 'rastertiles/voyager',
  };
  const cartoTileCache = new Map();
  app.get('/api/tiles/carto/:style/:z/:x/:y.png', async (req, res) => {
    const styleName = String(req.params.style || '');
    const stylePath = CARTO_STYLES[styleName];
    const z = Number(req.params.z), x = Number(req.params.x), y = Number(req.params.y);
    if (!stylePath || !Number.isInteger(z) || !Number.isInteger(x) || !Number.isInteger(y) || z < 0 || z > 20 || x < 0 || y < 0) {
      return res.status(400).send('invalid tile parameters');
    }
    const cacheKey = `${stylePath}/${z}/${x}/${y}`;
    const hit = cartoTileCache.get(cacheKey);
    const now = Date.now();
    if (hit && now - hit.at < 30 * 60 * 1000) {
      res.writeHead(200, { 'Content-Type': hit.ct, 'Cache-Control': 'public, max-age=86400' });
      return res.end(hit.buf);
    }

    const saveAndSend = (ct, buf) => {
      if (cartoTileCache.size > 600) {
        const oldestKey = cartoTileCache.keys().next().value;
        if (oldestKey) cartoTileCache.delete(oldestKey);
      }
      cartoTileCache.set(cacheKey, { at: now, ct, buf });
      res.writeHead(200, { 'Content-Type': ct, 'Cache-Control': 'public, max-age=86400' });
      return res.end(buf);
    };

    const sub = ['a', 'b', 'c', 'd'][(x + y) & 3];
    const upstreamUrl = `https://${sub}.basemaps.cartocdn.com/${stylePath}/${z}/${x}/${y}@2x.png${CARTO_API_KEY ? '?api_key=' + encodeURIComponent(CARTO_API_KEY) : ''}`;
    const headers = { 'User-Agent': UA_HDR['User-Agent'] };
    if (CARTO_API_KEY) headers['Authorization'] = `Bearer ${CARTO_API_KEY}`;

    try {
      const r = await fetch(upstreamUrl, { signal: AbortSignal.timeout(8000), headers });
      if (r.ok) {
        const ct = r.headers.get('content-type') || 'image/png';
        const buf = Buffer.from(await r.arrayBuffer());
        // CARTO returns an exact 2513-byte "API KEY REQUIRED" PNG watermark on datacenter IPs
        const isCartoWatermark = buf.length === 2513 || (buf.length > 2480 && buf.length < 2540 && ct.includes('png'));
        if (!isCartoWatermark && buf.length > 100) {
          return saveAndSend(ct, buf);
        }
      }
    } catch (_) {}

    // Watermark-free fallback tile (Esri World Dark Gray Base for dark, OSM for light/voyager)
    const fallbackUrl = styleName === 'dark'
      ? `https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Dark_Gray_Base/MapServer/tile/${z}/${y}/${x}`
      : `https://tile.openstreetmap.org/${z}/${x}/${y}.png`;
    try {
      const fb = await fetch(fallbackUrl, { signal: AbortSignal.timeout(10000), headers: { 'User-Agent': 'MagicEye/20 (traffic dashboard)' } });
      if (!fb.ok) return res.status(fb.status).send('fallback tile upstream error');
      const ct = fb.headers.get('content-type') || 'image/jpeg';
      const buf = Buffer.from(await fb.arrayBuffer());
      return saveAndSend(ct, buf);
    } catch (_) {
      return res.status(502).send('tile fetch failed');
    }
  });

  // ===== Provider Setup & API Readiness Status (presence-only, never returns secret values) =====
  app.get('/api/providers/status', (_req, res) => {
    const has = (k) => Boolean((process.env[k] || '').trim());
    const providers = [
      {
        id: 'carto',
        name: 'CARTO Basemap Dark / Vector',
        category: 'Basemap & Peta',
        tier: 'free-key',
        envVars: ['CARTO_API_KEY'],
        configured: has('CARTO_API_KEY'),
        fallbackActive: true,
        fallbackLabel: 'Esri Dark Gray Canvas (tanpa watermark)',
        layer: 'Basemap Gelap',
        docsUrl: 'https://carto.com/developers/',
      },
      {
        id: 'adsb-lol',
        name: 'ADS-B.lol (Sipil & Pesawat Militer)',
        category: 'Penerbangan & Udara',
        tier: 'keyless',
        envVars: [],
        configured: true,
        fallbackActive: false,
        fallbackLabel: 'Langsung aktif tanpa key',
        layer: 'Penerbangan ADS-B & Pesawat Militer',
        docsUrl: 'https://api.adsb.lol/docs',
      },
      {
        id: 'opensky',
        name: 'OpenSky Network (OAuth2 Cadangan)',
        category: 'Penerbangan & Udara',
        tier: 'free-key',
        envVars: ['OPENSKY_CLIENT_ID', 'OPENSKY_CLIENT_SECRET'],
        configured: has('OPENSKY_CLIENT_ID') && has('OPENSKY_CLIENT_SECRET'),
        fallbackActive: true,
        fallbackLabel: 'ADS-B.lol keyless aktif',
        layer: 'Penerbangan ADS-B',
        docsUrl: 'https://openskynetwork.github.io/opensky-api/',
      },
      {
        id: 'open-meteo-aqi',
        name: 'Open-Meteo Air Quality & Angin',
        category: 'Lingkungan & Cuaca',
        tier: 'keyless',
        envVars: [],
        configured: true,
        fallbackActive: false,
        fallbackLabel: 'Langsung aktif tanpa key',
        layer: 'Kualitas Udara AQI & Angin 10m',
        docsUrl: 'https://open-meteo.com/en/docs/air-quality-api',
      },
      {
        id: 'openaq',
        name: 'OpenAQ v3 Sensor PM2.5 Global',
        category: 'Lingkungan & Cuaca',
        tier: 'free-key',
        envVars: ['OPENAQ_API_KEY'],
        configured: has('OPENAQ_API_KEY'),
        fallbackActive: true,
        fallbackLabel: 'Open-Meteo AQI grid aktif',
        layer: 'Kualitas Udara AQI',
        docsUrl: 'https://explore.openaq.org/register',
      },
      {
        id: 'nasa-firms',
        name: 'NASA FIRMS Active Fire VIIRS',
        category: 'Kebencanaan',
        tier: 'free-key',
        envVars: ['NASA_FIRMS_API_KEY'],
        configured: has('NASA_FIRMS_API_KEY'),
        fallbackActive: true,
        fallbackLabel: 'Feed publik VIIRS 24j + SiPongi KLHK',
        layer: 'Titik Api FIRMS',
        docsUrl: 'https://firms.modaps.eosdis.nasa.gov/api/area/',
      },
      {
        id: 'inaturalist',
        name: 'iNaturalist Satwa Liar Live',
        category: 'Lingkungan & Cuaca',
        tier: 'keyless',
        envVars: [],
        configured: true,
        fallbackActive: false,
        fallbackLabel: 'Langsung aktif tanpa key',
        layer: 'Satwa Liar (iNaturalist)',
        docsUrl: 'https://api.inaturalist.org/v1/docs/',
      },
      {
        id: 'panoramax-mapillary',
        name: 'Mapillary & Panoramax Foto Jalanan',
        category: 'Visual & Pemetaan',
        tier: 'free-key',
        envVars: ['MAPILLARY_CLIENT_TOKEN'],
        configured: has('MAPILLARY_CLIENT_TOKEN'),
        fallbackActive: true,
        fallbackLabel: 'Panoramax open street-level aktif',
        layer: 'Foto Jalanan (Street-Level)',
        docsUrl: 'https://www.mapillary.com/dashboard/developers',
      },
      {
        id: 'photon-osrm',
        name: 'Photon Geocoding & OSRM Routing',
        category: 'Navigasi & Rute',
        tier: 'keyless',
        envVars: [],
        configured: true,
        fallbackActive: false,
        fallbackLabel: 'Langsung aktif tanpa key',
        layer: 'Cari Lokasi & Rute + CCTV',
        docsUrl: 'https://photon.komoot.io/',
      },
      {
        id: 'worldnews-gdelt',
        name: 'World News API & Liveuamap / GDELT',
        category: 'Geopolitik & Alert',
        tier: 'free-key',
        envVars: ['WORLDNEWSAPI_KEY', 'LIVEUAMAP_API_KEY'],
        configured: has('WORLDNEWSAPI_KEY') || has('LIVEUAMAP_API_KEY'),
        fallbackActive: true,
        fallbackLabel: 'GDELT + NASA EONET + Frontlines aktif',
        layer: 'Alert Konflik & Global',
        docsUrl: 'https://worldnewsapi.com/console/',
      },
      {
        id: 'll2',
        name: 'Launch Library 2 (Jadwal Roket)',
        category: 'Antariksa',
        tier: 'free-key',
        envVars: ['LL2_API_TOKEN'],
        configured: has('LL2_API_TOKEN'),
        fallbackActive: true,
        fallbackLabel: 'Tier publik 15 req/jam aktif',
        layer: 'Jadwal Roket',
        docsUrl: 'https://thespacedevs.com/llapi',
      },
      {
        id: 'osiris-recon',
        name: 'OSIRIS RECON (DNS, SSL, IP, NVD CVE, Crypto & OFAC SDN)',
        category: 'OSINT & Keamanan Siber',
        tier: 'keyless',
        envVars: [],
        configured: true,
        fallbackActive: false,
        fallbackLabel: 'Langsung aktif tanpa key (SSRF-guarded)',
        layer: 'RECON Toolkit (/recon)',
        docsUrl: 'https://nvd.nist.gov/developers/vulnerabilities',
      },
      {
        id: 'osiris-telegram',
        name: 'OSIRIS Telegram Public OSINT & BBC/Al Jazeera',
        category: 'Geopolitik & Alert',
        tier: 'keyless',
        envVars: ['OSIRIS_TELEGRAM_CHANNELS'],
        configured: true,
        fallbackActive: false,
        fallbackLabel: 'Default 4 kanal publik t.me/s + RSS aktif',
        layer: 'Zona Konflik (15) & Telegram OSINT',
        docsUrl: 'https://t.me/s/osinttechnical',
      },
      {
        id: 'noaa-swpc',
        name: 'NOAA SWPC Space Weather (Kp-Index)',
        category: 'Antariksa',
        tier: 'keyless',
        envVars: [],
        configured: true,
        fallbackActive: false,
        fallbackLabel: 'Langsung aktif tanpa key',
        layer: 'Cuaca Antariksa (Kp-Index)',
        docsUrl: 'https://www.swpc.noaa.gov/products/planetary-k-index',
      },
      {
        id: 'n2yo-ais',
        name: 'N2YO Satelit & AISStream Maritim',
        category: 'Antariksa & Maritim',
        tier: 'free-key',
        envVars: ['N2YO_API_KEY', 'AIS_API_KEY'],
        configured: has('N2YO_API_KEY') || has('AIS_API_KEY'),
        fallbackActive: true,
        fallbackLabel: 'CelesTrak TLE & Digitraffic AIS keyless aktif',
        layer: 'Satelit Orbit & Kapal AIS',
        docsUrl: 'https://www.n2yo.com/api/',
      },
      {
        id: 'tomtom-3d',
        name: 'TomTom Traffic / Google 3D / Cesium ion',
        category: 'Enterprise / Opsional',
        tier: 'metered',
        envVars: ['TOMTOM_API_KEY', 'GOOGLE_MAPS_API_KEY', 'CESIUM_ION_TOKEN'],
        configured: has('TOMTOM_API_KEY') || has('GOOGLE_MAPS_API_KEY') || has('CESIUM_ION_TOKEN'),
        fallbackActive: true,
        fallbackLabel: 'Leaflet 2D + Esri Satelit + 5.470 CCTV',
        layer: 'Opsional 3D & Flow Eksternal',
        docsUrl: 'https://developer.tomtom.com/',
      },
    ];
    const configuredCount = providers.filter((p) => p.configured).length;
    res.json({
      updatedAt: new Date().toISOString(),
      total: providers.length,
      configuredCount,
      keylessCount: providers.filter((p) => p.tier === 'keyless').length,
      providers,
    });
  });

  // ===== New gods-eye-view Geospatial Intelligence Proxy Endpoints =====
  let milFlightCache = { at: 0, data: null };
  app.get('/api/layers/mil-flights', async (_req, res) => {
    const now = Date.now();
    if (milFlightCache.data && now - milFlightCache.at < 25000) return res.json(milFlightCache.data);
    try {
      const r = await fetch('https://api.adsb.lol/v2/mil', { signal: AbortSignal.timeout(15000), headers: UA_HDR });
      if (!r.ok) throw new Error('adsb mil HTTP ' + r.status);
      const raw = await r.json();
      const ac = (raw.ac || [])
        .filter((f) => Number.isFinite(f.lat) && Number.isFinite(f.lon))
        .slice(0, 350)
        .map((f) => ({
          hex: String(f.hex || ''),
          flight: String(f.flight || f.r || f.hex || '').trim(),
          r: f.r || '',
          t: f.t || '',
          desc: f.desc || '',
          lat: Number(f.lat),
          lon: Number(f.lon),
          alt_baro: f.alt_baro ?? f.alt_geom ?? '—',
          gs: Number.isFinite(Number(f.gs)) ? Math.round(Number(f.gs)) : undefined,
          track: Number.isFinite(Number(f.track)) ? Math.round(Number(f.track)) : undefined,
          squawk: f.squawk || '',
          military: true,
        }));
      const payload = { count: ac.length, ac, updatedAt: new Date().toISOString() };
      milFlightCache = { at: now, data: payload };
      return res.json(payload);
    } catch (e) {
      return res.status(502).json({ error: 'Military ADS-B fetch failed', ac: [] });
    }
  });

  const aqiCache = new Map();
  app.get('/api/layers/air-quality', async (req, res) => {
    const S = parseFloat(String(req.query.s ?? '-7.1'));
    const W = parseFloat(String(req.query.w ?? '106.0'));
    const N = parseFloat(String(req.query.n ?? '-5.6'));
    const E = parseFloat(String(req.query.e ?? '107.8'));
    if (![S, W, N, E].every(Number.isFinite) || S >= N || W >= E) {
      return res.status(400).json({ error: 'bbox tidak valid' });
    }
    const clampedS = Math.max(-85, Math.min(85, S));
    const clampedN = Math.max(-85, Math.min(85, N));
    const clampedW = Math.max(-180, Math.min(180, W));
    const clampedE = Math.max(-180, Math.min(180, E));
    const key = [clampedS, clampedW, clampedN, clampedE].map((v) => v.toFixed(1)).join(',');
    const now = Date.now();
    const hit = aqiCache.get(key);
    if (hit && now - hit.at < 10 * 60 * 1000) return res.json(hit.data);

    try {
      const NX = 4, NY = 4, lats = [], lngs = [];
      for (let j = 0; j < NY; j++) {
        for (let i = 0; i < NX; i++) {
          lats.push((clampedS + (clampedN - clampedS) * ((j + 0.5) / NY)).toFixed(3));
          lngs.push((clampedW + (clampedE - clampedW) * ((i + 0.5) / NX)).toFixed(3));
        }
      }
      const url = `https://air-quality-api.open-meteo.com/v1/air-quality?latitude=${lats.join(',')}&longitude=${lngs.join(',')}&current=us_aqi,pm2_5,pm10,nitrogen_dioxide,ozone`;
      const r = await fetch(url, { signal: AbortSignal.timeout(15000), headers: UA_HDR });
      if (!r.ok) throw new Error('Open-Meteo AQI HTTP ' + r.status);
      const raw = await r.json();
      const arr = Array.isArray(raw) ? raw : [raw];
      const points = arr
        .filter((x) => x && x.current)
        .map((x, idx) => ({
          id: `aqi-${idx}-${Number(x.latitude).toFixed(2)}`,
          lat: Number(x.latitude),
          lng: Number(x.longitude),
          usAqi: Math.round(Number(x.current.us_aqi ?? 0)),
          pm25: Number(x.current.pm2_5 ?? 0),
          pm10: Number(x.current.pm10 ?? 0),
          no2: Number(x.current.nitrogen_dioxide ?? 0),
          o3: Number(x.current.ozone ?? 0),
          source: 'Open-Meteo Air Quality',
        }));
      const payload = { points, updatedAt: new Date().toISOString() };
      aqiCache.set(key, { at: now, data: payload });
      return res.json(payload);
    } catch (e) {
      return res.status(502).json({ error: 'Air quality fetch failed', points: [] });
    }
  });

  const wildlifeCache = new Map();
  app.get('/api/layers/wildlife', async (req, res) => {
    const lat = parseFloat(String(req.query.lat ?? '-6.2297'));
    const lng = parseFloat(String(req.query.lng ?? '106.8295'));
    const radius = Math.min(250, Math.max(5, parseInt(String(req.query.radius || '45'), 10) || 45));
    if (!Number.isFinite(lat) || !Number.isFinite(lng)) return res.status(400).json({ error: 'lat/lng wajib' });
    const key = `${lat.toFixed(1)},${lng.toFixed(1)},${radius}`;
    const now = Date.now();
    const hit = wildlifeCache.get(key);
    if (hit && now - hit.at < 10 * 60 * 1000) return res.json(hit.data);
    try {
      const url = `https://api.inaturalist.org/v1/observations?lat=${lat.toFixed(4)}&lng=${lng.toFixed(4)}&radius=${radius}&per_page=35&order=desc&order_by=observed_on&photos=true`;
      const r = await fetch(url, { signal: AbortSignal.timeout(12000), headers: UA_HDR });
      if (!r.ok) throw new Error('iNaturalist HTTP ' + r.status);
      const raw = await r.json();
      const items = (raw.results || [])
        .map((obs) => {
          const coords = obs.geojson?.coordinates;
          if (!Array.isArray(coords) || coords.length < 2) return null;
          const lon = Number(coords[0]), la = Number(coords[1]);
          if (!Number.isFinite(la) || !Number.isFinite(lon)) return null;
          return {
            id: String(obs.id),
            species: obs.taxon?.preferred_common_name || obs.taxon?.name || obs.species_guess || 'Satwa Liar',
            scientificName: obs.taxon?.name || '',
            iconicTaxon: obs.taxon?.iconic_taxon_name || 'Animalia',
            place: obs.place_guess || 'Sekitar peta',
            observedOn: obs.observed_on_string || obs.observed_on || '',
            lat: la,
            lng: lon,
            photo: obs.photos?.[0]?.url ? obs.photos[0].url.replace('square', 'small') : '',
            url: obs.uri || '',
          };
        })
        .filter(Boolean);
      const payload = { items, count: items.length, updatedAt: new Date().toISOString() };
      wildlifeCache.set(key, { at: now, data: payload });
      return res.json(payload);
    } catch (e) {
      return res.status(502).json({ error: 'Wildlife fetch failed', items: [] });
    }
  });

  let cablesBuf = null;
  try {
    cablesBuf = fs.readFileSync(path.join(__dirname, 'data', 'subsea-cables.json'));
  } catch (e) { console.log('Subsea cables dataset belum siap:', e.message); }
  app.get('/api/layers/cables', (_req, res) => {
    if (!cablesBuf) return res.json({ cables: [], landings: [] });
    res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'public, max-age=3600' });
    return res.end(cablesBuf);
  });

  const streetCache = new Map();
  app.get('/api/layers/street-level', async (req, res) => {
    const S = parseFloat(String(req.query.s ?? '-6.26'));
    const W = parseFloat(String(req.query.w ?? '106.78'));
    const N = parseFloat(String(req.query.n ?? '-6.16'));
    const E = parseFloat(String(req.query.e ?? '106.88'));
    if (![S, W, N, E].every(Number.isFinite) || S >= N || W >= E) {
      return res.status(400).json({ error: 'bbox tidak valid' });
    }
    const key = [W, S, E, N].map((v) => v.toFixed(2)).join(',');
    const now = Date.now();
    const hit = streetCache.get(key);
    if (hit && now - hit.at < 5 * 60 * 1000) return res.json(hit.data);

    try {
      const mapillaryToken = (process.env.MAPILLARY_CLIENT_TOKEN || '').trim();
      if (mapillaryToken) {
        const mUrl = `https://graph.mapillary.com/images?fields=id,captured_at,thumb_256_url,computed_geometry,compass_angle&bbox=${W.toFixed(4)},${S.toFixed(4)},${E.toFixed(4)},${N.toFixed(4)}&limit=25`;
        const mr = await fetch(mUrl, {
          signal: AbortSignal.timeout(10000),
          headers: { ...UA_HDR, Authorization: `OAuth ${mapillaryToken}` },
        });
        if (mr.ok) {
          const md = await mr.json();
          const items = (md.data || [])
            .filter((x) => x.computed_geometry?.coordinates)
            .map((x) => ({
              id: String(x.id),
              lat: Number(x.computed_geometry.coordinates[1]),
              lng: Number(x.computed_geometry.coordinates[0]),
              thumb: x.thumb_256_url || '',
              capturedAt: x.captured_at ? new Date(x.captured_at).toISOString() : '',
              heading: Number(x.compass_angle || 0),
              provider: 'Mapillary',
            }));
          const payload = { provider: 'Mapillary', items };
          streetCache.set(key, { at: now, data: payload });
          return res.json(payload);
        }
      }

      const pUrl = `https://api.panoramax.xyz/api/search?bbox=${W.toFixed(4)},${S.toFixed(4)},${E.toFixed(4)},${N.toFixed(4)}&limit=24`;
      const pr = await fetch(pUrl, { signal: AbortSignal.timeout(10000), headers: UA_HDR });
      if (!pr.ok) throw new Error('Panoramax HTTP ' + pr.status);
      const pd = await pr.json();
      const items = (pd.features || [])
        .map((f) => {
          const c = f.geometry?.coordinates;
          if (!Array.isArray(c) || c.length < 2) return null;
          const thumb = f.assets?.thumb?.href || f.assets?.sd?.href || '';
          return {
            id: String(f.id),
            lat: Number(c[1]),
            lng: Number(c[0]),
            thumb,
            capturedAt: f.properties?.datetime || '',
            heading: Number(f.properties?.['view:azimuth'] || 0),
            provider: 'Panoramax',
          };
        })
        .filter(Boolean);
      const payload = { provider: 'Panoramax', items };
      streetCache.set(key, { at: now, data: payload });
      return res.json(payload);
    } catch (e) {
      return res.json({ provider: 'Panoramax', items: [], error: 'Foto jalanan tidak tersedia untuk area ini' });
    }
  });

  let gdeltCache = { at: 0, data: null };
  app.get('/api/layers/gdelt', async (_req, res) => {
    const now = Date.now();
    if (gdeltCache.data && now - gdeltCache.at < 10 * 60 * 1000) return res.json(gdeltCache.data);
    const alerts = [];
    let source = 'NASA EONET & Pemantauan Geopolitik';

    // Optional World News API if configured in .env
    const wnKey = (process.env.WORLDNEWSAPI_KEY || '').trim();
    if (wnKey) {
      try {
        const wr = await fetch(
          `https://api.worldnewsapi.com/search-news?text=earthquake+OR+maritime+OR+traffic+OR+conflict&number=12&language=en`,
          { signal: AbortSignal.timeout(8000), headers: { ...UA_HDR, 'x-api-key': wnKey } }
        );
        if (wr.ok) {
          const wd = await wr.json();
          source = 'World News API + EONET';
          for (const art of wd.news || []) {
            alerts.push({
              id: `wn-${art.id}`,
              title: art.title || 'Berita Global',
              category: 'World News',
              severity: 'info',
              date: art.publish_date || new Date().toISOString(),
              lat: Number(art.latitude) || -6.2,
              lng: Number(art.longitude) || 106.8,
              url: art.url || '',
              source: 'World News API',
            });
          }
        }
      } catch (_) {}
    }

    // Live global hazard & event alerts from NASA EONET + ReliefWeb / USGS
    try {
      const er = await fetch('https://eonet.gsfc.nasa.gov/api/v3/events?status=open&limit=25', {
        signal: AbortSignal.timeout(9000),
        headers: UA_HDR,
      });
      if (er.ok) {
        const ed = await er.json();
        for (const ev of ed.events || []) {
          const g = ev.geometry?.[ev.geometry.length - 1];
          if (!g?.coordinates || g.coordinates.length < 2) continue;
          const [lng, lat] = g.coordinates;
          if (!Number.isFinite(lat) || !Number.isFinite(lng)) continue;
          const cat = ev.categories?.[0]?.title || 'Global Alert';
          alerts.push({
            id: String(ev.id),
            title: ev.title,
            category: cat,
            severity: /storm|volcano|wildfire|flood/i.test(cat) ? 'danger' : 'warn',
            date: g.date || new Date().toISOString(),
            lat: Number(lat),
            lng: Number(lng),
            url: ev.sources?.[0]?.url || '',
            source: 'NASA EONET',
          });
        }
      }
    } catch (_) {}

    // Merge strategic maritime / geopolitical watchpoints from local features/estrechos.json
    try {
      const straits = JSON.parse(fs.readFileSync(path.join(__dirname, 'features', 'estrechos.json'), 'utf8'));
      if (Array.isArray(straits)) {
        for (const s of straits.slice(0, 12)) {
          const la = Number(s.lat), ln = Number(s.lng ?? s.lon);
          if (!Number.isFinite(la) || !Number.isFinite(ln)) continue;
          alerts.push({
            id: `watch-${s.name || la}`,
            title: `Pantauan Chokepoint: ${s.name || s.title || 'Selat Strategis'}`,
            category: 'Maritim Strategis',
            severity: 'info',
            date: new Date().toISOString(),
            lat: la,
            lng: ln,
            url: '',
            source: 'Magic Eye Watchpoint',
          });
        }
      }
    } catch (_) {}

    const payload = { source, count: alerts.length, alerts, updatedAt: new Date().toISOString() };
    gdeltCache = { at: now, data: payload };
    return res.json(payload);
  });

  // Universal place search via Photon (keyless)
  const photonCache = new Map();
  app.get('/api/places/search', async (req, res) => {
    const q = String(req.query.q || '').trim();
    if (q.length < 2 || q.length > 120) return res.json([]);
    const key = q.toLowerCase();
    const now = Date.now();
    const hit = photonCache.get(key);
    if (hit && now - hit.at < 5 * 60 * 1000) return res.json(hit.data);
    try {
      const url = `https://photon.komoot.io/api/?q=${encodeURIComponent(q)}&limit=7`;
      const r = await fetch(url, { signal: AbortSignal.timeout(8000), headers: UA_HDR });
      if (!r.ok) return res.json([]);
      const raw = await r.json();
      const out = (raw.features || [])
        .map((f, idx) => {
          const coords = f.geometry?.coordinates;
          if (!Array.isArray(coords) || coords.length < 2) return null;
          const p = f.properties || {};
          const parts = [p.name, p.street, p.city || p.county, p.state, p.country].filter(Boolean);
          return {
            id: `ph-${idx}-${coords[0]}-${coords[1]}`,
            name: p.name || parts[0] || q,
            label: parts.join(', '),
            type: p.osm_value || p.type || 'lokasi',
            lat: Number(coords[1]),
            lng: Number(coords[0]),
          };
        })
        .filter((x) => x && Number.isFinite(x.lat) && Number.isFinite(x.lng));
      photonCache.set(key, { at: now, data: out });
      return res.json(out);
    } catch (_) {
      return res.json([]);
    }
  });

  // Driving route directions via OSRM (keyless)
  const routeCache = new Map();
  app.get('/api/directions', async (req, res) => {
    const fromLat = parseFloat(String(req.query.fromLat));
    const fromLng = parseFloat(String(req.query.fromLng));
    const toLat = parseFloat(String(req.query.toLat));
    const toLng = parseFloat(String(req.query.toLng));
    if (![fromLat, fromLng, toLat, toLng].every(Number.isFinite)) {
      return res.status(400).json({ error: 'Koordinat asal & tujuan wajib diisi' });
    }
    const key = `${fromLat.toFixed(4)},${fromLng.toFixed(4)}->${toLat.toFixed(4)},${toLng.toFixed(4)}`;
    const now = Date.now();
    const hit = routeCache.get(key);
    if (hit && now - hit.at < 10 * 60 * 1000) return res.json(hit.data);
    try {
      const url = `https://router.project-osrm.org/route/v1/driving/${fromLng},${fromLat};${toLng},${toLat}?overview=full&geometries=geojson`;
      const r = await fetch(url, { signal: AbortSignal.timeout(12000), headers: UA_HDR });
      if (!r.ok) throw new Error('OSRM HTTP ' + r.status);
      const raw = await r.json();
      const route = raw.routes?.[0];
      if (!route || !route.geometry?.coordinates) {
        return res.status(404).json({ error: 'Rute tidak ditemukan' });
      }
      // Convert GeoJSON [lng, lat] to Leaflet [lat, lng]
      const coords = route.geometry.coordinates.map(([lng, lat]) => [lat, lng]);
      const payload = {
        distanceKm: Math.round((route.distance / 1000) * 100) / 100,
        durationMin: Math.round(route.duration / 60),
        coords,
      };
      routeCache.set(key, { at: now, data: payload });
      return res.json(payload);
    } catch (e) {
      return res.status(502).json({ error: 'Gagal menghitung rute OSRM' });
    }
  });

  // Mount OSIRIS OSINT, RECON, Conflict Zones, Telegram & Space Weather routes
  registerOsirisRoutes(app);

  if (!IS_PROD) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true, hmr: false },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.join(__dirname, 'dist');
    app.use(express.static(distDir));
    app.use((_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log('Magic Eye server jalan di http://0.0.0.0:' + PORT);
    const warm = () => fetch('http://127.0.0.1:' + PORT + '/api/layers/fires?warm=1').catch(() => {});
    setTimeout(warm, 4000);
    setInterval(warm, 25 * 60 * 1000);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
