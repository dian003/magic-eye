# Magic Eye — Dashboard Pantau CCTV Lalu Lintas Live & Intel

Aplikasi web SPA (Single Page Application) untuk memantau **5.470 kamera CCTV lalu lintas** (Jakarta, Jakarta Timur, Tol, Bekasi, Bogor, Tangerang, Puncak, Nusantara, Dunia) beserta **16 layer intel real-time** (Gempa BMKG/USGS, NASA FIRMS, KLHK SiPongi, Satelit SGP4, Penerbangan ADS-B, Angin Open-Meteo, Radar Hujan RainViewer, Cuaca Ekstrem EONET, Bus & Halte TransJakarta, Kapal AIS, Peluncuran Roket, Berita & Radio Dunia, Selat Strategis, Garis Konflik, Kanal TV).

## Arsitektur & Stack
- **Frontend**: React 19, TypeScript, Vite, CSS Design Tokens (Light/Dark + 5 palet + Glass/Solid), GSAP (GreenSock Animation Platform), Lucide Icons, Leaflet 2D, HLS.js, `satellite.js`.
- **Backend**: Express + Vite Middleware (`server.js`) dengan proxy HLS anti-CORS (`/api/proxy/stream`), Server-Sent Events (`/api/sse`), dataset kamera base terkompresi gzip (`/api/cameras-base`), dan endpoint intel.
- **Pengujian**: Vitest (`npm test`) untuk utilitas format, filter/selektor kamera, pencarian terdekat Haversine, routing, dan aturan reduced-motion.

## Struktur Direktori
```text
src/
  app/          # AppShell persisten (sidebar, topbar, overlay global)
  charts/       # Grafik SVG animatif (BarChart, DonutChart, LineAreaChart, Sparkline, CountUpNumber)
  components/   # SplitHeading, SlidingTabs, MagneticButton, CameraCard3D, CameraPlayerModal, Drawer, CommandPalette
  features/     # overview, map, cameras, intel, analytics, settings
  motion/       # Token durasi/easing GSAP, reduced-motion, orchestrator hooks
  services/     # API client, formatter Intl, Haversine, ekspor CSV/JSON
  store/        # Typed state, pure selectors, AppContext (History API + SSE)
  styles/       # reset, tokens, themes, components, motion, sensor-modes
  tests/        # Unit tests Vitest
```

## Perintah Pengembangan
- `npm run dev` — Jalankan server Express + Vite dev pada port `3000`
- `npm run build` — Bangun bundle produksi Vite ke `dist/`
- `npm start` — Jalankan server mode produksi
- `npm run lint` — Periksa tipe TypeScript (`tsc --noEmit`) & sintaks server
- `npm test` — Jalankan unit test Vitest

## Motion Inventory
| Komponen / Efek | Mekanisme GSAP / CSS | Properti GPU | Reduced Motion / Calm |
| --- | --- | --- | --- |
| Route Outlet Transition | `useRouteEnter` + `gsap.context()` | `opacity`, `transform` | Crossfade instan (`<= 60ms`), tanpa geser |
| Stagger Reveal (`[data-stagger]`) | GSAP stagger capped 18 item | `opacity`, `y` | Nonaktif (langsung tampil) |
| SplitHeading | Mask per kata + `aria-label` | `yPercent`, `opacity` | Langsung tampil tanpa translasi |
| Sliding Nav & Tab Indicator | `useSlidingIndicator` + `ResizeObserver` | `transform`, `width`/`height` | Pindah instan (`0ms`) |
| MagneticButton | `gsap.quickTo` (±6px, fine pointer) | `x`, `y` | Nonaktif pada touch & reduced motion |
| CameraCard3D | Perspective tilt (±7°), glare, 180° flip, frost | `rotateX`, `rotateY`, `--gx`/`--gy` | Tilt nonaktif; tombol flip tetap berfungsi |
| SVG Charts & KPI Count-Up | `scaleY`, `strokeDashoffset`, tween angka | SVG transform / stroke | Langsung ke nilai akhir |
| Modal, Drawer & Command Palette | `useOverlayMotion` + FocusTrapOverlay | `opacity`, `transform` | Fade cepat tanpa skala/geser |
