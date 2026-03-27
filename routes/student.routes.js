const express = require('express');
const db = require('../models/db');
const { requireRole } = require('../middleware/auth.middleware');

const router = express.Router();
router.use(requireRole('student'));

// Mes notes
router.get('/grades', (req, res) => {
  const grades = db.prepare(
    `SELECT g.id, g.value, g.coefficient, g.evaluation, g.date,
            s.name as subject_name, s.id as subject_id, s.coefficient as subject_coef,
            c.name as class_name, (u.first_name || ' ' || u.last_name) as teacher_name
     FROM grades g
     JOIN subjects s ON s.id = g.subject_id
     JOIN classes c ON c.id = g.class_id
     LEFT JOIN users u ON u.id = g.teacher_id
     WHERE g.student_id = ?
     ORDER BY s.name, g.date DESC`
  ).all(req.session.userId);
  res.json(grades);
});

// Mes absences
router.get('/absences', (req, res) => {
  const absences = db.prepare(
    `SELECT a.*, c.name as class_name
     FROM absences a JOIN classes c ON c.id = a.class_id
     WHERE a.student_id = ?
     ORDER BY a.date DESC`
  ).all(req.session.userId);
  const total = absences.length;
  const justified = absences.filter(a => a.justified).length;
  res.json({ absences, counts: { total, justified, unjustified: total - justified } });
});

// Mes moyennes
router.get('/averages', (req, res) => {
  const grades = db.prepare(
    `SELECT g.value, g.coefficient, s.name as subject_name, s.id as subject_id, s.coefficient as subject_coef
     FROM grades g JOIN subjects s ON s.id = g.subject_id
     WHERE g.student_id = ?`
  ).all(req.session.userId);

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
