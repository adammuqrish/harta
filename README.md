# Harta

App networth peribadi. Satu pengguna, data dalam browser awak sendiri. Tiada pelayan, tiada log masuk, tiada bayaran.

Tahap 1: akaun, isi cepat bulanan, papan pemuka, graf 12 bulan, eksport/import.

## Guna

```bash
npm install
npm run dev
```

Buka `http://localhost:5173`.

Port 5173 sengaja dikunci (`strictPort`). Data disimpan dalam `localStorage` browser, dan `localStorage` terikat pada alamat serta port. Kalau port bertukar, app nampak macam data hilang.

## Langkah pertama

1. Pergi ke **Akaun**, tambah setiap akaun (KWSP, ASB, bank, hutang).
2. Pergi ke **Isi Cepat**, taip baki bulan ini, tekan Simpan.
3. **Papan Pemuka** akan tunjuk jumlah kekayaan dan graf.

## Penting: buat sandaran

Data hilang kalau cache browser dibuang. Pergi ke **Tetapan → Eksport data** sebulan sekali, dan simpan fail `harta-YYYY-MM-DD.json` di tempat lain (Google Drive, pen drive). App akan beri amaran bila lebih 30 hari tak eksport.

Untuk pulihkan, **Tetapan → Import data**, pilih fail tadi.

## Ujian

```bash
npm test
```

Ujian meliputi semua kiraan wang: jumlah networth, bawa baki ke hadapan, akaun diarkib, format RM, eksport/import, dan harga emas.

## Harga emas

Diambil dari `api.gold-api.com` (USD per auns) dan `open.er-api.com` (kadar MYR), kemudian ditukar ke RM per gram. Tanpa internet, app guna harga terakhir yang tersimpan.

## Bina untuk produksi

```bash
npm run build
```

Hasil dalam `dist/`. Fail statik, boleh dihidang dari mana-mana pelayan fail. Nota: data dan `localStorage` terikat pada alamat yang awak buka, jadi kalau alamat bertukar, eksport dulu.
