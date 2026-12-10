# WISNU V1.1 — API aktual Dashboard-wisnu
Sumber: https://github.com/LufianaKurnia/Dashboard-wisnu/blob/main/backend/main.py (blob 50a4d5ca3ca39e8e5819bed1ad7e4e333b59ff05).

GET /api/dashboard menerima parameter opsional tahun, bulan, provinsi. Frontend mengambil seluruh record sekali, lalu melakukan filter lokal. Respons berisi total_records, summary dan data. Setiap record data memuat provinsi, tahun, bulan, nama_bulan, jumlah_perjalanan_asal, jumlah_perjalanan_tujuan, net_flow. Frontend mengubah kedua nilai menjadi dua array normalisasi terpisah. Nilai null dikecualikan; nol valid tetap dipertahankan. Baris INDONESIA dikecualikan. API aktual saat ini mengisi null menjadi 0, sehingga tidak dapat dibedakan dari nol asli. Backend perlu mempertahankan null untuk data kosong sebelum hasil statistik dinilai final.

Tidak ada POST /api/import pada backend ini. Impor lokal tersedia hanya saat terputus dari API. Jangan mengirim rahasia database melalui frontend. Gunakan URL server FastAPI, bukan URL GitHub. Untuk deployment lintas origin, izinkan origin frontend melalui CORS, dan gunakan HTTPS di kedua sisi.
