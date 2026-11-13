import mysql from 'mysql2/promise'

export const pool = mysql.createPool({
  host: process.env.DB_HOST ?? '127.0.0.1',
  port: Number(process.env.DB_PORT ?? 3306),
  user: process.env.DB_USER ?? 'root',
  password: process.env.DB_PASSWORD ?? '',
  database: process.env.DB_NAME ?? 'harta',
  decimalNumbers: true,
  // DATE columns come back as YYYY-MM-DD strings; JS Date formatting would break them
  dateStrings: ['DATE'],
  waitForConnections: true,
  connectionLimit: 4,
})
