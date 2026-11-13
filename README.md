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
npm run seed
```

## Guna setiap hari

```bash
npm start
```

Satu arahan: API di `http://localhost:3000` dan app di `http://localhost:5173`. Buka app di browser.

Kalau nak jalankan berasingan: `npm run api` dan `npm run dev`.

## Halaman Duit

Rekod belanja harian, bajet, bil tetap, dan pelepasan cukai.

- **Transaksi** — satu senarai untuk tiga jenis: **masuk** (pendapatan), **keluar** (belanja) dan **pindah** (duit bergerak antara akaun). Setiap satu tahu akaunnya.
- **Kitaran gaji** — belanja, pendapatan, bajet dan aliran dikira dari tarikh gaji masuk (tetapan di Tetapan) hingga sehari sebelum bulan berikutnya. Kekayaan kekal ikut bulan kalendar.
- **Bajet** — had per kategori untuk bulan itu. Papan atas tunjuk berapa lagi boleh belanja.
- **Bil** — bil tetap dengan hari bayar. Tanda kotak bila dah bayar, bulan demi bulan.
- **Pelepasan cukai** — jumlah terkumpul tahun itu per kategori LHDN, dengan had biasa. Anggaran, bukan nasihat cukai.

## Halaman Rancang
Tiga kalkulator, semuanya guna nombor yang sama:

- **Zakat** — nisab 85 gram kali harga emas, harta yang ditanda zakat tolak hutang yang ditanda zakat, kadar 2.5%. Status haul dikira dari tarikh mula yang awak set. Setiap bulan dibandingkan dengan harga emas hari ini, jadi ia anggaran.
- **Berapa lama duit tahan** — duit boleh cair dibahagi belanja bulanan. Ada juga nombor bebas kewangan (25 kali belanja setahun).
- **Matlamat** — sasaran, kemajuan, dan unjuran bulan sampai ikut purata pertumbuhan 6 bulan terakhir.

## Data dalam database

| Jadual | Isi |
|---|---|
| `accounts` | Satu baris setiap akaun: nama, kategori, tanda boleh cair, tanda zakat, bulan arkib |
| `balances` | Satu baris setiap (akaun, bulan). `decimal(15,2)`, jadi sen tepat |
| `goals` | Matlamat: nama, sasaran, tarikh sasaran |
| `transactions` | Satu baris setiap pergerakan: masuk, keluar atau pindah, dengan akaunnya |
| `settings` | Satu baris: harga emas, belanja bulanan, tarikh haul, eksport terakhir |
| `fund_prices` | NAV terkini dua dana, diambil dari laman pengurus dana |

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
| Kawalan borang, butang, kad | `@radix-ui/themes` |

Yang masih tulisan sendiri: gaya CSS dan logik wang dalam `src/lib/`. Logik wang diuji, dan CSS ialah reka bentuk app itu sendiri.

## Harga emas

Diambil dari `api.gold-api.com` (USD per auns) dan `open.er-api.com` (kadar MYR), kemudian ditukar ke RM per gram. Tanpa internet, app guna harga terakhir yang tersimpan dalam database.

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
