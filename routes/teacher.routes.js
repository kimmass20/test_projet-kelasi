const express = require('express');
const bcrypt = require('bcrypt');
const db = require('../models/db');
const { requireRole } = require('../middleware/auth.middleware');

const router = express.Router();
router.use(requireRole('teacher'));

// Mes classes
router.get('/my-classes', (req, res) => {
  const rows = db.prepare(
    `SELECT DISTINCT c.* FROM classes c
     JOIN class_subjects cs ON cs.class_id = c.id
     JOIN teacher_subjects ts ON ts.subject_id = cs.subject_id
     WHERE ts.teacher_id = ? ORDER BY c.name`
  ).all(req.session.userId);
  res.json(rows);
});

// Mes matieres
router.get('/my-subjects', (req, res) => {
  const rows = db.prepare(
    'SELECT s.* FROM subjects s JOIN teacher_subjects ts ON ts.subject_id = s.id WHERE ts.teacher_id = ? ORDER BY s.name'
  ).all(req.session.userId);
  res.json(rows);
});

// Eleves d'une classe
router.get('/students/:classId', (req, res) => {
  const rows = db.prepare(
    `SELECT u.id, u.first_name, u.last_name, u.email
     FROM users u JOIN student_classes sc ON sc.student_id = u.id
     WHERE sc.class_id = ? AND u.role = 'student' ORDER BY u.last_name`
  ).all(req.params.classId);
  res.json(rows);
});

// Ajouter un eleve
router.post('/students', async (req, res) => {
  const { first_name, last_name, email, password, class_id } = req.body;
  if (!first_name || !last_name || !email || !password || !class_id) {
    return res.status(400).json({ error: 'Tous les champs sont requis' });
  }
  const exists = db.prepare('SELECT id FROM users WHERE email = ?').get(email);
  if (exists) return res.status(409).json({ error: 'Cet email existe deja' });

  const hash = await bcrypt.hash(password, 10);
  const result = db.prepare('INSERT INTO users (email, password, role, first_name, last_name) VALUES (?,?,?,?,?)').run(email, hash, 'student', first_name, last_name);
  db.prepare('INSERT INTO student_classes (student_id, class_id) VALUES (?,?)').run(result.lastInsertRowid, class_id);
  res.status(201).json({ id: result.lastInsertRowid, first_name, last_name, email });
});

// ── GRADES ──
router.get('/grades', (req, res) => {
  const { class_id, subject_id } = req.query;
  let sql = `SELECT g.*, u.first_name, u.last_name, s.name as subject_name, c.name as class_name
     FROM grades g JOIN users u ON u.id=g.student_id JOIN subjects s ON s.id=g.subject_id JOIN classes c ON c.id=g.class_id
     WHERE g.teacher_id = ?`;
  const params = [req.session.userId];
  if (class_id) { sql += ' AND g.class_id = ?'; params.push(class_id); }
  if (subject_id) { sql += ' AND g.subject_id = ?'; params.push(subject_id); }
  sql += ' ORDER BY g.date DESC, u.last_name';
  res.json(db.prepare(sql).all(...params));
});

router.post('/grades', (req, res) => {
  const { student_id, subject_id, class_id, value, coefficient, evaluation, date } = req.body;
  if (value === undefined || !student_id || !subject_id || !class_id || !date) {
    return res.status(400).json({ error: 'Champs requis manquants' });
  }
  if (value < 0 || value > 20) return res.status(400).json({ error: 'Note entre 0 et 20' });
  const result = db.prepare(
    'INSERT INTO grades (student_id, subject_id, class_id, teacher_id, value, coefficient, evaluation, date) VALUES (?,?,?,?,?,?,?,?)'
  ).run(student_id, subject_id, class_id, req.session.userId, value, coefficient || 1, evaluation || null, date);
  res.status(201).json({ id: result.lastInsertRowid, message: 'Note ajoutee' });
});

router.put('/grades/:id', (req, res) => {
  const { value, coefficient, evaluation, date } = req.body;
  db.prepare('UPDATE grades SET value=?, coefficient=?, evaluation=?, date=? WHERE id=? AND teacher_id=?')
    .run(value, coefficient, evaluation, date, req.params.id, req.session.userId);
  res.json({ message: 'Note modifiee' });
});

router.delete('/grades/:id', (req, res) => {
  db.prepare('DELETE FROM grades WHERE id=? AND teacher_id=?').run(req.params.id, req.session.userId);
  res.json({ message: 'Note supprimee' });
});

// ── ABSENCES ──
router.get('/absences', (req, res) => {
  const { class_id } = req.query;
  let sql = `SELECT a.*, u.first_name, u.last_name, c.name as class_name
     FROM absences a JOIN users u ON u.id=a.student_id JOIN classes c ON c.id=a.class_id`;
  const params = [];
  if (class_id) {
    sql += ' WHERE a.class_id = ?';
    params.push(class_id);
  }
  sql += ' ORDER BY a.date DESC, u.last_name';
  res.json(db.prepare(sql).all(...params));
});

router.post('/absences', (req, res) => {
  const { student_id, class_id, date, hours, subject, justified, justification } = req.body;
  if (!student_id || !class_id || !date) return res.status(400).json({ error: 'Champs requis manquants' });
  const result = db.prepare(
    'INSERT INTO absences (student_id, class_id, date, hours, subject, justified, justification) VALUES (?,?,?,?,?,?,?)'
  ).run(student_id, class_id, date, hours || null, subject || null, justified ? 1 : 0, justification || null);
  res.status(201).json({ id: result.lastInsertRowid, message: 'Absence ajoutee' });
});

// Batch absences
router.post('/absences/batch', (req, res) => {
  const { absences } = req.body;
  if (!Array.isArray(absences) || absences.length === 0) return res.status(400).json({ error: 'Donnees invalides' });
  const stmt = db.prepare('INSERT INTO absences (student_id, class_id, date, hours, subject, justified, justification) VALUES (?,?,?,?,?,?,?)');
  const insert = db.transaction((items) => {
    for (const a of items) {
      stmt.run(a.student_id, a.class_id, a.date, a.hours || null, a.subject || null, a.justified ? 1 : 0, a.justification || null);
    }
  });
  insert(absences);
  res.status(201).json({ message: absences.length + ' absences enregistrees' });
});

router.put('/absences/:id', (req, res) => {
  const { justified, justification } = req.body;
  db.prepare('UPDATE absences SET justified=?, justification=? WHERE id=?').run(justified ? 1 : 0, justification || null, req.params.id);
  res.json({ message: 'Absence modifiee' });
});

router.delete('/absences/:id', (req, res) => {
  db.prepare('DELETE FROM absences WHERE id=?').run(req.params.id);
  res.json({ message: 'Absence supprimee' });
});

// ── AVERAGES ──
router.get('/averages/:studentId', (req, res) => {
  const grades = db.prepare(
    `SELECT g.value, g.coefficient, s.name as subject_name, s.id as subject_id, s.coefficient as subject_coef
     FROM grades g JOIN subjects s ON s.id = g.subject_id WHERE g.student_id = ?`
  ).all(req.params.studentId);

  const bySubject = {};
  for (const g of grades) {
    if (!bySubject[g.subject_id]) bySubject[g.subject_id] = { name: g.subject_name, coef: g.subject_coef, grades: [] };
    bySubject[g.subject_id].grades.push(g);
  }

  const subjects = [];
  let totalW = 0, totalC = 0;
  for (const sId in bySubject) {
    const sub = bySubject[sId];
    let sw = 0, sc = 0;
    for (const g of sub.grades) { sw += g.value * g.coefficient; sc += g.coefficient; }
    const avg = sc > 0 ? Math.round((sw / sc) * 100) / 100 : 0;
    subjects.push({ subject_name: sub.name, average: avg, coefficient: sub.coef, grade_count: sub.grades.length });
    totalW += avg * sub.coef;
    totalC += sub.coef;
  }
  const general = totalC > 0 ? Math.round((totalW / totalC) * 100) / 100 : 0;
  res.json({ subjects, general_average: general });
});

module.exports = router;
