const express = require('express');
const bcrypt = require('bcrypt');
const db = require('../models/db');

const router = express.Router();

// POST /api/auth/register
router.post('/register', async (req, res) => {
  const { email, password, first_name, last_name, role } = req.body;
  if (!email || !password || !first_name || !last_name) {
    return res.status(400).json({ error: 'Tous les champs sont requis' });
  }
  const validRoles = ['admin', 'teacher', 'student'];
  const userRole = validRoles.includes(role) ? role : 'student';

  const exists = db.prepare('SELECT id FROM users WHERE email = ?').get(email);
  if (exists) return res.status(409).json({ error: 'Cet email existe deja' });

  const hash = await bcrypt.hash(password, 10);
  const result = db.prepare(
    'INSERT INTO users (email, password, first_name, last_name, role) VALUES (?,?,?,?,?)'
  ).run(email, hash, first_name, last_name, userRole);

  const user = { id: result.lastInsertRowid, email, first_name, last_name, role: userRole };
  req.session.userId = user.id;
  req.session.userRole = user.role;
  res.status(201).json({ user });
});

// POST /api/auth/login
router.post('/login', async (req, res) => {
  const { email, password } = req.body;
  if (!email || !password) return res.status(400).json({ error: 'Email et mot de passe requis' });

  const user = db.prepare('SELECT * FROM users WHERE email = ?').get(email);
  if (!user) return res.status(401).json({ error: 'Email ou mot de passe incorrect' });

  const match = await bcrypt.compare(password, user.password);
  if (!match) return res.status(401).json({ error: 'Email ou mot de passe incorrect' });

  req.session.userId = user.id;
  req.session.userRole = user.role;
  res.json({ user: { id: user.id, email: user.email, first_name: user.first_name, last_name: user.last_name, role: user.role } });
});

// POST /api/auth/logout
router.post('/logout', (req, res) => {
  req.session.destroy(() => {
    res.json({ message: 'Deconnexion reussie' });
  });
});

// GET /api/auth/me
router.get('/me', (req, res) => {
  if (!req.session || !req.session.userId) {
    return res.status(401).json({ error: 'Non connecte' });
  }
  const user = db.prepare('SELECT id, email, first_name, last_name, role FROM users WHERE id = ?').get(req.session.userId);
  if (!user) return res.status(401).json({ error: 'Utilisateur introuvable' });
  res.json({ user });
});

module.exports = router;
