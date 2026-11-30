import '../config/env.js';
import bcrypt from 'bcryptjs';
import { pool } from './pool.js';

const slots = ['morning', 'after_breakfast', 'after_lunch', 'after_dinner'];
const localHosts = new Set(['localhost', '127.0.0.1', '::1']);

try {
  if (process.env.ALLOW_DEMO_SEED !== 'true') {
    throw new Error('Demo seeding is disabled. Set ALLOW_DEMO_SEED=true in your local .env to opt in.');
  }

  if (!process.env.DATABASE_URL) throw new Error('DATABASE_URL is required.');
  const databaseUrl = new URL(process.env.DATABASE_URL);
  const hostname = databaseUrl.hostname.replace(/^\[|\]$/g, '').toLowerCase();
  if (!localHosts.has(hostname)) {
    throw new Error('Refusing to seed a remote database. Demo seeding is allowed only for localhost PostgreSQL.');
  }

  const email = String(process.env.DEMO_EMAIL || '').trim().toLowerCase();
  const password = String(process.env.DEMO_PASSWORD || '');
  if (!/^\S+@\S+\.test$/.test(email)) {
    throw new Error('Set DEMO_EMAIL to a local-only address ending in .test, for example sweety-demo@example.test.');
  }
  if (Buffer.byteLength(password, 'utf8') < 16 || Buffer.byteLength(password, 'utf8') > 72) {
    throw new Error('Set DEMO_PASSWORD to a unique password between 16 and 72 bytes.');
  }

  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const hash = await bcrypt.hash(password, 12);
    const { rows } = await client.query(
      `INSERT INTO users(name,email,password_hash) VALUES('Sweety Local Demo', $1, $2)
       ON CONFLICT(email) DO UPDATE SET name=EXCLUDED.name,password_hash=EXCLUDED.password_hash RETURNING id`,
      [email, hash],
    );
    const userId = rows[0].id;

    // Re-seeding intentionally resets sample readings for this local-only demo account.
    await client.query('DELETE FROM readings WHERE user_id=$1', [userId]);
    for (const [dayOffset, values] of [[0, [101, 138, 126, 117]], [1, [96, 142, 131]]]) {
      for (let i = 0; i < values.length; i++) {
        await client.query(
          `INSERT INTO readings(user_id,reading_date,slot,value)
           VALUES($1, CURRENT_DATE - $2::int, $3, $4)`,
          [userId, dayOffset, slots[i], values[i]],
        );
      }
    }
    await client.query('COMMIT');
    console.log('Local demo account and sample readings are ready. The password was not printed.');
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }
} catch (error) {
  console.error('Could not seed database:', error.message);
  process.exitCode = 1;
} finally {
  await pool.end();
}
