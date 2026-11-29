import pg from 'pg';
import '../config/env.js';
const { Pool } = pg;
export const pool = new Pool({ connectionString: process.env.DATABASE_URL });
