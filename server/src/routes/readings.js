import { Router } from 'express';
import { pool } from '../db/pool.js';
import { isCalendarDate, validateReading } from '../utils/readingValidation.js';
const router = Router();
const names = { morning: 'Morning (fasting)', after_breakfast: 'After breakfast', after_lunch: 'After lunch', after_dinner: 'After dinner' };
const select = `SELECT id, to_char(reading_date,'YYYY-MM-DD') AS date, slot, value FROM readings`;
router.get('/', async (req,res,next) => {
  try {
    const date = req.query.date;
    if (date && !isCalendarDate(date)) return res.status(400).json({error:'Please enter a valid date.'});
    const limit = Math.min(100, Math.max(1, parseInt(req.query.limit,10) || 20)); const page = Math.max(1, parseInt(req.query.page,10) || 1); const offset=(page-1)*limit;
    const args = [req.user.sub]; let where='user_id=$1';
    if (date) { args.push(date); where += ` AND reading_date=$${args.length}`; }
    const { rows } = await pool.query(`${select} WHERE ${where} ORDER BY reading_date DESC, array_position(ARRAY['morning','after_breakfast','after_lunch','after_dinner'],slot) LIMIT $${args.length+1} OFFSET $${args.length+2}`, [...args,limit,offset]);
    res.json({ readings: rows, page, limit });
  } catch(e) { next(e); }
});
router.post('/', async (req,res,next) => {
  const error=validateReading(req.body); if(error) return res.status(400).json({error});
  const {date,slot,value}=req.body; let client;
  try {
    client=await pool.connect();
    await client.query('BEGIN');
    // Serialize adds per account so simultaneous requests cannot pass the four-per-day check together.
    await client.query('SELECT pg_advisory_xact_lock(hashtext($1::text))', [req.user.sub]);
    const { rows: countRows }=await client.query('SELECT COUNT(*)::int AS count FROM readings WHERE user_id=$1 AND reading_date=$2',[req.user.sub,date]);
    if(countRows[0].count>=4) { await client.query('ROLLBACK'); return res.status(400).json({error:'You can add only 4 readings per day.'}); }
    const {rows}=await client.query(`${select} WHERE user_id=$1 AND reading_date=$2 AND slot=$3`,[req.user.sub,date,slot]);
    if(rows.length) { await client.query('ROLLBACK'); return res.status(409).json({error:`You already have an ${names[slot]} reading for this date.`}); }
    const result=await client.query(`INSERT INTO readings(user_id,reading_date,slot,value) VALUES($1,$2,$3,$4) RETURNING id,to_char(reading_date,'YYYY-MM-DD') AS date,slot,value`,[req.user.sub,date,slot,Number(value)]);
    await client.query('COMMIT'); res.status(201).json({reading:result.rows[0]});
  } catch(e) {
    if(client) { try { await client.query('ROLLBACK'); } catch {} }
    if(e.code==='23505') return res.status(409).json({error:`You already have an ${names[slot]} reading for this date.`});
    next(e);
  } finally { client?.release(); }
});
router.put('/:id', async (req,res,next) => {
  const error=validateReading(req.body); if(error) return res.status(400).json({error});
  try {
    const {date,slot,value}=req.body; const client=await pool.connect();
    try {
      await client.query('BEGIN');
      await client.query('SELECT pg_advisory_xact_lock(hashtext($1::text))', [req.user.sub]);
      const existing=await client.query('SELECT id FROM readings WHERE id=$1 AND user_id=$2 FOR UPDATE',[req.params.id,req.user.sub]);
      if(!existing.rowCount) { await client.query('ROLLBACK'); return res.status(404).json({error:'Reading not found.'}); }
      const count=await client.query('SELECT COUNT(*)::int AS count FROM readings WHERE user_id=$1 AND reading_date=$2 AND id<>$3',[req.user.sub,date,req.params.id]);
      if(count.rows[0].count>=4) { await client.query('ROLLBACK'); return res.status(400).json({error:'You can add only 4 readings per day.'}); }
      const {rows}=await client.query(`UPDATE readings SET reading_date=$1,slot=$2,value=$3,updated_at=NOW() WHERE id=$4 AND user_id=$5 RETURNING id,to_char(reading_date,'YYYY-MM-DD') AS date,slot,value`,[date,slot,Number(value),req.params.id,req.user.sub]);
      await client.query('COMMIT'); res.json({reading:rows[0]});
    } catch(error) { await client.query('ROLLBACK'); throw error; }
    finally { client.release(); }
  } catch(e) { if(e.code==='23505') return res.status(409).json({error:`You already have an ${names[req.body.slot]||'time slot'} reading for this date.`}); next(e); }
});
router.delete('/:id', async(req,res,next)=>{ try { const result=await pool.query('DELETE FROM readings WHERE id=$1 AND user_id=$2',[req.params.id,req.user.sub]); if(!result.rowCount) return res.status(404).json({error:'Reading not found.'}); res.status(204).end(); } catch(e){next(e);} });
export default router;
