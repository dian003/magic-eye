// Magic Eye × OSIRIS — OSINT, RECON, Space Weather, Conflict Zones & Telegram Feed Routes
const dns = require('dns').promises;
const net = require('net');
const tls = require('tls');
const fs = require('fs');
const path = require('path');

const UA_HDR = {
  'User-Agent': 'Mozilla/5.0 (compatible; MagicEye-OSIRIS/20.0)',
  Accept: 'application/json, text/plain, */*',
};

// ===== Strict SSRF Protection for RECON routes =====
function isPrivateIp(ip) {
  if (!ip || typeof ip !== 'string') return true;
  const clean = ip.trim().toLowerCase();
  if (clean.startsWith('::ffff:')) return isPrivateIp(clean.slice(7));
  if (net.isIPv4(clean)) {
    const parts = clean.split('.').map(Number);
    if (parts.length !== 4 || parts.some((n) => !Number.isInteger(n) || n < 0 || n > 255)) return true;
    const [a, b] = parts;
    if (a === 0 || a === 10 || a === 127) return true;
    if (a === 169 && b === 254) return true; // link-local / cloud metadata
    if (a === 172 && b >= 16 && b <= 31) return true;
    if (a === 192 && b === 168) return true;
    if (a === 100 && b >= 64 && b <= 127) return true; // CGNAT
    if (a >= 224) return true; // multicast / reserved
    return false;
  }
  if (net.isIPv6(clean)) {
    if (clean === '::1' || clean === '::') return true;
    if (clean.startsWith('fe80:') || clean.startsWith('fc') || clean.startsWith('fd')) return true;
    return false;
  }
  return true;
}

function sanitizeHost(raw) {
  const cleaned = String(raw || '')
    .trim()
    .toLowerCase()
    .replace(/^https?:\/\//, '')
    .replace(/\/.*$/, '')
    .replace(/:\d+$/, '');
  if (!cleaned || cleaned.length > 253) return null;
  if (cleaned === 'localhost' || cleaned.endsWith('.local') || cleaned.endsWith('.internal')) return null;
  if (net.isIP(cleaned)) return isPrivateIp(cleaned) ? null : cleaned;
  if (!/^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?(?:\.[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?)+$/.test(cleaned)) {
    return null;
  }
  return cleaned;
}

async function resolvePublicIp(host) {
  if (net.isIP(host)) {
    if (isPrivateIp(host)) throw new Error('Alamat IP privat/lokal diblokir demi keamanan');
    return host;
  }
  const records = await dns.lookup(host, { all: true });
  if (!records.length) throw new Error('Host tidak dapat di-resolve');
  for (const r of records) {
    if (isPrivateIp(r.address)) {
      throw new Error('Target mengarah ke IP privat/internal yang diblokir');
    }
  }
  return records[0].address;
}

// ===== OFAC SDN Crypto & Entity Sanctions Cache =====
const CURATED_SDN_ENTITIES = [
  { id: 'OFAC-36947', name: 'Tornado Cash', type: 'Organization / Mixer', program: 'CYBER2', country: 'Global', remarks: 'Virtual currency mixer sanctioned by US OFAC SDN' },
  { id: 'OFAC-27307', name: 'Lazarus Group', type: 'Organization / APT', program: 'DPRK3 / CYBER2', country: 'North Korea', remarks: 'State-sponsored cyber threat actor (Hidden Cobra)' },
  { id: 'OFAC-35891', name: 'Garantex Europe OU', type: 'Organization / Exchange', program: 'RUSSIA-EO14024', country: 'Russia / Estonia', remarks: 'Sanctioned digital currency exchange' },
  { id: 'OFAC-33102', name: 'SUEX OTC, S.R.O.', type: 'Organization / Exchange', program: 'CYBER2', country: 'Czechia / Russia', remarks: 'First virtual currency exchange designated by OFAC' },
  { id: 'OFAC-34218', name: 'Chatex', type: 'Organization / Exchange', program: 'CYBER2', country: 'Latvia / Russia', remarks: 'Ransomware-linked virtual currency broker' },
  { id: 'OFAC-31904', name: 'Hydra Market', type: 'Organization / Darknet', program: 'CYBER2 / RUSSIA', country: 'Russia', remarks: 'Sanctioned darknet marketplace' },
  { id: 'OFAC-40112', name: 'Blender.io', type: 'Organization / Mixer', program: 'CYBER2 / DPRK', country: 'Global', remarks: 'Virtual currency mixer used to launder DPRK heist funds' },
  { id: 'OFAC-41805', name: 'Sinbad.io', type: 'Organization / Mixer', program: 'DPRK3', country: 'Global', remarks: 'Virtual currency mixer supporting Lazarus Group' },
  { id: 'OFAC-29510', name: 'Evil Corp', type: 'Organization / Cyber', program: 'CYBER2', country: 'Russia', remarks: 'Dridex / BitPaymer ransomware syndicate' },
  { id: 'OFAC-42900', name: 'LockBit Support / Dmitry Khoroshev', type: 'Person / Cyber', program: 'CYBER2', country: 'Russia', remarks: 'LockBit ransomware developer and administrator' },
  { id: 'OFAC-21401', name: 'Wagner Group (PMC Wagner)', type: 'Organization / Military', program: 'RUSSIA / UKRAINE', country: 'Russia', remarks: 'Transnational private military organization' },
  { id: 'OFAC-19882', name: 'Islamic Revolutionary Guard Corps (IRGC)', type: 'Organization / Military', program: 'IRAN / SDGT', country: 'Iran', remarks: 'Designated military/paramilitary entity' },
  { id: 'OFAC-24109', name: 'M/T Grace 1 (Adrian Darya 1)', type: 'Vessel', program: 'IRAN / SDGT', country: 'Iran', remarks: 'IMO 9116412 oil tanker designated under EO 13224' },
  { id: 'OFAC-38814', name: 'Sovcomflot (SCF Group)', type: 'Organization / Maritime', program: 'RUSSIA-EO14024', country: 'Russia', remarks: 'State-owned shipping company & shadow fleet operator' },
  { id: 'OFAC-39120', name: 'Mahan Air', type: 'Organization / Aircraft', program: 'SDGT / IRAN', country: 'Iran', remarks: 'Airline designated for IRGC Qods Force logistics' },
  { id: 'OFAC-39880', name: 'EP-MNA / Mahan Air Airbus A340', type: 'Aircraft', program: 'SDGT / IRAN', country: 'Iran', remarks: 'Blocked Iranian widebody transport aircraft' },
  { id: 'OFAC-43101', name: 'Houthi / Ansarallah Maritime Command', type: 'Organization / Militia', program: 'SDGT / YEMEN', country: 'Yemen', remarks: 'Red Sea commercial shipping attack network' },
  { id: 'OFAC-30412', name: 'Al-Qaida / ISIS Core Network', type: 'Organization', program: 'SDGT', country: 'Global', remarks: 'Global terrorist designation list' },
];

let ofacCryptoCache = { at: 0, eth: new Set(), btc: new Set(), samples: [] };

async function ensureOfacCryptoLoaded() {
  const now = Date.now();
  if (ofacCryptoCache.at && now - ofacCryptoCache.at < 24 * 3600 * 1000 && ofacCryptoCache.eth.size > 0) {
    return ofacCryptoCache;
  }
  try {
    const [ethRes, btcRes] = await Promise.allSettled([
      fetch('https://raw.githubusercontent.com/0xB10C/ofac-sanctioned-digital-currency-addresses/lists/sanctioned_addresses_ETH.txt', {
        signal: AbortSignal.timeout(8000),
        headers: UA_HDR,
      }),
      fetch('https://raw.githubusercontent.com/0xB10C/ofac-sanctioned-digital-currency-addresses/lists/sanctioned_addresses_XBT.txt', {
        signal: AbortSignal.timeout(8000),
        headers: UA_HDR,
      }),
    ]);
    const eth = new Set();
    const btc = new Set();
    const samples = [];
    if (ethRes.status === 'fulfilled' && ethRes.value.ok) {
      const txt = await ethRes.value.text();
      for (const line of txt.split(/\r?\n/)) {
        const a = line.trim();
        if (a.startsWith('0x')) {
          eth.add(a.toLowerCase());
          if (samples.length < 4) samples.push({ chain: 'ETH', address: a, label: 'OFAC SDN Sanctioned ETH Address' });
        }
      }
    }
    if (btcRes.status === 'fulfilled' && btcRes.value.ok) {
      const txt = await btcRes.value.text();
      for (const line of txt.split(/\r?\n/)) {
        const a = line.trim();
        if (a && !a.startsWith('#')) {
          btc.add(a);
          if (samples.length < 8) samples.push({ chain: 'BTC', address: a, label: 'OFAC SDN Sanctioned BTC Address' });
        }
      }
    }
    if (eth.size > 0 || btc.size > 0) {
      ofacCryptoCache = { at: now, eth, btc, samples };
    }
  } catch (_) {}
  return ofacCryptoCache;
}

function crossCheckSdnText(text) {
  const q = String(text || '').toLowerCase();
  if (!q || q.length < 3) return [];
  return CURATED_SDN_ENTITIES.filter(
    (e) =>
      q.includes(e.name.toLowerCase()) ||
      e.name
        .toLowerCase()
        .split(/\s+/)
        .some((w) => w.length >= 5 && q.includes(w))
  );
}

// ===== 15 Curated Conflict & Tension Zones (OSIRIS) =====
const CONFLICT_ZONES = [
  { id: 'ukraine', name: 'Ukraina — Front Timur & Selatan', severity: 'active', label: 'Konflik Aktif', lat: 48.45, lng: 35.05, keywords: ['ukraine', 'kyiv', 'donetsk', 'kharkiv', 'crimea', 'russian'] },
  { id: 'gaza', name: 'Gaza & Levant Selatan', severity: 'active', label: 'Konflik Aktif', lat: 31.42, lng: 34.38, keywords: ['gaza', 'israel', 'hamas', 'rafah', 'west bank'] },
  { id: 'sudan', name: 'Sudan (Khartoum & Darfur)', severity: 'active', label: 'Konflik Aktif', lat: 15.50, lng: 32.56, keywords: ['sudan', 'khartoum', 'darfur', 'rsf'] },
  { id: 'myanmar', name: 'Myanmar (Sagaing, Rakhine, Shan)', severity: 'active', label: 'Konflik Aktif', lat: 21.91, lng: 95.95, keywords: ['myanmar', 'burma', 'rakhine', 'junta'] },
  { id: 'drc', name: 'RD Kongo Timur (Kivu Utara)', severity: 'active', label: 'Konflik Aktif', lat: -1.65, lng: 29.22, keywords: ['congo', 'drc', 'goma', 'm23'] },
  { id: 'yemen', name: 'Yaman & Pesisir Hodeidah', severity: 'active', label: 'Konflik Aktif', lat: 15.36, lng: 44.19, keywords: ['yemen', 'houthi', 'sanaa', 'hodeidah'] },
  { id: 'syria', name: 'Suriah Utara & Timur', severity: 'high', label: 'Ketegangan Tinggi', lat: 35.20, lng: 38.99, keywords: ['syria', 'damascus', 'aleppo', 'idlib'] },
  { id: 'lebanon', name: 'Lebanon Selatan (Blue Line)', severity: 'high', label: 'Ketegangan Tinggi', lat: 33.27, lng: 35.42, keywords: ['lebanon', 'beirut', 'hezbollah'] },
  { id: 'sahel', name: 'Koridor Sahel (Mali / Niger / Burkina)', severity: 'high', label: 'Ketegangan Tinggi', lat: 15.10, lng: -1.50, keywords: ['sahel', 'mali', 'niger', 'burkina'] },
  { id: 'somalia', name: 'Somalia Selatan & Tanduk Afrika', severity: 'high', label: 'Ketegangan Tinggi', lat: 2.04, lng: 45.32, keywords: ['somalia', 'mogadishu', 'shabaab'] },
  { id: 'red-sea', name: 'Laut Merah & Bab el-Mandeb', severity: 'high', label: 'Ketegangan Tinggi', lat: 13.40, lng: 43.05, keywords: ['red sea', 'bab el-mandeb', 'shipping', 'tanker', 'aden'] },
  { id: 'taiwan', name: 'Selat Taiwan', severity: 'elevated', label: 'Waspada Tinggi', lat: 24.15, lng: 119.85, keywords: ['taiwan', 'taipei', 'strait', 'pla'] },
  { id: 'korean-dmz', name: 'Semenanjung Korea (DMZ)', severity: 'elevated', label: 'Waspada Tinggi', lat: 38.05, lng: 127.05, keywords: ['north korea', 'pyongyang', 'seoul', 'missile', 'korean'] },
  { id: 'iraq', name: 'Irak Utara & Koridor Perbatasan', severity: 'elevated', label: 'Waspada Tinggi', lat: 33.31, lng: 44.36, keywords: ['iraq', 'baghdad', 'erbil'] },
  { id: 'ethiopia', name: 'Ethiopia (Amhara / Oromia / Tigray)', severity: 'elevated', label: 'Waspada Tinggi', lat: 9.03, lng: 38.74, keywords: ['ethiopia', 'addis ababa', 'tigray', 'amhara'] },
];

// ===== Global & Nusantara Strategic Maritime Ports (39+) =====
const STRATEGIC_PORTS = [
  { name: 'Pelabuhan Tanjung Priok (Jakarta)', country: 'Indonesia', lat: -6.102, lng: 106.885, rank: 'Utama Nusantara' },
  { name: 'Pelabuhan Tanjung Perak (Surabaya)', country: 'Indonesia', lat: -7.199, lng: 112.733, rank: 'Utama Nusantara' },
  { name: 'Pelabuhan Batu Ampar (Batam)', country: 'Indonesia', lat: 1.163, lng: 103.998, rank: 'Hub Selat Malaka' },
  { name: 'Pelabuhan Belawan (Medan)', country: 'Indonesia', lat: 3.782, lng: 98.693, rank: 'Gerbang Sumatera' },
  { name: 'Pelabuhan Makassar (Soekarno-Hatta)', country: 'Indonesia', lat: -5.119, lng: 119.406, rank: 'Hub Indonesia Timur' },
  { name: 'Pelabuhan Bitung (Sulawesi Utara)', country: 'Indonesia', lat: 1.441, lng: 125.192, rank: 'Hub Pasifik' },
  { name: 'Port of Singapore (Tuas / PSA)', country: 'Singapore', lat: 1.264, lng: 103.822, rank: 'Top #2 Global' },
  { name: 'Port of Shanghai', country: 'China', lat: 31.230, lng: 121.490, rank: 'Top #1 Global' },
  { name: 'Port of Ningbo-Zhoushan', country: 'China', lat: 29.874, lng: 121.550, rank: 'Top #3 Global' },
  { name: 'Port of Shenzhen (Yantian)', country: 'China', lat: 22.570, lng: 114.270, rank: 'Top #4 Global' },
  { name: 'Port of Busan', country: 'South Korea', lat: 35.104, lng: 129.040, rank: 'Hub Asia Timur' },
  { name: 'Port of Hong Kong', country: 'Hong Kong', lat: 22.337, lng: 114.122, rank: 'Hub Asia Timur' },
  { name: 'Port of Kaohsiung', country: 'Taiwan', lat: 22.616, lng: 120.280, rank: 'Selat Taiwan' },
  { name: 'Port of Yokohama / Tokyo', country: 'Japan', lat: 35.443, lng: 139.650, rank: 'Hub Jepang' },
  { name: 'Port Klang', country: 'Malaysia', lat: 2.999, lng: 101.392, rank: 'Selat Malaka' },
  { name: 'Port of Tanjung Pelepas', country: 'Malaysia', lat: 1.362, lng: 103.548, rank: 'Selat Malaka' },
  { name: 'Port of Colombo', country: 'Sri Lanka', lat: 6.949, lng: 79.845, rank: 'Samudra Hindia' },
  { name: 'Nhava Sheva (JNPT Mumbai)', country: 'India', lat: 18.950, lng: 72.951, rank: 'Hub India' },
  { name: 'Port of Jebel Ali (Dubai)', country: 'UAE', lat: 25.011, lng: 55.061, rank: 'Teluk Persia' },
  { name: 'Port of Salalah', country: 'Oman', lat: 16.935, lng: 54.004, rank: 'Laut Arab' },
  { name: 'Port of Jeddah', country: 'Saudi Arabia', lat: 21.485, lng: 39.172, rank: 'Laut Merah' },
  { name: 'Port of Djibouti', country: 'Djibouti', lat: 11.595, lng: 43.133, rank: 'Bab el-Mandeb' },
  { name: 'Port Said / Suez Canal North', country: 'Egypt', lat: 31.265, lng: 32.301, rank: 'Terusan Suez' },
  { name: 'Port of Piraeus', country: 'Greece', lat: 37.943, lng: 23.635, rank: 'Mediterania Timur' },
  { name: 'Port of Rotterdam', country: 'Netherlands', lat: 51.922, lng: 4.479, rank: 'Top #1 Eropa' },
  { name: 'Port of Antwerp-Bruges', country: 'Belgium', lat: 51.260, lng: 4.380, rank: 'Top #2 Eropa' },
  { name: 'Port of Hamburg', country: 'Germany', lat: 53.540, lng: 9.985, rank: 'Eropa Utara' },
  { name: 'Port of Algeciras', country: 'Spain', lat: 36.132, lng: -5.437, rank: 'Selat Gibraltar' },
  { name: 'Port of Tanger-Med', country: 'Morocco', lat: 35.881, lng: -5.505, rank: 'Selat Gibraltar' },
  { name: 'Port of Felixstowe', country: 'UK', lat: 51.954, lng: 1.326, rank: 'Inggris Raya' },
  { name: 'Port of Odesa', country: 'Ukraine', lat: 46.492, lng: 30.742, rank: 'Laut Hitam' },
  { name: 'Port of Los Angeles / Long Beach', country: 'USA', lat: 33.740, lng: -118.270, rank: 'Top #1 AS' },
  { name: 'Port of New York & New Jersey', country: 'USA', lat: 40.668, lng: -74.045, rank: 'Pantai Timur AS' },
  { name: 'Port of Savannah', country: 'USA', lat: 32.128, lng: -81.148, rank: 'Pantai Timur AS' },
  { name: 'Port of Vancouver', country: 'Canada', lat: 49.288, lng: -123.111, rank: 'Pasifik Utara' },
  { name: 'Port of Balboa (Panama Canal)', country: 'Panama', lat: 8.950, lng: -79.566, rank: 'Terusan Panama' },
  { name: 'Port of Santos', country: 'Brazil', lat: -23.960, lng: -46.305, rank: 'Amerika Selatan' },
  { name: 'Port of Durban', country: 'South Africa', lat: -29.872, lng: 31.028, rank: 'Afrika Selatan' },
  { name: 'Port of Sydney (Port Botany)', country: 'Australia', lat: -33.972, lng: 151.215, rank: 'Oseania' },
];

// ===== Multilingual Geoparsing Dictionary for Telegram OSINT =====
const GEO_DICTIONARY = [
  { name: 'Kyiv', lat: 50.45, lng: 30.52, keys: ['kyiv', 'kiev', 'киев', 'київ'] },
  { name: 'Kharkiv', lat: 49.99, lng: 36.23, keys: ['kharkiv', 'kharkov', 'харьков', 'харків'] },
  { name: 'Donetsk', lat: 48.01, lng: 37.80, keys: ['donetsk', 'pokrovsk', 'bakhmut', 'avdiivka', 'донецк'] },
  { name: 'Odesa', lat: 46.48, lng: 30.72, keys: ['odesa', 'odessa', 'одесса'] },
  { name: 'Crimea / Sevastopol', lat: 44.61, lng: 33.52, keys: ['crimea', 'sevastopol', 'kerch', 'крым'] },
  { name: 'Moscow', lat: 55.75, lng: 37.61, keys: ['moscow', 'kremlin', 'москва'] },
  { name: 'Belgorod', lat: 50.59, lng: 36.58, keys: ['belgorod', 'kursk', 'белгород', 'курск'] },
  { name: 'Gaza', lat: 31.50, lng: 34.46, keys: ['gaza', 'rafah', 'khan younis', 'غزة'] },
  { name: 'Tel Aviv / Israel', lat: 32.08, lng: 34.78, keys: ['tel aviv', 'israel', 'idf', 'jerusalem', 'haifa'] },
  { name: 'Beirut / Lebanon', lat: 33.89, lng: 35.50, keys: ['beirut', 'lebanon', 'hezbollah', 'بيروت'] },
  { name: 'Damascus / Syria', lat: 33.51, lng: 36.29, keys: ['damascus', 'syria', 'aleppo', 'idlib', 'دمشق'] },
  { name: 'Tehran / Iran', lat: 35.68, lng: 51.38, keys: ['tehran', 'iran', 'irgc', 'isfahan', 'طهران'] },
  { name: 'Red Sea / Yemen', lat: 14.50, lng: 42.50, keys: ['red sea', 'houthi', 'yemen', 'aden', 'bab el-mandeb', 'sanaa'] },
  { name: 'Baghdad / Iraq', lat: 33.31, lng: 44.36, keys: ['baghdad', 'iraq', 'erbil'] },
  { name: 'Khartoum / Sudan', lat: 15.50, lng: 32.56, keys: ['sudan', 'khartoum', 'darfur'] },
  { name: 'Taipei / Taiwan Strait', lat: 25.03, lng: 121.56, keys: ['taiwan', 'taipei', 'strait'] },
  { name: 'South China Sea', lat: 14.50, lng: 114.50, keys: ['south china sea', 'spratly', 'scarborough', 'philippines'] },
  { name: 'Seoul / Korean Peninsula', lat: 37.56, lng: 126.97, keys: ['korea', 'pyongyang', 'seoul', 'dprk'] },
  { name: 'Jakarta / Indonesia', lat: -6.20, lng: 106.84, keys: ['jakarta', 'indonesia', 'natuna', 'papua'] },
  { name: 'London / UK', lat: 51.50, lng: -0.12, keys: ['london', 'uk', 'britain', 'raf'] },
  { name: 'Washington / Pentagon', lat: 38.89, lng: -77.03, keys: ['pentagon', 'washington', 'usaf', 'centcom', 'navy'] },
  { name: 'Black Sea', lat: 43.40, lng: 34.20, keys: ['black sea', 'чёрное море'] },
  { name: 'Baltic Sea', lat: 57.50, lng: 19.50, keys: ['baltic', 'kaliningrad', 'poland', 'nato'] },
  { name: 'Myanmar', lat: 19.76, lng: 96.07, keys: ['myanmar', 'burma', 'rakhine'] },
];

function geoparseText(text) {
  const lower = String(text || '').toLowerCase();
  for (const loc of GEO_DICTIONARY) {
    if (loc.keys.some((k) => lower.includes(k))) {
      return { place: loc.name, lat: loc.lat, lng: loc.lng };
    }
  }
  return null;
}

function decodeHtmlEntities(s) {
  return String(s || '')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&#(\d+);/g, (_m, n) => String.fromCharCode(Number(n)))
    .replace(/<[^>]+>/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function parseRssItems(xml, outlet) {
  const items = [];
  const re = /<item[\s\S]*?<\/item>/gi;
  let m;
  while ((m = re.exec(xml)) !== null && items.length < 40) {
    const block = m[0];
    const titleM = block.match(/<title>(?:<!\[CDATA\[)?([\s\S]*?)(?:\]\]>)?<\/title>/i);
    const linkM = block.match(/<link>(?:<!\[CDATA\[)?([\s\S]*?)(?:\]\]>)?<\/link>/i);
    const dateM = block.match(/<pubDate>([\s\S]*?)<\/pubDate>/i);
    if (!titleM) continue;
    const title = decodeHtmlEntities(titleM[1]);
    const url = decodeHtmlEntities(linkM ? linkM[1] : '');
    if (title) {
      items.push({
        title,
        url: /^https?:\/\//i.test(url) ? url : '',
        outlet,
        pubDate: dateM ? dateM[1].trim() : '',
      });
    }
  }
  return items;
}

function registerOsirisRoutes(app) {
  // 1. 15 Curated Conflict Zones + Live BBC / Al Jazeera RSS Headline Matching
  let conflictCache = { at: 0, data: null };
  app.get('/api/osiris/conflicts', async (_req, res) => {
    const now = Date.now();
    if (conflictCache.data && now - conflictCache.at < 10 * 60 * 1000) {
      return res.json(conflictCache.data);
    }
    const headlines = [];
    const feeds = [
      { outlet: 'BBC World', url: 'https://feeds.bbci.co.uk/news/world/rss.xml' },
      { outlet: 'Al Jazeera', url: 'https://www.aljazeera.com/xml/rss/all.xml' },
    ];
    await Promise.allSettled(
      feeds.map(async (f) => {
        try {
          const r = await fetch(f.url, { signal: AbortSignal.timeout(7000), headers: UA_HDR });
          if (r.ok) {
            const xml = await r.text();
            headlines.push(...parseRssItems(xml, f.outlet));
          }
        } catch (_) {}
      })
    );

    const zones = CONFLICT_ZONES.map((z) => {
      const matched = headlines
        .filter((h) => z.keywords.some((kw) => h.title.toLowerCase().includes(kw)))
        .slice(0, 4);
      return {
        id: z.id,
        name: z.name,
        severity: z.severity,
        label: z.label,
        lat: z.lat,
        lng: z.lng,
        note: 'Zona terkurasi (bukan pengukuran real-time) · dipadukan dengan headline berita dunia terkini',
        headlines: matched,
      };
    });

    const payload = {
      updatedAt: new Date().toISOString(),
      headlineCount: headlines.length,
      zones,
    };
    conflictCache = { at: now, data: payload };
    return res.json(payload);
  });

  // 2. Telegram Public Channel OSINT (scraped from unauthenticated t.me/s/<channel>)
  let tgCache = { at: 0, data: null };
  app.get('/api/osiris/telegram', async (_req, res) => {
    const now = Date.now();
    if (tgCache.data && now - tgCache.at < 5 * 60 * 1000) {
      return res.json(tgCache.data);
    }
    const rawChannels = (process.env.OSIRIS_TELEGRAM_CHANNELS || 'osinttechnical,warmonitors,ClashReport,wartranslated').trim();
    const channels = rawChannels
      .split(',')
      .map((c) => c.trim().replace(/^@/, ''))
      .filter((c) => /^[a-zA-Z0-9_]{3,40}$/.test(c))
      .slice(0, 6);

    const posts = [];
    await Promise.allSettled(
      channels.map(async (channel) => {
        try {
          const r = await fetch(`https://t.me/s/${encodeURIComponent(channel)}`, {
            signal: AbortSignal.timeout(7000),
            headers: { 'User-Agent': 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 Chrome/126.0 Safari/537.36' },
          });
          if (!r.ok) return;
          const html = await r.text();
          const blocks = html.split('tgme_widget_message_wrap');
          for (const b of blocks.slice(-14)) {
            const textM = b.match(/class="tgme_widget_message_text[^"]*"[^>]*>([\s\S]*?)<\/div>/);
            if (!textM) continue;
            const text = decodeHtmlEntities(textM[1]);
            if (text.length < 18) continue;
            const linkM = b.match(/href="(https:\/\/t\.me\/[a-zA-Z0-9_]+\/\d+)"/);
            const timeM = b.match(/datetime="([^"]+)"/);
            const geo = geoparseText(text);
            posts.push({
              id: linkM ? linkM[1] : `${channel}-${posts.length}`,
              channel: `@${channel}`,
              text: text.slice(0, 280),
              url: linkM ? linkM[1] : `https://t.me/s/${channel}`,
              time: timeM ? timeM[1] : new Date().toISOString(),
              place: geo ? geo.place : null,
              lat: geo ? geo.lat : null,
              lng: geo ? geo.lng : null,
            });
          }
        } catch (_) {}
      })
    );

    posts.sort((a, b) => Date.parse(b.time || 0) - Date.parse(a.time || 0));
    const payload = {
      updatedAt: new Date().toISOString(),
      channels,
      total: posts.length,
      geolocatedCount: posts.filter((p) => Number.isFinite(p.lat)).length,
      posts: posts.slice(0, 45),
    };
    tgCache = { at: now, data: payload };
    return res.json(payload);
  });

  // 3. Space Weather (NOAA SWPC Planetary Kp-Index)
  let spaceCache = { at: 0, data: null };
  app.get('/api/osiris/space-weather', async (_req, res) => {
    const now = Date.now();
    if (spaceCache.data && now - spaceCache.at < 15 * 60 * 1000) {
      return res.json(spaceCache.data);
    }
    try {
      const r = await fetch('https://services.swpc.noaa.gov/products/noaa-planetary-k-index.json', {
        signal: AbortSignal.timeout(9000),
        headers: UA_HDR,
      });
      if (!r.ok) throw new Error('NOAA SWPC HTTP ' + r.status);
      const rows = await r.json();
      const rawList = Array.isArray(rows)
        ? (Array.isArray(rows[0]) ? rows.slice(1) : rows)
        : [];
      const series = rawList
        .map((row) => {
          if (Array.isArray(row)) {
            return {
              time: String(row[0] || ''),
              kp: Number(row[1]),
              aRunning: Number(row[2] || 0),
            };
          }
          return {
            time: String(row?.time_tag || row?.time || ''),
            kp: Number(row?.Kp ?? row?.kp),
            aRunning: Number(row?.a_running ?? row?.aRunning ?? 0),
          };
        })
        .filter((x) => Number.isFinite(x.kp))
        .slice(-16);
      const latest = series[series.length - 1] || { time: new Date().toISOString(), kp: 1.5, aRunning: 5 };
      const kp = latest.kp;
      let scale = 'G0';
      let status = 'Tenang (Normal)';
      let tone = 'ok';
      if (kp >= 9) { scale = 'G5'; status = 'Badai Geomagnetik Ekstrem'; tone = 'danger'; }
      else if (kp >= 8) { scale = 'G4'; status = 'Badai Geomagnetik Berat'; tone = 'danger'; }
      else if (kp >= 7) { scale = 'G3'; status = 'Badai Geomagnetik Kuat'; tone = 'danger'; }
      else if (kp >= 6) { scale = 'G2'; status = 'Badai Geomagnetik Sedang'; tone = 'warn'; }
      else if (kp >= 5) { scale = 'G1'; status = 'Badai Geomagnetik Ringan'; tone = 'warn'; }
      else if (kp >= 4) { scale = 'G0+'; status = 'Aktif (Waspada HF/GPS)'; tone = 'info'; }

      const payload = {
        updatedAt: new Date().toISOString(),
        source: 'NOAA Space Weather Prediction Center',
        latestKp: kp,
        scale,
        status,
        tone,
        series,
      };
      spaceCache = { at: now, data: payload };
      return res.json(payload);
    } catch (_) {
      return res.status(502).json({ error: 'Gagal memuat NOAA SWPC Kp-Index', series: [] });
    }
  });

  // 4. Strategic Maritime Ports (39+ global + Nusantara)
  app.get('/api/osiris/ports', (_req, res) => {
    res.setHeader('Cache-Control', 'public, max-age=3600');
    res.json({ count: STRATEGIC_PORTS.length, ports: STRATEGIC_PORTS });
  });

  // 5. RECON: DNS Lookup (Node native dns.promises)
  app.get('/api/osint/dns', async (req, res) => {
    const host = sanitizeHost(req.query.host);
    if (!host || net.isIP(host)) {
      return res.status(400).json({ error: 'Masukkan nama domain publik yang valid (contoh: cloudflare.com)' });
    }
    const safeResolve = async (fn) => {
      try { return await fn(); } catch { return []; }
    };
    const [a, aaaa, mx, ns, txt, cname, soa] = await Promise.all([
      safeResolve(() => dns.resolve4(host)),
      safeResolve(() => dns.resolve6(host)),
      safeResolve(() => dns.resolveMx(host)),
      safeResolve(() => dns.resolveNs(host)),
      safeResolve(() => dns.resolveTxt(host).then((arr) => arr.map((x) => x.join('')))),
      safeResolve(() => dns.resolveCname(host)),
      safeResolve(() => dns.resolveSoa(host)),
    ]);
    res.json({
      host,
      queriedAt: new Date().toISOString(),
      records: { A: a, AAAA: aaaa, MX: mx, NS: ns, TXT: txt, CNAME: cname, SOA: Array.isArray(soa) ? null : soa },
    });
  });

  // 6. RECON: WHOIS / RDAP + OFAC SDN Auto Cross-Check
  app.get('/api/osint/whois', async (req, res) => {
    const host = sanitizeHost(req.query.host);
    if (!host || net.isIP(host)) {
      return res.status(400).json({ error: 'Masukkan nama domain publik yang valid (contoh: github.com)' });
    }
    const tld = host.split('.').pop();
    const rdapUrls = [];
    if (tld === 'com' || tld === 'net') rdapUrls.push(`https://rdap.verisign.com/${tld}/v1/domain/${encodeURIComponent(host)}`);
    if (tld === 'org') rdapUrls.push(`https://rdap.publicinterestregistry.org/rdap/domain/${encodeURIComponent(host)}`);
    rdapUrls.push(`https://rdap.iana.org/domain/${encodeURIComponent(host)}`);

    let rdapData = null;
    for (const u of rdapUrls) {
      try {
        const r = await fetch(u, { signal: AbortSignal.timeout(7000), headers: { 'User-Agent': 'MagicEye-RDAP/20', Accept: 'application/rdap+json, application/json' } });
        if (r.ok) {
          rdapData = await r.json();
          break;
        }
      } catch (_) {}
    }

    let ns = [];
    let soa = null;
    try { ns = await dns.resolveNs(host); } catch (_) {}
    try { soa = await dns.resolveSoa(host); } catch (_) {}

    const events = {};
    for (const ev of rdapData?.events || []) {
      if (ev.eventAction && ev.eventDate) events[ev.eventAction] = ev.eventDate;
    }
    const entities = (rdapData?.entities || []).map((e) => {
      const fn = e.vcardArray?.[1]?.find((x) => x[0] === 'fn')?.[3];
      return { roles: e.roles || [], name: fn || e.handle || 'Unknown' };
    });

    const combinedText = [host, ...entities.map((e) => e.name), ...ns, soa?.nsname || ''].join(' ');
    const sdnMatches = crossCheckSdnText(combinedText);

    res.json({
      host,
      source: rdapData ? 'RDAP Registry' : 'DNS SOA/NS Fallback',
      status: rdapData?.status || [],
      registrar: entities.find((e) => e.roles.includes('registrar'))?.name || soa?.nsname || '—',
      entities,
      nameservers: (rdapData?.nameservers || []).map((n) => n.ldhName).filter(Boolean).length
        ? rdapData.nameservers.map((n) => n.ldhName).filter(Boolean)
        : ns,
      created: events.registration || null,
      updated: events['last changed'] || null,
      expires: events.expiration || null,
      sdnMatches,
    });
  });

  // 7. RECON: SSL/TLS Certificate Chain Inspector (strict public-IP SSRF guard)
  app.get('/api/osint/ssl', async (req, res) => {
    const host = sanitizeHost(req.query.host);
    if (!host) {
      return res.status(400).json({ error: 'Masukkan domain publik yang valid (contoh: github.com)' });
    }
    try {
      const ip = await resolvePublicIp(host);
      const certInfo = await new Promise((resolve, reject) => {
        const socket = tls.connect(
          { host: ip, port: 443, servername: net.isIP(host) ? undefined : host, rejectUnauthorized: false, timeout: 6000 },
          () => {
            try {
              const cert = socket.getPeerCertificate(true);
              const protocol = socket.getProtocol();
              const cipher = socket.getCipher();
              const authorized = socket.authorized;
              socket.end();
              if (!cert || !cert.subject) return reject(new Error('Sertifikat TLS tidak ditemukan'));
              const validToMs = Date.parse(cert.valid_to || '');
              const daysRemaining = Number.isFinite(validToMs) ? Math.floor((validToMs - Date.now()) / 86400000) : null;
              resolve({
                host,
                resolvedIp: ip,
                authorized,
                protocol,
                cipher: cipher?.name || '—',
                subject: cert.subject?.CN || host,
                issuer: cert.issuer?.O || cert.issuer?.CN || '—',
                validFrom: cert.valid_from || '',
                validTo: cert.valid_to || '',
                daysRemaining,
                san: String(cert.subjectaltname || '')
                  .split(',')
                  .map((s) => s.trim().replace(/^DNS:/, ''))
                  .filter(Boolean)
                  .slice(0, 16),
                fingerprint256: cert.fingerprint256 || '',
              });
            } catch (err) {
              reject(err);
            }
          }
        );
        socket.on('timeout', () => {
          socket.destroy();
          reject(new Error('Koneksi TLS timeout'));
        });
        socket.on('error', (err) => reject(err));
      });
      return res.json(certInfo);
    } catch (err) {
      return res.status(400).json({ error: err.message || 'Gagal inspeksi SSL/TLS' });
    }
  });

  // 8. RECON: IP Intelligence + OFAC SDN Auto Cross-Check
  app.get('/api/osint/ip', async (req, res) => {
    const rawTarget = sanitizeHost(req.query.ip);
    if (!rawTarget) {
      return res.status(400).json({ error: 'Masukkan IP publik atau domain yang valid (contoh: 8.8.8.8)' });
    }
    try {
      const ip = await resolvePublicIp(rawTarget);
      const r = await fetch(`https://ipwho.is/${encodeURIComponent(ip)}`, { signal: AbortSignal.timeout(8000), headers: UA_HDR });
      if (!r.ok) throw new Error('ipwho.is HTTP ' + r.status);
      const d = await r.json();
      if (d.success === false) return res.status(400).json({ error: d.message || 'IP tidak valid' });
      const sdnMatches = crossCheckSdnText(`${d.connection?.org || ''} ${d.connection?.isp || ''} ${d.country || ''}`);
      return res.json({
        query: rawTarget,
        ip: d.ip,
        type: d.type,
        country: d.country,
        countryCode: d.country_code,
        region: d.region,
        city: d.city,
        lat: d.latitude,
        lng: d.longitude,
        asn: d.connection?.asn ? `AS${d.connection.asn}` : '—',
        org: d.connection?.org || '—',
        isp: d.connection?.isp || '—',
        timezone: d.timezone?.id || '—',
        sdnMatches,
      });
    } catch (err) {
      return res.status(400).json({ error: err.message || 'Gagal memuat IP Intel' });
    }
  });

  // 9. RECON: Safe Public Service Port Fingerprinting (allowlisted public ports + SSRF blocked)
  const SAFE_PORTS = [
    { port: 22, service: 'SSH' },
    { port: 53, service: 'DNS' },
    { port: 80, service: 'HTTP' },
    { port: 443, service: 'HTTPS' },
    { port: 8080, service: 'HTTP-Alt' },
    { port: 8443, service: 'HTTPS-Alt' },
  ];
  app.get('/api/osint/ports', async (req, res) => {
    const host = sanitizeHost(req.query.host);
    if (!host) {
      return res.status(400).json({ error: 'Masukkan domain/IP publik yang valid (IP privat diblokir)' });
    }
    try {
      const ip = await resolvePublicIp(host);
      const results = await Promise.all(
        SAFE_PORTS.map(
          ({ port, service }) =>
            new Promise((resolve) => {
              const start = Date.now();
              const sock = new net.Socket();
              let done = false;
              const finish = (open) => {
                if (done) return;
                done = true;
                sock.destroy();
                resolve({ port, service, open, latencyMs: open ? Date.now() - start : null });
              };
              sock.setTimeout(1800);
              sock.once('connect', () => finish(true));
              sock.once('timeout', () => finish(false));
              sock.once('error', () => finish(false));
              sock.connect(port, ip);
            })
        )
      );
      return res.json({ host, resolvedIp: ip, scannedAt: new Date().toISOString(), ports: results });
    } catch (err) {
      return res.status(400).json({ error: err.message || 'Port check ditolak' });
    }
  });

  // 10. RECON: Live CVE Vulnerability Lookup (NIST NVD 2.0)
  const cveCache = new Map();
  app.get('/api/osint/cve', async (req, res) => {
    const q = String(req.query.q || '').trim().slice(0, 80);
    const key = q.toLowerCase() || '__latest__';
    const now = Date.now();
    const hit = cveCache.get(key);
    if (hit && now - hit.at < 15 * 60 * 1000) return res.json(hit.data);

    try {
      const url = q
        ? /^CVE-\d{4}-\d{4,}$/i.test(q)
          ? `https://services.nvd.nist.gov/rest/json/cves/2.0?cveId=${encodeURIComponent(q.toUpperCase())}`
          : `https://services.nvd.nist.gov/rest/json/cves/2.0?keywordSearch=${encodeURIComponent(q)}&resultsPerPage=15`
        : 'https://services.nvd.nist.gov/rest/json/cves/2.0?resultsPerPage=15';
      const r = await fetch(url, { signal: AbortSignal.timeout(12000), headers: UA_HDR });
      if (!r.ok) throw new Error('NVD HTTP ' + r.status);
      const raw = await r.json();
      const items = (raw.vulnerabilities || []).map((v) => {
        const cve = v.cve || {};
        const desc = (cve.descriptions || []).find((d) => d.lang === 'en')?.value || '';
        const cvss =
          cve.metrics?.cvssMetricV31?.[0]?.cvssData ||
          cve.metrics?.cvssMetricV30?.[0]?.cvssData ||
          cve.metrics?.cvssMetricV2?.[0]?.cvssData ||
          null;
        return {
          id: cve.id || 'CVE',
          published: cve.published || '',
          severity: cvss?.baseSeverity || 'INFO',
          score: cvss?.baseScore ?? null,
          description: desc.slice(0, 320),
          url: `https://nvd.nist.gov/vuln/detail/${encodeURIComponent(cve.id || '')}`,
        };
      });
      const payload = { query: q, total: raw.totalResults ?? items.length, items };
      cveCache.set(key, { at: now, data: payload });
      return res.json(payload);
    } catch (_) {
      return res.status(502).json({ error: 'NIST NVD sedang lambat/rate-limited, coba lagi sebentar', items: [] });
    }
  });

  // 11. RECON: Crypto Wallet Trace (BTC blockstream.info + ETH Blockscout + OFAC SDN match)
  app.get('/api/osint/crypto', async (req, res) => {
    const address = String(req.query.address || '').trim();
    if (!address || address.length < 24 || address.length > 90) {
      return res.status(400).json({ error: 'Masukkan alamat wallet BTC atau ETH (0x...) yang valid' });
    }
    const ofac = await ensureOfacCryptoLoaded();

    // Ethereum
    if (/^0x[a-fA-F0-9]{40}$/.test(address)) {
      const sanctioned = ofac.eth.has(address.toLowerCase());
      try {
        const r = await fetch(`https://eth.blockscout.com/api/v2/addresses/${address}`, {
          signal: AbortSignal.timeout(9000),
          headers: UA_HDR,
        });
        if (!r.ok) throw new Error('Blockscout HTTP ' + r.status);
        const d = await r.json();
        const wei = BigInt(d.coin_balance || '0');
        const ethBalance = Number(wei / BigInt(1e12)) / 1e6;
        return res.json({
          chain: 'ETH',
          address,
          sanctioned,
          sanctionSource: sanctioned ? 'US OFAC SDN Digital Currency List' : null,
          balance: `${ethBalance.toFixed(6)} ETH`,
          isContract: Boolean(d.is_contract),
          name: d.name || d.ens_domain_name || null,
          txCount: d.transactions_count ?? null,
          explorerUrl: `https://eth.blockscout.com/address/${address}`,
        });
      } catch (_) {
        return res.json({
          chain: 'ETH',
          address,
          sanctioned,
          sanctionSource: sanctioned ? 'US OFAC SDN Digital Currency List' : null,
          balance: 'Tidak tersedia sementara',
          explorerUrl: `https://eth.blockscout.com/address/${address}`,
        });
      }
    }

    // Bitcoin
    if (/^(bc1|[13])[a-zA-HJ-NP-Z0-9]{25,62}$/.test(address)) {
      const sanctioned = ofac.btc.has(address);
      try {
        const r = await fetch(`https://blockstream.info/api/address/${encodeURIComponent(address)}`, {
          signal: AbortSignal.timeout(9000),
          headers: UA_HDR,
        });
        if (!r.ok) throw new Error('Blockstream HTTP ' + r.status);
        const d = await r.json();
        const funded = Number(d.chain_stats?.funded_txo_sum || 0);
        const spent = Number(d.chain_stats?.spent_txo_sum || 0);
        const btcBal = (funded - spent) / 1e8;
        const totalRecv = funded / 1e8;
        return res.json({
          chain: 'BTC',
          address,
          sanctioned,
          sanctionSource: sanctioned ? 'US OFAC SDN Digital Currency List' : null,
          balance: `${btcBal.toFixed(8)} BTC`,
          totalReceived: `${totalRecv.toFixed(8)} BTC`,
          txCount: Number(d.chain_stats?.tx_count || 0),
          explorerUrl: `https://blockstream.info/address/${encodeURIComponent(address)}`,
        });
      } catch (_) {
        return res.json({
          chain: 'BTC',
          address,
          sanctioned,
          sanctionSource: sanctioned ? 'US OFAC SDN Digital Currency List' : null,
          balance: 'Tidak tersedia sementara',
          explorerUrl: `https://blockstream.info/address/${encodeURIComponent(address)}`,
        });
      }
    }

    return res.status(400).json({ error: 'Format alamat tidak dikenali (dukung BTC legacy/bech32 atau ETH 0x...)' });
  });

  // 12. RECON: OFAC SDN Sanctions Search (Entities + Digital Currency Addresses)
  app.get('/api/osint/sanctions', async (req, res) => {
    const q = String(req.query.q || '').trim().toLowerCase();
    const ofac = await ensureOfacCryptoLoaded();

    const entityMatches = q
      ? CURATED_SDN_ENTITIES.filter(
          (e) =>
            e.name.toLowerCase().includes(q) ||
            e.type.toLowerCase().includes(q) ||
            e.country.toLowerCase().includes(q) ||
            e.program.toLowerCase().includes(q) ||
            e.remarks.toLowerCase().includes(q)
        )
      : CURATED_SDN_ENTITIES;

    const cryptoMatches = [];
    if (q.length >= 6) {
      for (const a of ofac.eth) {
        if (a.includes(q)) {
          cryptoMatches.push({ id: `OFAC-ETH-${a.slice(2, 8)}`, name: a, type: 'ETH Wallet (OFAC SDN)', program: 'CYBER2 / SDN', country: 'Global', remarks: 'Alamat Ethereum tercantum di daftar sanksi US OFAC SDN' });
          if (cryptoMatches.length >= 8) break;
        }
      }
      for (const a of ofac.btc) {
        if (a.toLowerCase().includes(q)) {
          cryptoMatches.push({ id: `OFAC-BTC-${a.slice(0, 8)}`, name: a, type: 'BTC Wallet (OFAC SDN)', program: 'CYBER2 / SDN', country: 'Global', remarks: 'Alamat Bitcoin tercantum di daftar sanksi US OFAC SDN' });
          if (cryptoMatches.length >= 14) break;
        }
      }
    }

    res.json({
      query: q,
      ofacEthCount: ofac.eth.size,
      ofacBtcCount: ofac.btc.size,
      samples: ofac.samples,
      results: [...cryptoMatches, ...entityMatches].slice(0, 30),
    });
  });

  // Warm OFAC crypto lists shortly after boot
  setTimeout(() => { ensureOfacCryptoLoaded().catch(() => {}); }, 2500);
}

module.exports = { registerOsirisRoutes, isPrivateIp, sanitizeHost, geoparseText };
