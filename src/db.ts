import { Pool } from 'pg';

export interface VisitStore {
  recordVisit(): Promise<number>;
  check(): Promise<void>;
  close(): Promise<void>;
}

export async function connectVisitStore(databaseUrl: string): Promise<VisitStore> {
  const pool = new Pool({ connectionString: databaseUrl, max: 5, connectionTimeoutMillis: 5000 });
  // An idle connection can drop (for example when PostgreSQL restarts); report it instead of crashing.
  pool.on('error', (error) => {
    console.error(`Database connection error: ${error.message}`);
  });
  await pool.query(
    'CREATE TABLE IF NOT EXISTS visits (id BIGSERIAL PRIMARY KEY, visited_at TIMESTAMPTZ NOT NULL DEFAULT now())',
  );
  return {
    async recordVisit() {
      await pool.query('INSERT INTO visits DEFAULT VALUES');
      const result = await pool.query<{ count: string }>('SELECT count(*) AS count FROM visits');
      return Number(result.rows[0].count);
    },
    async check() {
      await pool.query('SELECT 1');
    },
    async close() {
      await pool.end();
    },
  };
}
