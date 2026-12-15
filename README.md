# WISNU — Wisata Nusantara

Dashboard visualisasi perjalanan wisatawan nusantara menurut provinsi asal dan provinsi tujuan di 38 provinsi Indonesia, dengan data dari Badan Pusat Statistik (BPS) periode 2020–2026.

Proyek ini dibangun dengan arsitektur **multi-DBMS**: data provinsi asal disimpan di **PostgreSQL (Supabase)**, data provinsi tujuan di **MySQL (TiDB Cloud)**, lalu keduanya digabungkan oleh **REST API FastAPI** yang dideploy di **Vercel** dan dikonsumsi oleh frontend berbasis HTML/JavaScript native.

> **URL Dashboard:** `https://wisnu-dashboard-web.vercel.app/`

## Daftar Isi

- [Sumber Data dan Proses ETL](#sumber-data-dan-proses-etl)
- [Fitur](#fitur)
- [Arsitektur](#arsitektur)
- [Tech Stack](#tech-stack)
- [Struktur Folder](#struktur-folder)
- [Keterbatasan yang Diketahui](#keterbatasan-yang-diketahui)
- [Kredit dan Lisensi](#kredit-dan-lisensi)

## Sumber Data dan Proses ETL

**Sumber:** Badan Pusat Statistik (BPS) — _Jumlah Perjalanan Wisatawan Nusantara Menurut Provinsi Asal / Tujuan (Perjalanan)_, 38 provinsi, per bulan, tahun 2020–2026. File diunduh dalam format CSV dan disimpan di `backend/data/`

> **URL Provinsi Asal:** `https://www.bps.go.id/id/statistics-table/2/MTE4OSMy/jumlah-perjalanan-wisatawan-nusantara-menurut-provinsi-asal.html`
> **URL Provinsi Tujuan:** `https://www.bps.go.id/id/statistics-table/2/MjIwMSMy/jumlah-perjalanan-wisatawan-nusantara-menurut-provinsi-tujuan--perjalanan-.html`

**Transformasi di `seeder.py`:**

1. Tahun diambil dari nama file (`Asal 2024.csv` → `2024`).
2. Tiga baris header BPS dilewati; kolom pertama dinamai `provinsi`.
3. Nama provinsi di-_strip_ dan diubah menjadi **huruf kapital**; baris `INDONESIA` (total nasional) dibuang.
4. Format _wide_ (kolom Januari–Desember) diubah menjadi format _long_ dengan `melt`.
5. Nama bulan dipetakan ke angka bulan (1–12), dan nilai diubah ke integer (`Int64`, nilai kosong tetap `NA`).

**Skema tabel** (sama untuk `perjalanan_asal` dan `perjalanan_tujuan`):

| Kolom               | Keterangan                      |
| ------------------- | ------------------------------- |
| `provinsi`          | Nama provinsi (huruf kapital)   |
| `tahun`             | Tahun data                      |
| `bulan`             | Nomor bulan (1–12)              |
| `nama_bulan`        | Nama bulan (Januari … Desember) |
| `jumlah_perjalanan` | Jumlah perjalanan wisatawan     |

## Fitur

- **Ringkasan** — gambaran umum total perjalanan asal dan tujuan.
- **Tren bulanan** — pola perjalanan per bulan pada tahun yang dipilih.
- **Provinsi asal** dan **provinsi tujuan** — peringkat, proporsi, dan sebaran perjalanan per provinsi.
- **Peta choropleth** — peta 38 provinsi berbasis GeoJSON dengan skala warna **logaritmik** atau **linear**; klik provinsi di daftar untuk menyorotnya di peta.
- **Perbandingan asal vs tujuan** — dua agregat perjalanan dalam satu perspektif, termasuk _net flow_ (tujuan − asal).
- **Data Explorer** — pratinjau dataset dari API, pengaturan koneksi API, dan impor CSV lokal saat API terputus.
- **Metodologi dan sumber** — penjelasan data dan cara membacanya.
- **Filter** tahun, bulan, dan provinsi.

## Arsitektur

```mermaid
flowchart LR
    CSV["CSV BPS<br/>(backend/data)"] --> SEED["seeder.py<br/>(ETL: pandas)"]
    SEED -->|perjalanan_asal| PG[("PostgreSQL<br/>Supabase")]
    SEED -->|perjalanan_tujuan| MY[("MySQL<br/>TiDB Cloud")]
    PG --> API["FastAPI REST API<br/>Vercel"]
    MY --> API
    API -->|GET /api/dashboard| FE["Frontend<br/>HTML + JS + Plotly + GeoJSON"]
```

**Alur singkat**

1. File CSV BPS (`Asal <tahun>.csv` dan `Tujuan <tahun>.csv`) dibersihkan dan diubah bentuknya oleh `seeder.py`.
2. Data **asal** dimuat ke tabel `perjalanan_asal` di **PostgreSQL (Supabase)**; data **tujuan** dimuat ke tabel `perjalanan_tujuan` di **MySQL (TiDB Cloud)**.
3. Endpoint `GET /api/dashboard` membaca **kedua** database, menggabungkan baris berdasarkan kunci `(provinsi, tahun, bulan, nama_bulan)`, lalu menghitung `net_flow` dan ringkasan total.
4. Frontend mengambil data dari API satu kali, lalu memfilter dan memvisualisasikannya di sisi klien.

## Tech Stack

| Lapisan            | Teknologi                                                                                                   |
| ------------------ | ----------------------------------------------------------------------------------------------------------- |
| Backend / REST API | Python, [FastAPI](https://fastapi.tiangolo.com/), SQLAlchemy                                                |
| Driver basis data  | `psycopg2-binary` (PostgreSQL), `PyMySQL` + `cryptography` (MySQL)                                          |
| ETL / Seeder       | pandas, python-dotenv, certifi                                                                              |
| Basis data         | PostgreSQL di [Supabase](https://supabase.com/), MySQL di [TiDB Cloud](https://www.pingcap.com/tidb-cloud/) |
| Deployment         | [Vercel](https://vercel.com/) (serverless Python)                                                           |
| Frontend           | HTML, CSS, JavaScript native (tanpa framework dan tanpa build step)                                         |
| Visualisasi        | [Plotly.js](https://plotly.com/javascript/)                                                                 |
| Peta               | GeoJSON 38 provinsi Indonesia                                                                               |

## Struktur Folder

```
.
├── backend/
│   ├── data/                  # CSV mentah BPS (Asal & Tujuan, 2020–2026)
│   ├── main.py                # Aplikasi FastAPI (endpoint /api & /api/dashboard)
│   ├── seeder.py              # ETL: CSV → PostgreSQL & MySQL
│   └── requirements.txt
├── frontend/
│   ├── assets/                # plotly.min.js, GeoJSON 38 provinsi, logo, lisensi
│   ├── css/style.css
│   ├── js/
│   │   ├── app.js             # Routing, tampilan halaman, grafik
│   │   ├── data.js            # Adapter & validasi data API
│   │   └── map.js             # Peta choropleth
│   ├── tests/api-adapter.test.cjs
│   ├── API-CONTRACT.md        # Kontrak data API ↔ frontend
│   └── index.html
├── vercel.json                # Rewrite /api/* → backend/main.py
└── README.md
```

## Keterbatasan yang Diketahui

- **Nilai kosong menjadi nol.** API saat ini mengubah `NULL` menjadi `0` (`int(... or 0)`), sehingga data yang memang kosong tidak dapat dibedakan dari nilai nol yang sebenarnya. Frontend sudah siap menangani `null`, tetapi backend perlu mempertahankan `NULL` sebelum hasil statistik dinilai final.
- **Baris nasional dikecualikan.** Baris `INDONESIA` dibuang saat ETL dan diabaikan di frontend; frontend juga tidak menjumlahkan dua perspektif (asal dan tujuan) menjadi satu angka.
- **Data tahun berjalan belum lengkap.** Bulan yang belum dirilis BPS tidak memiliki nilai.
- **Tidak ada endpoint impor.** Impor CSV hanya tersedia di frontend saat terputus dari API.
- **Seeder bersifat destruktif** (`replace`), lihat peringatan di atas.

## Kredit dan Lisensi

- **Data:** Badan Pusat Statistik (BPS) — Statistik Wisatawan Nusantara.
- **GeoJSON batas provinsi:** [Indonesia GeoJSON & TopoJSON Maps (38 Provinces)](https://github.com/denyherianto/indonesia-geojson-topojson-maps-with-38-provinces) oleh denyherianto, lisensi [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Berkas telah disederhanakan dan disesuaikan untuk proyek ini (lihat `frontend/assets/GEOJSON-LICENSE.txt`).
- **Plotly.js:** © Plotly Technologies Inc., lisensi MIT (lihat `frontend/assets/PLOTLY-LICENSE.txt`).

### Tim

| Nama                     | NIM             |
| ------------------------ | --------------- |
| `Lufiana Kurnia`         | `230660121149`  |
| `Asep Suherman`          | `230660121011`  |
| `Nabila Nur Rozak`       | `230660121059`  |
| `Rama Maulana Nurrahman` | ` 230660121169` |
