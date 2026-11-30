import { Router } from 'express';
import { pool } from '../db/pool.js';
import { isCalendarDate } from '../utils/readingValidation.js';
const router=Router();
router.get('/', async(req,res,next)=>{
  let client;
  try {
    const date=req.query.date;
    if(!isCalendarDate(date)) return res.status(400).json({error:'Please select a valid date.'});
    client=await pool.connect();
    await client.query('BEGIN ISOLATION LEVEL REPEATABLE READ READ ONLY');
    const dailyStart=date; const monthStart=`${date.slice(0,7)}-01`;
    const previousStart = await client.query("SELECT (date_trunc('month',$1::date)-interval '1 month')::date::text AS start, (date_trunc('month',$1::date)-interval '1 day')::date::text AS end",[date]);
    const prev=previousStart.rows[0];
    const daily=await client.query("SELECT COUNT(*)::int AS count,MAX(value)::int AS highest,MIN(value)::int AS lowest,ROUND(AVG(value),1)::float AS average FROM readings WHERE user_id=$1 AND reading_date=$2",[req.user.sub,dailyStart]);
    const mtd=await client.query("SELECT COUNT(*)::int AS count,MAX(value)::int AS highest,MIN(value)::int AS lowest,ROUND(AVG(value),1)::float AS average FROM readings WHERE user_id=$1 AND reading_date BETWEEN $2 AND $3",[req.user.sub,monthStart,date]);
    const monthly=await client.query("SELECT COUNT(*)::int AS count,MAX(value)::int AS highest,MIN(value)::int AS lowest,ROUND(AVG(value),1)::float AS average FROM readings WHERE user_id=$1 AND reading_date BETWEEN $2 AND $3",[req.user.sub,prev.start,prev.end]);
    const readings=await client.query("SELECT id,to_char(reading_date,'YYYY-MM-DD') AS date,slot,value FROM readings WHERE user_id=$1 AND reading_date=$2 ORDER BY array_position(ARRAY['morning','after_breakfast','after_lunch','after_dinner'],slot)",[req.user.sub,date]);
    await client.query('COMMIT');
    res.json({ daily:{...daily.rows[0],start:date,end:date,readings:readings.rows}, monthToDate:{...mtd.rows[0],start:monthStart,end:date}, previousMonth:{...monthly.rows[0],start:prev.start,end:prev.end} });
  }catch(e){
    if(client) { try { await client.query('ROLLBACK'); } catch {} }
    next(e);
  } finally { client?.release(); }
});
export default router;
