# Harta

App networth peribadi. Satu pengguna. Data dalam MySQL, app dalam browser.

```
Browser (React, :5173)  →  API (Node, :3000)  →  MySQL (:3306)
```

MySQL tak boleh dicakap terus oleh browser, sebab itu ada API di tengah. App tak boleh papar apa-apa kalau API atau MySQL tak hidup.

## Pasang kali pertama

1. Salin `.env.example` ke `.env`, isi `DB_PASSWORD`.
2. Cipta database dan jadual:

```bash
mysql -u root -p < server/schema.sql
```

3. Pasang kebergantungan dan masukkan data permulaan:

```bash
npm install
copy server\seed.example.json server\seed.json
npm run seed
```

`server/seed.json` ialah fail peribadi (tak masuk git). Fail `server/seed.example.json` ialah data demo. `npm run seed` tolak kalau pangkalan data dah ada akaun. Untuk tulis ganti juga, guna `npm run seed -- --force`.

## Guna setiap hari

```bash
npm start
```

Satu arahan: API di `http://localhost:3000` dan app di `http://localhost:5173`. Buka app di browser.

Kalau nak jalankan berasingan: `npm run api` dan `npm run dev`.

## Dua bahagian

App ni ada dua bahagian yang berasingan sepenuhnya:

- **Wang Saya** — baki pelaburan yang awak taip setiap bulan. Jumlah kekayaan, graf, zakat, duit tahan dan matlamat semua baca nombor ini. Belanja tidak pernah mengubahnya.
- **Belanja** — rekod duit masuk dan keluar. Ia tidak menyentuh baki pelaburan.

## Halaman Belanja

- **Transaksi** — satu senarai untuk tiga jenis: **masuk** (duit diterima), **keluar** (belanja) dan **pindah** (duit bergerak antara akaun). Akaun tidak wajib.
- **Bajet & bil** (di submenu Belanja & Bajet): had per kategori, bil tetap dengan hari bayar, dan pelepasan cukai LHDN.
- **Pelepasan cukai** — jumlah terkumpul tahun itu per kategori LHDN, dengan had biasa. Anggaran, bukan nasihat cukai.

## Halaman Rancang
Tiga kalkulator, semuanya guna nombor yang sama:

- **Zakat** — nisab 85 gram kali harga emas, harta yang ditanda zakat tolak hutang yang ditanda zakat, kadar 2.5%. Status haul dikira dari tarikh mula yang awak set. Setiap bulan dibandingkan dengan harga emas simpanan terdekat sebelum akhir bulan itu. Kalau langsung tiada harga simpanan, ia guna harga hari ini, jadi ia anggaran.
- **Berapa lama duit tahan** — duit boleh cair dibahagi belanja bulanan. Ada juga nombor bebas kewangan (25 kali belanja setahun).
- **Matlamat** — sasaran, kemajuan, dan unjuran bulan sampai ikut purata pertumbuhan 6 bulan terakhir.

## Data dalam database

| Jadual | Isi |
|---|---|
| `accounts` | Satu baris setiap akaun: nama, kategori, tanda boleh cair, tanda zakat, bulan arkib |
| `balances` | Satu baris setiap (akaun, bulan). `decimal(15,2)`, jadi sen tepat |
| `goals` | Matlamat: nama, sasaran, tarikh sasaran (boleh kosong) |
| `transactions` | Satu baris setiap pergerakan: masuk, keluar atau pindah, dengan akaunnya |
| `budgets` | Had belanja per kategori per bulan |
| `bills`, `bill_payments` | Bil tetap dan tanda sudah bayar setiap bulan |
| `settings` | Satu baris: harga emas, belanja bulanan, tarikh haul, eksport terakhir, `rev` |
| `fund_prices` | NAV terkini dua dana, diambil dari laman pengurus dana |
| `gold_prices` | Satu baris sehari: harga emas RM per gram, untuk semakan haul zakat |

Tanya soalan sendiri bila-bila:

```sql
select b.account_id, b.month, b.amount
from balances b
join accounts a on a.id = b.account_id
where a.category <> 'debt'
order by b.month;
```

## Sandaran

Database perlu disandarkan, bukan app. Dua cara:

```bash
mysqldump -u root -p harta > harta-2026-11-13.sql
```

Atau guna butang **Tetapan → Eksport data** dalam app, yang hasilkan fail `json`.

### Sandaran mingguan (skrip)

`scripts/backup-db.ps1` jalankan `mysqldump` dan simpan fail `.sql` bertarikh dalam `C:\dev\harta-private\backups`. Ia simpan 8 fail terbaru sahaja. Kata laluan dibaca dari `.env` dan tak dipaparkan.

Cuba dulu secara manual:

```powershell
powershell -NoProfile -ExecutionPolicy Bypass -File scripts\backup-db.ps1
```

Kalau `mysqldump` bukan di lokasi biasa XAMPP, tambah `-MysqlDump "D:\lokasi\mysqldump.exe"`.

Untuk jadualkan setiap Ahad jam 20:00, buka Command Prompt sebagai pengguna sendiri dan jalankan (ganti laluan kalau folder repo lain):

```bat
schtasks /Create /TN "Harta Sandaran Mingguan" /SC WEEKLY /D SUN /ST 20:00 /TR "powershell -NoProfile -ExecutionPolicy Bypass -File C:\dev\harta\scripts\backup-db.ps1"
```

Untuk padam tugasan itu: `schtasks /Delete /TN "Harta Sandaran Mingguan" /F`.

## Migrasi pangkalan data sedia ada

Kalau pangkalan data dah wujud sebelum lajur `withdrawal` ditambah, jalankan sekali:

```bash
mysql -u root -p harta < server/migration-add-withdrawal.sql
```

Atau dengan klien XAMPP:

```bash
C:\xampp\mysql\bin\mysql.exe -u root -p harta < server/migration-add-withdrawal.sql
```

Pemasangan baharu tak perlu: `server/schema.sql` dah ada lajur `withdrawal`.

### Jadual `gold_prices`

Harga emas kini disimpan satu baris sehari. API menulisnya setiap kali ambil harga (sekali setiap 6 jam dan bila butang **Ambil harga** ditekan). Kalau jadual itu tiada, pengambilan harga tetap jalan, cuma sejarah tidak disimpan. Pemasangan baharu tak perlu buat apa-apa: `server/schema.sql` dah ada jadual itu.

Untuk pangkalan data sedia ada, jalankan arahan ini sendiri sekali sahaja:

```bash
mysql -u root -p harta < server/migration-add-gold-prices.sql
```

Atau dengan klien XAMPP:

```bash
C:\xampp\mysql\bin\mysql.exe -u root -p harta < server\migration-add-gold-prices.sql
```

Selepas itu, harga lama belum wujud. Bulan yang tiada harga simpanan guna harga tersimpan terdekat sebelum itu. Kalau langsung tiada, ia guna harga hari ini.

### ID transaksi bil (`transactions.id`)

ID transaksi bil ialah `bill-<id bil>-<bulan>`, iaitu 49 aksara untuk ID bil 36 aksara. Lajur lama `varchar(40)` memotongnya, jadi bil yang ditanda pada dua bulan berbeza bertembung. Migrasi ini melebarkan lajur dan membetulkan baris yang dah terpotong berdasarkan `bill_payments`. Pemasangan baharu tak perlu: `server/schema.sql` dah guna `varchar(64)`.

Untuk pangkalan data sedia ada, jalankan arahan ini sekali sahaja:

```bash
mysql -u root -p harta < server/migration-widen-transaction-id.sql
```

Atau dengan klien XAMPP:

```bash
C:\xampp\mysql\bin\mysql.exe -u root -p harta < server\migration-widen-transaction-id.sql
```

### Rekod migrasi

Setiap perubahan skema direkod di sini. Bila ada migrasi baharu, tambah satu baris.

| Perubahan skema | Fail | Commit |
|---|---|---|
| Lajur `balances.withdrawal` (pengeluaran bulanan), pemasangan baharu | `server/schema.sql` | `279858f` |
| Lajur `balances.withdrawal`, pangkalan data sedia ada | `server/migration-add-withdrawal.sql` | `e75e41f` |
| Betulkan migrasi `withdrawal` untuk MySQL 8 (buang `if not exists`) | `server/migration-add-withdrawal.sql` | `81b122c` |
| Jadual `gold_prices` (harga emas sehari), pemasangan baharu | `server/schema.sql` | `0efed01` |
| Jadual `gold_prices`, pangkalan data sedia ada | `server/migration-add-gold-prices.sql` | `0efed01` |
| Lajur `transactions.id` `varchar(64)` (ID transaksi bil), pemasangan baharu | `server/schema.sql` | `b569af6` |
| Lajur `transactions.id` `varchar(64)`, pangkalan data sedia ada | `server/migration-widen-transaction-id.sql` | `b569af6` |

## Ujian

```bash
npm test
```

Meliputi kiraan wang (networth, bawa baki ke hadapan, akaun diarkib, format RM), semakan data di API, dan parser harga dana.

## Pustaka

Sengaja guna pustaka, bukan tulis sendiri:

| Kerja | Pustaka |
|---|---|
| Tarikh dan bulan | `dayjs` + locale `ms` |
| CSV | `papaparse` |
| Semakan data (klien dan pelayan) | `zod`, satu skema dalam `shared/schema.js` |
| Baca HTML harga dana | `cheerio` |
| Graf | `recharts` |
| Toast "Batal" | `sonner` |
| State | `zustand` |
| Kawalan borang, butang, kad | Tailwind + kawalan sendiri (`src/components/ui.tsx`, `src/components/form-controls.tsx`) |

Yang masih tulisan sendiri: gaya CSS dan logik wang dalam `src/lib/`. Logik wang diuji, dan CSS ialah reka bentuk app itu sendiri.

## Harga emas

API mengambil harga dari `api.gold-api.com` (USD per auns) dan `open.er-api.com` (kadar MYR) setiap 6 jam, kemudian menyimpannya dalam database sebagai RM per gram. Satu baris juga disimpan dalam `gold_prices` setiap hari untuk semakan haul. Kalau pengambilan gagal, harga terakhir kekal. Butang **Ambil harga** dalam Tetapan memaksa ambil semula. Tanpa internet, app guna harga terakhir yang tersimpan dalam database.

## Harga dana

API mengambil NAV sekali masa hidup dan setiap 6 jam:

- **Eastspring Islamic E-Duit Fund** (asas ShopeePay Money+) dari halaman NAV Eastspring.
- **Principal e-Cash Fund** (asas TNG GO+) dari halaman dana Principal. NAV dana ini tetap RM1.0000, jadi angka berguna ialah hasil tahunan.

Halaman itu boleh berubah bila-bila masa. Kalau tarikh harga lebih 4 hari, app tandakan merah. Butang **Ambil harga** pada halaman Produk memaksa ambil semula.

## Bina untuk produksi

```bash
npm run build
```

Hasil statik dalam `dist/`. App masih perlukan API di `http://localhost:3000`; kalau alamat itu berubah, set `VITE_API_URL` semasa build.
