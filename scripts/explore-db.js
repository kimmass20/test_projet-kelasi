const db = require('../models/db');

const tables = db.prepare("SELECT name FROM sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%' ORDER BY name").all();
console.log('\n=== TABLES (' + tables.length + ') ===');
tables.forEach(t => console.log('  -', t.name));

console.log('\n=== UTILISATEURS ===');
console.table(db.prepare('SELECT id, email, role, first_name, last_name FROM users ORDER BY role, last_name').all());

console.log('\n=== CLASSES ===');
console.table(db.prepare('SELECT * FROM classes').all());

console.log('\n=== MATIERES ===');
console.table(db.prepare('SELECT * FROM subjects ORDER BY name').all());

console.log('\n=== ENSEIGNANT -> MATIERES ===');
console.table(db.prepare(`
  SELECT u.first_name || ' ' || u.last_name AS enseignant, s.name AS matiere
  FROM teacher_subjects ts JOIN users u ON u.id=ts.teacher_id JOIN subjects s ON s.id=ts.subject_id
  ORDER BY enseignant`).all());

console.log('\n=== ELEVE -> CLASSE ===');
console.table(db.prepare(`
  SELECT u.first_name || ' ' || u.last_name AS eleve, c.name AS classe
  FROM student_classes sc JOIN users u ON u.id=sc.student_id JOIN classes c ON c.id=sc.class_id
  ORDER BY classe, eleve`).all());

console.log('\n=== NOTES (20 dernieres) ===');
console.table(db.prepare(`
  SELECT g.id, u.first_name || ' ' || u.last_name AS eleve, s.name AS matiere, g.value AS note, g.coefficient AS coef, g.evaluation, g.date
  FROM grades g JOIN users u ON u.id=g.student_id JOIN subjects s ON s.id=g.subject_id
  ORDER BY g.date DESC LIMIT 20`).all());

console.log('\n=== ABSENCES ===');
console.table(db.prepare(`
  SELECT a.id, u.first_name || ' ' || u.last_name AS eleve, a.date, a.hours AS heures, a.subject AS matiere,
    CASE WHEN a.justified THEN 'Oui' ELSE 'Non' END AS justifiee, a.justification
  FROM absences a JOIN users u ON u.id=a.student_id ORDER BY a.date DESC`).all());

db.close();
