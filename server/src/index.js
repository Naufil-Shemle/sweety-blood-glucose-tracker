import './config/env.js';
import express from 'express';
import cors from 'cors';
import authRoutes from './routes/auth.js';
import readingRoutes from './routes/readings.js';
import reportRoutes from './routes/reports.js';
import { requireAuth } from './middleware/auth.js';
const app=express();
if(!process.env.DATABASE_URL || !process.env.JWT_SECRET) { console.error('Set DATABASE_URL and JWT_SECRET in your .env file.'); process.exit(1); }
app.use(cors({origin:process.env.CLIENT_ORIGIN||'http://localhost:5173'})); app.use(express.json({limit:'20kb'}));
app.get('/api/health',(_req,res)=>res.json({status:'ok'}));
app.use('/api/auth',authRoutes); app.use('/api/readings',requireAuth,readingRoutes); app.use('/api/reports',requireAuth,reportRoutes);
app.use((err,_req,res,_next)=>{ console.error(err); res.status(500).json({error:'Something went wrong. Please try again.'}); });
const port=process.env.PORT||4000; app.listen(port,()=>console.log(`Sweety API listening on http://localhost:${port}`));
