EWCPD — LOCAL VS CODE PROTOTYPE
================================

STRUKTUR
EWCPD/
├── index.html
├── css/style.css
├── js/app.js
├── js/ews.js
├── js/decision.js
└── data/pengaduan.csv

CARA MENJALANKAN
1. Extract folder EWCPD.
2. Buka folder EWCPD di VS Code.
3. Install extension "Live Server" jika belum ada.
4. Klik kanan index.html → Open with Live Server.
5. Browser akan membuka dashboard.
6. Jika data CSV berubah, klik "Refresh Data".

JANGAN membuka index.html dengan double-click file:// karena browser dapat memblokir fetch CSV.

UPDATE DATA BULANAN
- Buka data/pengaduan.csv.
- Tambahkan baris pengaduan baru.
- Jangan mengubah nama kolom.
- Simpan.
- Klik Refresh Data di dashboard.

KOLOM CSV
tanggal,sumber,wilayah,pujk,masalah,produk,jenis_pujk,status

Catatan:
- Satu baris = satu pengaduan.
- Untuk Walk-in, wilayah boleh kosong jika memang tidak tersedia.
- Jangan memasukkan NIK, nomor telepon, alamat lengkap, atau data pribadi ke dataset dashboard publik.

EWS PROTOTYPE
Volume 40% + Growth 30% + Persistence 20% + Trend 10%.
Batas:
HIGH >= 60
WATCH >= 30
LOW < 30

Forecast pada prototype saat ini adalah outlook sederhana berbasis tren dan harus divalidasi/backtesting sebelum digunakan sebagai forecast operasional.


PRESENTASI — GRAFIK RISK VS VOLUME
==================================
Grafik ini menjawab pertanyaan: "Apakah wilayah yang paling banyak pengaduannya otomatis paling berisiko?"

Tidak selalu.

- Sumbu X = jumlah pengaduan (Volume).
- Sumbu Y = Risk Score.
- Titik HIGH = sinyal risiko relatif tinggi.
- Titik WATCH = perlu dipantau.
- Titik LOW = sinyal relatif rendah.

Narasi presentasi yang disarankan:
"Dashboard tidak hanya mencari wilayah dengan jumlah pengaduan terbanyak. Sistem juga melihat perubahan, keberulangan, dan arah tren. Karena itu, wilayah dengan volume kecil tetapi lonjakan pertumbuhan yang tinggi tetap dapat muncul sebagai Early Warning."

Catatan metodologis:
Risk Score saat ini adalah model prototype. Bobot dan threshold belum dianggap final sampai diuji menggunakan data historis/backtesting.
