export type ProductKind = 'money-market' | 'fixed-price' | 'unit-trust' | 'pension' | 'savings'
export type Risk = 'rendah' | 'sederhana' | 'tinggi'

export interface Product {
  id: string
  platform: string
  name: string
  manager: string
  kind: ProductKind
  risk: Risk
  shariah: boolean
  min: number | null
  note: string
  source: string
  accountId?: string
  fundCode?: string
}

export const KIND_LABEL: Record<ProductKind, string> = {
  'money-market': 'Pasaran wang',
  'fixed-price': 'Harga tetap',
  'unit-trust': 'Unit trust',
  pension: 'Persaraan',
  savings: 'Simpanan',
}

// Curated from the provider's own public pages, 13 Nov 2026. Product lists change;
// the app and the provider's site are the source of truth for what is on sale today.
export const PRODUCTS: Product[] = [
  {
    id: 'asb',
    platform: 'ASNB',
    name: 'ASB (Amanah Saham Bumiputera)',
    manager: 'Amanah Saham Nasional Berhad',
    kind: 'fixed-price',
    risk: 'rendah',
    shariah: false,
    min: 10,
    note: 'Harga tetap RM1.00. Pulangan datang sebagai dividen tahunan, bukan harga naik.',
    source: 'https://www.asnb.com.my/product/amanah-saham-bumiputera',
    accountId: 'asb',
  },
  {
    id: 'asm',
    platform: 'ASNB',
    name: 'ASM / ASM 2 Wawasan',
    manager: 'Amanah Saham Nasional Berhad',
    kind: 'fixed-price',
    risk: 'rendah',
    shariah: false,
    min: 10,
    note: 'Harga tetap, terbuka kepada semua warganegara. Sama seperti ASB tetapi tanpa syarat bumiputera.',
    source: 'https://www.asnb.com.my/product/amanah-saham-malaysia',
  },
  {
    id: 'asn-equity',
    platform: 'ASNB',
    name: 'ASN Equity 2 / 3',
    manager: 'Amanah Saham Nasional Berhad',
    kind: 'unit-trust',
    risk: 'tinggi',
    shariah: false,
    min: 10,
    note: 'Harga berubah ikut NAV. Ada risiko turun, bukan simpanan.',
    source: 'https://www.asnb.com.my/fund-performance',
  },
  {
    id: 'asn-sukuk',
    platform: 'ASNB',
    name: 'ASN Sukuk',
    manager: 'Amanah Saham Nasional Berhad',
    kind: 'unit-trust',
    risk: 'sederhana',
    shariah: true,
    min: 10,
    note: 'Dana pendapatan tetap patuh syariah, harga ikut NAV.',
    source: 'https://www.asnb.com.my/product/amanah-saham-nasional-sukuk',
  },
  {
    id: 'versa-cash-i',
    platform: 'Versa',
    name: 'Versa Cash-i',
    manager: 'Versa (dana pasaran wang Islam)',
    kind: 'money-market',
    risk: 'rendah',
    shariah: true,
    min: null,
    note: 'Pulangan harian, boleh keluar bila-bila. Kadar dalam app termasuk promosi, jadi ia berubah.',
    source: 'https://versa.com.my/save/',
    accountId: 'versa-cash-i',
  },
  {
    id: 'versa-invest',
    platform: 'Versa',
    name: 'Versa Invest',
    manager: 'Versa',
    kind: 'unit-trust',
    risk: 'sederhana',
    shariah: false,
    min: null,
    note: 'Portfolio ikut profil risiko. Ada versi patuh syariah. Harga boleh turun.',
    source: 'https://versa.com.my/',
  },
  {
    id: 'shopeepay-money-plus',
    platform: 'ShopeePay',
    name: 'Money+',
    manager: 'Eastspring Investments Islamic E-Duit Fund',
    kind: 'money-market',
    risk: 'rendah',
    shariah: true,
    min: 10,
    note: 'Dana pasaran wang Islam. Baki boleh dibelanja terus, pulangan harian.',
    source: 'https://shopeepay.com.my/en/money-plus',
    accountId: 'shopeepay-money',
    fundCode: 'E83R',
  },
  {
    id: 'shopeepay-invest',
    platform: 'ShopeePay',
    name: 'ShopeePay Invest',
    manager: 'Diagihkan oleh iFAST Capital',
    kind: 'unit-trust',
    risk: 'sederhana',
    shariah: false,
    min: 10,
    note: 'Sekitar 38 dana unit trust dari 10 pengurus dana. Beli, jual dan tukar dalam app. Ada dana patuh syariah.',
    source: 'https://shopeepay.com.my/en/invest',
  },
  {
    id: 'tng-go-plus',
    platform: 'TNG eWallet',
    name: 'GO+',
    manager: 'Principal e-Cash Fund',
    kind: 'money-market',
    risk: 'rendah',
    shariah: true,
    min: 10,
    note: 'Dana pasaran wang Islam. Baki boleh digunakan untuk bayar, pulangan harian.',
    source: 'https://www.principal.com.my/en/Principal_eCash',
    accountId: 'tng-go',
    fundCode: 'PCA',
  },
  {
    id: 'tng-goinvest',
    platform: 'TNG eWallet',
    name: 'GOinvest',
    manager: 'Principal Asset Management',
    kind: 'unit-trust',
    risk: 'sederhana',
    shariah: true,
    min: 10,
    note: 'Produk pertama ialah Principal Islamic Money Market Fund, dan TNG kata akan tambah lagi. Semak app untuk senarai semasa.',
    source: 'https://www.principal.com.my/en/invest-via-tngewallet',
  },
  {
    id: 'ria-asnb',
    platform: 'ASNB',
    name: 'RIA ASNB',
    manager: 'Amanah Saham Nasional Berhad',
    kind: 'unit-trust',
    risk: 'sederhana',
    shariah: false,
    min: null,
    note: 'Senarai produk sahaja. Tiada baki atau harga dalam app. Semak butiran di laman rasmi.',
    source: 'https://www.asnb.com.my/',
  },
  {
    id: 'stashaway',
    platform: 'StashAway',
    name: 'StashAway',
    manager: 'StashAway',
    kind: 'unit-trust',
    risk: 'sederhana',
    shariah: false,
    min: null,
    note: 'Senarai produk sahaja. Tiada baki atau harga dalam app. Semak butiran di laman rasmi.',
    source: 'https://www.stashaway.my/',
  },
  {
    id: 'kwsp-konvensional',
    platform: 'KWSP',
    name: 'Simpanan Konvensional',
    manager: 'Kumpulan Wang Simpanan Pekerja',
    kind: 'pension',
    risk: 'rendah',
    shariah: false,
    min: null,
    note: 'Caruman wajib. Dividen diumumkan sekali setahun, bukan harga harian.',
    source: 'https://www.kwsp.gov.my/',
    accountId: 'kwsp',
  },
  {
    id: 'kwsp-syariah',
    platform: 'KWSP',
    name: 'Simpanan Syariah',
    manager: 'Kumpulan Wang Simpanan Pekerja',
    kind: 'pension',
    risk: 'rendah',
    shariah: true,
    min: null,
    note: 'Simpanan mengikut prinsip syariah. Kadar dividen diumumkan berasingan.',
    source: 'https://www.kwsp.gov.my/',
  },
]

export const PLATFORMS = [...new Set(PRODUCTS.map((p) => p.platform))]
