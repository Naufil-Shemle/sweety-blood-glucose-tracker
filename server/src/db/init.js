import '../config/env.js';
import { readFile } from 'node:fs/promises';
import { pool } from './pool.js';
try {
  await pool.query(await readFile(new URL('./schema.sql', import.meta.url), 'utf8'));
  console.log('Database tables are ready.');
} catch (error) { console.error('Could not initialize database:', error.message); process.exitCode = 1; }
finally { await pool.end(); }
