const express = require('express');
const bcrypt = require('bcrypt');
const db = require('../models/db');
const { requireRole } = require('../middleware/auth.middleware');

const router = express.Router();
router.use(requireRole('admin'));

// ── STATS ──
router.get('/stats', (req, res) => {
  const classes = db.prepare('SELECT COUNT(*) as c FROM classes').get().c;
  const subjects = db.prepare('SELECT COUNT(*) as c FROM subjects').get().c;
  const teachers = db.prepare("SELECT COUNT(*) as c FROM users WHERE role='teacher'").get().c;
  const students = db.prepare("SELECT COUNT(*) as c FROM users WHERE role='student'").get().c;
  const grades = db.prepare('SELECT COUNT(*) as c FROM grades').get().c;
  const absences = db.prepare('SELECT COUNT(*) as c FROM absences').get().c;
  res.json({ classes, subjects, teachers, students, grades, absences });
});

// ── CLASSES ──
router.get('/classes', (req, res) => {
  const classes = db.prepare('SELECT * FROM classes ORDER BY name').all();
  const enriched = classes.map(c => {
    const studentCount = db.prepare('SELECT COUNT(*) as n FROM student_classes WHERE class_id = ?').get(c.id).n;
    const subs = db.prepare(
      'SELECT s.name FROM subjects s JOIN class_subjects cs ON cs.subject_id = s.id WHERE cs.class_id = ?'
    ).all(c.id).map(s => s.name);
    return { ...c, student_count: studentCount, subjects: subs };
  });
  res.json(enriched);
});

router.post('/classes', (req, res) => {
  const { name, level, school_year } = req.body;
  if (!name) return res.status(400).json({ error: 'Le nom est requis' });
  const result = db.prepare('INSERT INTO classes (name, level, school_year) VALUES (?,?,?)').run(name, level || null, school_year || '2025-2026');
  res.status(201).json({ id: result.lastInsertRowid, name, level, school_year: school_year || '2025-2026' });
});

router.put('/classes/:id', (req, res) => {
  const { name, level, school_year } = req.body;
  db.prepare('UPDATE classes SET name=?, level=?, school_year=? WHERE id=?').run(name, level, school_year, req.params.id);
  res.json({ message: 'Classe modifiee' });
});

router.delete('/classes/:id', (req, res) => {
  db.prepare('DELETE FROM classes WHERE id=?').run(req.params.id);
  res.json({ message: 'Classe supprimee' });
});

// ── SUBJECTS ──
router.get('/subjects', (req, res) => {
  const subjects = db.prepare('SELECT * FROM subjects ORDER BY name').all();
  const enriched = subjects.map(s => {
    const teachers = db.prepare(
      "SELECT (u.first_name || ' ' || u.last_name) as name FROM users u JOIN teacher_subjects ts ON ts.teacher_id = u.id WHERE ts.subject_id = ?"
    ).all(s.id).map(t => t.name);
    return { ...s, teachers };
  });
  res.json(enriched);
});

router.post('/subjects', (req, res) => {
  const { name, coefficient } = req.body;
  if (!name) return res.status(400).json({ error: 'Le nom est requis' });
  const coef = coefficient || 1;
  const result = db.prepare('INSERT INTO subjects (name, coefficient) VALUES (?,?)').run(name, coef);
  res.status(201).json({ id: result.lastInsertRowid, name, coefficient: coef });
});

router.put('/subjects/:id', (req, res) => {
  const { name, coefficient } = req.body;
  db.prepare('UPDATE subjects SET name=?, coefficient=? WHERE id=?').run(name, coefficient, req.params.id);
  res.json({ message: 'Matiere modifiee' });
});

router.delete('/subjects/:id', (req, res) => {
  db.prepare('DELETE FROM subjects WHERE id=?').run(req.params.id);
  res.json({ message: 'Matiere supprimee' });
});

// ── USERS ──
router.get('/users', (req, res) => {
  const { role } = req.query;
  let sql = 'SELECT id, email, first_name, last_name, role, created_at FROM users';
  const params = [];
  if (role && ['admin', 'teacher', 'student'].includes(role)) {
    sql += ' WHERE role = ?';
    params.push(role);
  }
  sql += ' ORDER BY role, last_name';
  const users = db.prepare(sql).all(...params);

  const enriched = users.map(u => {
    if (u.role === 'student') {
      const sc = db.prepare('SELECT c.name FROM classes c JOIN student_classes sc ON sc.class_id = c.id WHERE sc.student_id = ?').get(u.id);
      u.class_name = sc ? sc.name : null;
    }
    if (u.role === 'teacher') {
      const subs = db.prepare('SELECT s.name FROM subjects s JOIN teacher_subjects ts ON ts.subject_id = s.id WHERE ts.teacher_id = ?').all(u.id);
      u.subjects = subs.map(s => s.name);
    }
    return u;
  });
  res.json(enriched);
});

router.post('/users', async (req, res) => {
  const { email, password, first_name, last_name, role } = req.body;
  if (!email || !password || !first_name || !last_name || !role) {
    return res.status(400).json({ error: 'Tous les champs sont requis' });
  }
  const exists = db.prepare('SELECT id FROM users WHERE email = ?').get(email);
  if (exists) return res.status(409).json({ error: 'Cet email existe deja' });

  const hash = await bcrypt.hash(password, 10);
  const result = db.prepare('INSERT INTO users (email, password, first_name, last_name, role) VALUES (?,?,?,?,?)').run(email, hash, first_name, last_name, role);
  res.status(201).json({ id: result.lastInsertRowid, email, first_name, last_name, role });
});

router.put('/users/:id', async (req, res) => {
  const { email, first_name, last_name, role, password } = req.body;
  if (password) {
    const hash = await bcrypt.hash(password, 10);
    db.prepare('UPDATE users SET email=?, first_name=?, last_name=?, role=?, password=? WHERE id=?').run(email, first_name, last_name, role, hash, req.params.id);
  } else {
    db.prepare('UPDATE users SET email=?, first_name=?, last_name=?, role=? WHERE id=?').run(email, first_name, last_name, role, req.params.id);
  }
  res.json({ message: 'Utilisateur modifie' });
});

router.delete('/users/:id', (req, res) => {
  db.prepare('DELETE FROM users WHERE id=?').run(req.params.id);
  res.json({ message: 'Utilisateur supprime' });
});

// ── ASSIGNMENTS ──
router.get('/assignments', (req, res) => {
  const teacher_subjects = db.prepare(
    `SELECT ts.teacher_id, ts.subject_id, (u.first_name || ' ' || u.last_name) as teacher_name, s.name as subject_name
     FROM teacher_subjects ts JOIN users u ON u.id=ts.teacher_id JOIN subjects s ON s.id=ts.subject_id
     ORDER BY u.last_name`
  ).all();

  const class_subjects = db.prepare(
    `SELECT cs.class_id, cs.subject_id, c.name as class_name, s.name as subject_name
     FROM class_subjects cs JOIN classes c ON c.id=cs.class_id JOIN subjects s ON s.id=cs.subject_id
     ORDER BY c.name`
  ).all();

  const student_classes = db.prepare(
    `SELECT sc.student_id, sc.class_id, (u.first_name || ' ' || u.last_name) as student_name, c.name as class_name
     FROM student_classes sc JOIN users u ON u.id=sc.student_id JOIN classes c ON c.id=sc.class_id
     ORDER BY c.name, u.last_name`
  ).all();

  res.json({ teacher_subjects, class_subjects, student_classes });
});

router.post('/assign/teacher-subject', (req, res) => {
  const { teacher_id, subject_id } = req.body;
  try {
    db.prepare('INSERT INTO teacher_subjects (teacher_id, subject_id) VALUES (?,?)').run(teacher_id, subject_id);
    res.status(201).json({ message: 'Affectation creee' });
  } catch { res.status(409).json({ error: 'Affectation deja existante' }); }
});

router.delete('/assign/teacher-subject', (req, res) => {
  const { teacher_id, subject_id } = req.body;
  db.prepare('DELETE FROM teacher_subjects WHERE teacher_id=? AND subject_id=?').run(teacher_id, subject_id);
  res.json({ message: 'Affectation supprimee' });
});

router.post('/assign/class-subject', (req, res) => {
  const { class_id, subject_id } = req.body;
  try {
    db.prepare('INSERT INTO class_subjects (class_id, subject_id) VALUES (?,?)').run(class_id, subject_id);
    res.status(201).json({ message: 'Affectation creee' });
  } catch { res.status(409).json({ error: 'Affectation deja existante' }); }
});

router.delete('/assign/class-subject', (req, res) => {
  const { class_id, subject_id } = req.body;
  db.prepare('DELETE FROM class_subjects WHERE class_id=? AND subject_id=?').run(class_id, subject_id);
  res.json({ message: 'Affectation supprimee' });
});

router.post('/assign/student-class', (req, res) => {
  const { student_id, class_id } = req.body;
  // Un eleve = une seule classe: supprimer l'ancienne affectation
  db.prepare('DELETE FROM student_classes WHERE student_id=?').run(student_id);
  db.prepare('INSERT INTO student_classes (student_id, class_id) VALUES (?,?)').run(student_id, class_id);
  res.status(201).json({ message: 'Eleve affecte a la classe' });
});

router.delete('/assign/student-class', (req, res) => {
  const { student_id } = req.body;
  db.prepare('DELETE FROM student_classes WHERE student_id=?').run(student_id);
  res.json({ message: 'Affectation supprimee' });
});

module.exports = router;
