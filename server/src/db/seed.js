import "../config/env.js";
import bcrypt from "bcryptjs";
import { pool } from "./pool.js";
const slots = ["morning", "after_breakfast", "after_lunch", "after_dinner"];
try {
  const email = (process.env.DEMO_EMAIL || "demo@sweety.local").toLowerCase();
  const password = process.env.DEMO_PASSWORD || "Sweetie";
  const hash = await bcrypt.hash(password, 12);
  const { rows } = await pool.query(
    `INSERT INTO users(name,email,password_hash) VALUES('Sweety Demo', $1, $2)
     ON CONFLICT(email) DO UPDATE SET name=EXCLUDED.name,password_hash=EXCLUDED.password_hash RETURNING id`,
    [email, hash],
  );
  const userId = rows[0].id;
  // A recent sample day, plus the previous day; dates are generated locally by PostgreSQL.
  await pool.query("DELETE FROM readings WHERE user_id=$1", [userId]);
  for (const [dayOffset, values] of [
    [0, [101, 138, 126, 117]],
    [1, [96, 142, 131]],
  ]) {
    for (let i = 0; i < values.length; i++) {
      await pool.query(
        `INSERT INTO readings(user_id,reading_date,slot,value)
        VALUES($1, CURRENT_DATE - $2::int, $3, $4)`,
        [userId, dayOffset, slots[i], values[i]],
      );
    }
  }
  console.log(`Demo user ready: ${email} / ${password}`);
} catch (error) {
  console.error("Could not seed database:", error.message);
  process.exitCode = 1;
} finally {
  await pool.end();
}
