import path from 'node:path';
import dotenv from 'dotenv';
import mysql from 'mysql2/promise';

const envFiles = [
  path.resolve(process.cwd(), '.env.local'),
  path.resolve(process.cwd(), '.env'),
  path.resolve(process.cwd(), '.env.production'),
  path.resolve(process.cwd(), '.env.development'),
];

for (const envFile of envFiles) {
  dotenv.config({ path: envFile });
}

const host = process.env.DB_HOST || process.env.MYSQL_HOST;
const port = Number(process.env.DB_PORT || process.env.MYSQL_PORT || 3306);
const user = process.env.DB_USER || process.env.MYSQL_USER;
const password = process.env.DB_PASSWORD || process.env.MYSQL_PASSWORD;
const database = process.env.DB_NAME || process.env.MYSQL_DATABASE || process.env.DB_DATABASE;

const hasDbConfig = Boolean(host && user && database);
let pool: mysql.Pool | null = null;

if (hasDbConfig) {
  pool = mysql.createPool({
    host,
    port,
    user,
    password,
    database,
    waitForConnections: true,
    connectionLimit: 10,
    maxIdle: 10,
    idleTimeout: 60000,
    queueLimit: 0,
    acquireTimeout: 3000,
    connectTimeout: 3000,
    enableKeepAlive: true,
    keepAliveInitialDelayMs: 0,
    decimalNumbers: true,
  });
  
  // Prevent MaxListenersExceededWarning
  pool.setMaxListeners(20);
} else {
  console.warn('Database environment is not fully configured. DB_HOST, DB_USER, and DB_NAME are required.');
}

export function isDbConfigured() {
  return hasDbConfig && pool !== null;
}

export async function query<T = any>(sql: string, params: any[] = []): Promise<T[]> {
  if (!pool) {
    throw new Error('Database environment variables are not configured.');
  }

  const [rows] = await pool.execute(sql, params);
  return rows as T[];
}
