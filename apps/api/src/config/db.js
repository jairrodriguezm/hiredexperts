import pg from 'pg';
import dotenv from 'dotenv';

dotenv.config();

const { Pool } = pg;

const connectionString =
  process.env.DATABASE_URL ||
  'postgres://devuser:devpassword@localhost:5432/user_challenge';

// Shared PostgreSQL pool so we don't open a new connection on every request
export const pool = new Pool({
  connectionString,
});

pool.on('error', (err) => {
  console.error('[DB] Unexpected idle client error:', err.message);
});

// Simple wrapper to run parameterized queries across repositories
export function query(text, params = []) {
  return pool.query(text, params);
}
