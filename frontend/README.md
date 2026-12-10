# WISNU V1.1 — Wisata Nusantara
Frontend desain WISNU V1.0, disesuaikan dengan FastAPI teman kelompok (LufianaKurnia/Dashboard-wisnu). Tidak ada dataset bawaan. 

## Jalankan frontend
Ekstrak ZIP, lalu `cd ~/Downloads/WISNU-V1.1-Frontend` dan `python3 -m http.server 8080`. Buka http://localhost:8080. Data Explorer → Koneksi API → masukkan URL server yang berjalan (misalnya http://127.0.0.1:8000), lalu Hubungkan. Jika berhasil, dashboard membaca GET /api/dashboard dan mengisi grafik serta filter. URL GitHub bukan URL API.

## Backend
Jika belum di-deploy, clone repositori backend ke folder terpisah. Backend membutuhkan .env di root repo dengan PG_URL dan MYSQL_URL yang valid dan tabel yang sudah tersedia. Jangan meminta/membagikan password database di chat; teman yang memiliki akses dapat menjalankan server atau menyediakan URL HTTPS. Jalankan dari folder backend: `python -m uvicorn main:app --host 127.0.0.1 --port 8000`. Dokumentasi: http://127.0.0.1:8000/docs. Jangan menjalankan seeder.py terhadap database yang digunakan bersama tanpa izin karena if_exists='replace'.

API hanya-baca. Impor CSV lokal tersedia jika koneksi API diputus. Nol dari API sekarang mungkin sebenarnya data hilang; backend perlu mempertahankan null. Frontend mendukung null, mengabaikan baris nasional dan tidak menjumlahkan dua perspektif. Lihat API-CONTRACT.md.

## Uji
`node tests/api-adapter.test.cjs` (opsional, Node.js hanya untuk pengujian). Tes menggunakan respons uji sesuai schema API, bukan koneksi database sebenarnya.
