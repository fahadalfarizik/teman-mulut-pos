const { Pool } = require('pg');

const serverless = process.env.VERCEL === '1';

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  max: serverless ? 3 : 10,
  min: 0,
  connectionTimeoutMillis: 15000,
  idleTimeoutMillis: serverless ? 10000 : 30000,
});

pool.on('error', (error) => {
  console.error(
    'Unexpected PostgreSQL pool error:',
    error.code || error.name
  );
});

module.exports = pool;
