# Magic Eye

Peta CCTV live satu file (Leaflet 2D) + server Node zero-dependency.
Versi saat ini: **v19.5** (15 Desember 2026).

## Isi

- **216.814 kamera** — registri dasar Indonesia (Pemprov DKI, ATCS, tol, TransJakarta, dll.)
  digabung dengan kamera publik Argos Atlas, dikelompokkan per kategori lokasi
  (Jakarta, Jakarta Timur, Tol, Bekasi, Bogor, Tangerang, Puncak, Nusantara, Dunia).
- **Badge LIVE yang terverifikasi** — server mengecek master playlist HLS + segmen
  sebelum kamera boleh berlabel LIVE; yang mati di sumbernya berlabel MATI.
- **Lazy loading** — kamera Argos dimuat per viewport (bbox), bukan semuanya sekaligus.
- **Layer Intel** — satelit orbital (CelesTrak TLE + SGP4), penerbangan ADS-B,
  gempa (USGS + BMKG), kebakaran (NASA FIRMS), cuaca buruk (NASA EONET),
  angin (Open-Meteo), radar hujan RainViewer dengan timeline, peluncuran roket,
  kapal AIS (Digitraffic, Laut Baltik), radio dunia (radio-browser.info),
  layer Argos (selat & chokepoint, garis depan, kanal TV), TransJakarta,
  titik api KLHK, klik peta = CCTV terdekat, share-link tampilan, pencarian koordinat.
- **Mode sensor** FLIR / NVG / CRT / Noir dan **HUD taktis + kotak deteksi**,
  diport dari fitur God's Eye View (bilawalsidhu/gods-eye-view) ke arsitektur 2D.
- Kartu kamera compact dengan minimize + drag-reorder, palette Ctrl+K, tema terang/gelap.

## Menjalankan

```bash
node server.js        # PORT env opsional, default 8899
```

Lalu buka `http://localhost:8899/`.

Catatan data: `argos-cameras.json` (±23 MB, dataset kamera Argos hasil olahan)
tidak ikut di repo ini karena batas ukuran push; tanpa file itu server tetap
jalan dengan kamera dasar saja. File `features/*.json` dan `argos-base-keys.json`
sudah termasuk.

## Sumber data

Argos Atlas, CelesTrak, RainViewer, Digitraffic, radio-browser.info, USGS, BMKG,
NASA FIRMS/EONET, Open-Meteo, Launch Library 2, Esri, CARTO, OpenStreetMap.
