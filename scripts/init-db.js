const db = require('../models/db');
const bcrypt = require('bcrypt');

console.log('Creation des tables...');

db.exec(`
  CREATE TABLE IF NOT EXISTS classes (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    level TEXT,
    school_year TEXT DEFAULT '2025-2026'
  );

  CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    email TEXT NOT NULL UNIQUE,
    password TEXT NOT NULL,
    first_name TEXT NOT NULL,
    last_name TEXT NOT NULL,
    role TEXT NOT NULL CHECK(role IN ('admin','teacher','student')),
    created_at TEXT DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS subjects (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    coefficient REAL NOT NULL DEFAULT 1
  );

  CREATE TABLE IF NOT EXISTS class_subjects (
    class_id INTEGER NOT NULL,
    subject_id INTEGER NOT NULL,
    PRIMARY KEY (class_id, subject_id),
    FOREIGN KEY (class_id) REFERENCES classes(id) ON DELETE CASCADE,
    FOREIGN KEY (subject_id) REFERENCES subjects(id) ON DELETE CASCADE
  );

  CREATE TABLE IF NOT EXISTS teacher_subjects (
    teacher_id INTEGER NOT NULL,
    subject_id INTEGER NOT NULL,
    PRIMARY KEY (teacher_id, subject_id),
    FOREIGN KEY (teacher_id) REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY (subject_id) REFERENCES subjects(id) ON DELETE CASCADE
  );

  CREATE TABLE IF NOT EXISTS student_classes (
    student_id INTEGER NOT NULL,
    class_id INTEGER NOT NULL,
    PRIMARY KEY (student_id, class_id),
    FOREIGN KEY (student_id) REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY (class_id) REFERENCES classes(id) ON DELETE CASCADE
  );

  CREATE TABLE IF NOT EXISTS grades (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    student_id INTEGER NOT NULL,
    subject_id INTEGER NOT NULL,
    class_id INTEGER NOT NULL,
    teacher_id INTEGER,
    value REAL NOT NULL CHECK(value >= 0 AND value <= 20),
    coefficient REAL NOT NULL DEFAULT 1,
    evaluation TEXT,
    date TEXT NOT NULL,
    FOREIGN KEY (student_id) REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY (subject_id) REFERENCES subjects(id),
    FOREIGN KEY (class_id) REFERENCES classes(id),
    FOREIGN KEY (teacher_id) REFERENCES users(id)
  );

  CREATE TABLE IF NOT EXISTS absences (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    student_id INTEGER NOT NULL,
    class_id INTEGER NOT NULL,
    date TEXT NOT NULL,
    hours TEXT,
    subject TEXT,
    justified INTEGER NOT NULL DEFAULT 0,
    justification TEXT,
    FOREIGN KEY (student_id) REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY (class_id) REFERENCES classes(id)
  );

  CREATE INDEX IF NOT EXISTS idx_grades_student ON grades(student_id);
  CREATE INDEX IF NOT EXISTS idx_grades_class_subject ON grades(class_id, subject_id);
  CREATE INDEX IF NOT EXISTS idx_absences_student ON absences(student_id);
`);

console.log('Tables creees.');

// ── DEMO DATA ──
const existing = db.prepare("SELECT id FROM users WHERE role='admin'").get();
if (existing) {
  console.log('Donnees demo deja presentes. Suppression et reinitialisation...');
  db.exec('DELETE FROM absences; DELETE FROM grades; DELETE FROM student_classes; DELETE FROM teacher_subjects; DELETE FROM class_subjects; DELETE FROM subjects; DELETE FROM classes; DELETE FROM users;');
}

const h = (pwd) => bcrypt.hashSync(pwd, 10);

// Users
console.log('Insertion des utilisateurs...');
const admin = db.prepare('INSERT INTO users (email, password, first_name, last_name, role) VALUES (?,?,?,?,?)');
admin.run('admin@kelasi.fr', h('admin123'), 'Admin', 'Kelasi', 'admin');

const t1 = db.prepare('INSERT INTO users (email, password, first_name, last_name, role) VALUES (?,?,?,?,?)').run('prof1@kelasi.fr', h('prof123'), 'Jean', 'Mukendi', 'teacher');
const t2 = db.prepare('INSERT INTO users (email, password, first_name, last_name, role) VALUES (?,?,?,?,?)').run('prof2@kelasi.fr', h('prof123'), 'Marie', 'Lukusa', 'teacher');

const students = [];
const studentNames = [
  ['Alice', 'Kabongo'], ['Patrick', 'Tshimanga'], ['Grace', 'Mbuyi'],
  ['David', 'Kasongo'], ['Sarah', 'Ilunga'], ['Samuel', 'Mutombo']
];
for (let i = 0; i < 6; i++) {
  const r = db.prepare('INSERT INTO users (email, password, first_name, last_name, role) VALUES (?,?,?,?,?)')
    .run('eleve' + (i + 1) + '@kelasi.fr', h('eleve123'), studentNames[i][0], studentNames[i][1], 'student');
  students.push(r.lastInsertRowid);
}

// Classes
console.log('Insertion des classes...');
const cls = [];
const classData = [['6e A', '6eme'], ['6e B', '6eme'], ['5e A', '5eme'], ['5e B', '5eme'], ['4e A', '4eme']];
for (const [name, level] of classData) {
  const r = db.prepare('INSERT INTO classes (name, level) VALUES (?,?)').run(name, level);
  cls.push(r.lastInsertRowid);
}

// Subjects
console.log('Insertion des matieres...');
const subs = [];
const subData = [
  ['Mathematiques', 3], ['Francais', 3], ['Anglais', 2], ['Histoire-Geographie', 2],
  ['Physique-Chimie', 2], ['SVT', 2], ['EPS', 1], ['Arts', 1]
];
for (const [name, coef] of subData) {
  const r = db.prepare('INSERT INTO subjects (name, coefficient) VALUES (?,?)').run(name, coef);
  subs.push(r.lastInsertRowid);
}

// Class-subjects: toutes les classes ont toutes les matieres
console.log('Affectation matieres aux classes...');
for (const cid of cls) {
  for (const sid of subs) {
    db.prepare('INSERT INTO class_subjects (class_id, subject_id) VALUES (?,?)').run(cid, sid);
  }
}

// Teacher-subjects: prof1 → Maths, Physique, SVT ; prof2 → Francais, Anglais, Histoire, EPS, Arts
console.log('Affectation matieres aux enseignants...');
const t1id = t1.lastInsertRowid;
const t2id = t2.lastInsertRowid;
for (const i of [0, 4, 5]) { db.prepare('INSERT INTO teacher_subjects (teacher_id, subject_id) VALUES (?,?)').run(t1id, subs[i]); }
for (const i of [1, 2, 3, 6, 7]) { db.prepare('INSERT INTO teacher_subjects (teacher_id, subject_id) VALUES (?,?)').run(t2id, subs[i]); }

// Student-classes: 3 élèves en 6e A, 2 en 6e B, 1 en 5e A
console.log('Inscription des eleves...');
db.prepare('INSERT INTO student_classes (student_id, class_id) VALUES (?,?)').run(students[0], cls[0]);
db.prepare('INSERT INTO student_classes (student_id, class_id) VALUES (?,?)').run(students[1], cls[0]);
db.prepare('INSERT INTO student_classes (student_id, class_id) VALUES (?,?)').run(students[2], cls[0]);
db.prepare('INSERT INTO student_classes (student_id, class_id) VALUES (?,?)').run(students[3], cls[1]);
db.prepare('INSERT INTO student_classes (student_id, class_id) VALUES (?,?)').run(students[4], cls[1]);
db.prepare('INSERT INTO student_classes (student_id, class_id) VALUES (?,?)').run(students[5], cls[2]);

// Grades: notes aleatoires pour chaque eleve dans plusieurs matieres
console.log('Generation des notes aleatoires...');
const randNote = () => Math.round((10 + Math.random() * 10) * 4) / 4; // 10-20, par 0.25
const evals = ['Controle 1', 'Controle 2', 'Devoir Maison', 'Interrogation', 'Examen'];
const dates = ['2025-10-15', '2025-11-20', '2025-12-10', '2026-01-15', '2026-02-10'];

const gradeStmt = db.prepare('INSERT INTO grades (student_id, subject_id, class_id, teacher_id, value, coefficient, evaluation, date) VALUES (?,?,?,?,?,?,?,?)');
const studentClassMap = [[0, 1, 2], [3, 4], [5]]; // indices in students[] per class
const classIds = [cls[0], cls[1], cls[2]];

for (let ci = 0; ci < 3; ci++) {
  for (const si of studentClassMap[ci]) {
    for (let mi = 0; mi < subs.length; mi++) {
      const teacherId = [0, 4, 5].includes(mi) ? t1id : t2id;
      const numGrades = 2 + Math.floor(Math.random() * 3); // 2-4 notes par matiere
      for (let g = 0; g < numGrades; g++) {
        gradeStmt.run(students[si], subs[mi], classIds[ci], teacherId, randNote(), 1 + Math.floor(Math.random() * 2), evals[g % evals.length], dates[g % dates.length]);
      }
    }
  }
}

// Absences
console.log('Generation des absences...');
const absStmt = db.prepare('INSERT INTO absences (student_id, class_id, date, hours, subject, justified, justification) VALUES (?,?,?,?,?,?,?)');
absStmt.run(students[0], cls[0], '2025-11-05', '8h-10h', 'Mathematiques', 1, 'Certificat medical');
absStmt.run(students[0], cls[0], '2026-01-20', '10h-12h', 'Francais', 0, null);
absStmt.run(students[1], cls[0], '2025-12-12', '8h-10h', 'Anglais', 0, null);
absStmt.run(students[1], cls[0], '2026-02-03', '14h-16h', 'EPS', 1, 'Convocation familiale');
absStmt.run(students[2], cls[0], '2026-01-08', '8h-12h', 'Physique-Chimie', 0, null);
absStmt.run(students[3], cls[1], '2025-11-15', '10h-12h', 'Histoire-Geographie', 1, 'Maladie');
absStmt.run(students[3], cls[1], '2026-01-25', '8h-10h', 'SVT', 0, null);
absStmt.run(students[4], cls[1], '2026-02-14', '14h-16h', 'Arts', 0, null);
absStmt.run(students[5], cls[2], '2025-12-20', '8h-10h', 'Mathematiques', 1, 'Rendez-vous medical');

console.log('');
console.log('=== Base de donnees initialisee avec succes ===');
console.log('');
console.log('Comptes demo :');
console.log('  Admin     : admin@kelasi.fr / admin123');
console.log('  Prof 1    : prof1@kelasi.fr / prof123');
console.log('  Prof 2    : prof2@kelasi.fr / prof123');
console.log('  Eleves    : eleve1@kelasi.fr a eleve6@kelasi.fr / eleve123');
console.log('');

db.close();
