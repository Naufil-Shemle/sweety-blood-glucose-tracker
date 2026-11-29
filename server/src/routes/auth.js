import { Router } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { pool } from '../db/pool.js';
const router = Router();
const safeUser = ({ id, name, email }) => ({ id, name, email });
function tokenFor(user) { return jwt.sign({ sub: String(user.id), name: user.name, email: user.email }, process.env.JWT_SECRET, { expiresIn: '7d' }); }
router.post('/register', async (req, res, next) => {
  try {
    const name = String(req.body.name || '').trim(); const email = String(req.body.email || '').trim().toLowerCase(); const password = String(req.body.password || '');
    if (name.length < 1 || name.length > 100) return res.status(400).json({ error: 'Please enter your name (up to 100 characters).' });
    if (!/^\S+@\S+\.\S+$/.test(email)) return res.status(400).json({ error: 'Please enter a valid email address.' });
    if (password.length < 8) return res.status(400).json({ error: 'Password must be at least 8 characters.' });
    const hash = await bcrypt.hash(password, 12);
    const { rows } = await pool.query('INSERT INTO users(name,email,password_hash) VALUES($1,$2,$3) RETURNING id,name,email', [name,email,hash]);
    const user = safeUser(rows[0]); res.status(201).json({ user, token: tokenFor(user) });
  } catch (e) { if (e.code === '23505') return res.status(409).json({ error: 'An account with this email already exists.' }); next(e); }
});
router.post('/login', async (req,res,next) => {
  try {
    const email = String(req.body.email || '').trim().toLowerCase(); const password = String(req.body.password || '');
    const { rows } = await pool.query('SELECT id,name,email,password_hash FROM users WHERE email=$1',[email]);
    if (!rows[0] || !(await bcrypt.compare(password, rows[0].password_hash))) return res.status(401).json({ error: 'Email or password is incorrect.' });
    const user = safeUser(rows[0]); res.json({ user, token: tokenFor(user) });
  } catch(e) { next(e); }
});
export default router;
