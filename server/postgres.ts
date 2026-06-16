import pg from 'pg';
import dotenv from 'dotenv';

dotenv.config();

const { Pool } = pg;

let pool: pg.Pool | null = null;

export function getPostgresPool(): pg.Pool | null {
  // Check if PostgreSQL environment variables are configured
  const host = process.env.DB_HOST;
  const user = process.env.DB_USER;
  const password = process.env.DB_PASSWORD;
  const dbname = process.env.DB_NAME;

  if (!host || !user || !password || !dbname) {
    return null;
  }

  if (!pool) {
    pool = new Pool({
      host: host,
      port: parseInt(process.env.DB_PORT || '5432', 10),
      user: user,
      password: password,
      database: dbname,
      ssl: process.env.DB_SSLMODE === 'require' || process.env.DB_SSLMODE === 'true' ? { rejectUnauthorized: false } : false,
    });

    pool.on('error', (err) => {
      console.error('Unexpected error on idle client', err);
    });

    // Auto-migrate schema: Add ticket_price column and fnb_orders table if missing
    pool.query(`
      ALTER TABLE films ADD COLUMN IF NOT EXISTS ticket_price INT DEFAULT 50000;
      CREATE TABLE IF NOT EXISTS fnb_orders (
        id TEXT PRIMARY KEY,
        film_id TEXT NOT NULL,
        film_title TEXT NOT NULL,
        seat_number INT NOT NULL,
        items TEXT NOT NULL,
        delivery_minute INT NOT NULL,
        status TEXT NOT NULL DEFAULT 'pending',
        timestamp TEXT NOT NULL
      );
    `).then(() => {
      console.log('✅ [CineAI] Postgres schema check complete: columns and fnb_orders table ensured.');
    }).catch((err) => {
      console.warn('⚠️ [CineAI] Non-blocking Postgres schema migration notice:', err.message);
    });
  }

  return pool;
}
