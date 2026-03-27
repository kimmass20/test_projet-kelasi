# Kelasi — Plateforme de Gestion Scolaire

Application web de gestion scolaire permettant aux administrateurs, enseignants et élèves de gérer classes, matières, notes et absences.

## Stack technique

- **Backend** : Node.js, Express 5, SQLite (better-sqlite3)
- **Frontend** : HTML/CSS/JS vanilla, SPA avec routage hash, Chart.js
- **Auth** : bcrypt + express-session

## Installation

```bash
# Cloner le projet
git clone https://github.com/kimmass20/kelasi.git
cd kelasi

# Installer les dépendances
npm install

# Copier la configuration
cp .env.example .env

# Initialiser la base de données avec les données de démo
npm run init-db

# Lancer le serveur
npm start
```

Le serveur démarre sur `http://localhost:3000`

## Comptes de démo

| Rôle | Email | Mot de passe |
|------|-------|-------------|
| Admin | admin@kelasi.fr | admin123 |
| Enseignant | prof1@kelasi.fr | prof123 |
| Enseignant | prof2@kelasi.fr | prof123 |
| Élève | eleve1@kelasi.fr | eleve123 |
| Élève | eleve2@kelasi.fr | eleve123 |

## Scripts npm

| Commande | Description |
|----------|-------------|
| `npm start` | Lancer le serveur |
| `npm run dev` | Lancer en mode watch (redémarrage auto) |
| `npm run init-db` | Réinitialiser la base de données |
| `npm run explore-db` | Afficher le contenu de la base |

## Fonctionnalités

### Administrateur
- Tableau de bord avec statistiques
- CRUD classes, matières, utilisateurs
- Affectations : enseignant↔matière, matière↔classe, élève↔classe

### Enseignant
- Voir ses classes et élèves
- Saisie de notes par classe/matière
- Saisie d'absences en lot
- Consulter les moyennes d'un élève

### Élève
- Tableau de bord avec moyenne générale et graphique
- Consulter ses notes détaillées
- Consulter ses absences
- Voir ses moyennes par matière avec graphique

## API

Toutes les routes sont préfixées par `/api`.

- `POST /api/auth/login` — Connexion
- `POST /api/auth/register` — Inscription
- `POST /api/auth/logout` — Déconnexion
- `GET /api/auth/me` — Utilisateur courant
- `GET /api/admin/stats` — Statistiques admin
- `CRUD /api/admin/classes`
- `CRUD /api/admin/subjects`
- `CRUD /api/admin/users`
- `POST|DELETE /api/admin/assign/teacher-subject`
- `POST|DELETE /api/admin/assign/class-subject`
- `POST|DELETE /api/admin/assign/student-class`
- `GET /api/admin/assignments`
- `GET /api/teacher/my-classes`
- `GET /api/teacher/my-subjects`
- `GET /api/teacher/students/:classId`
- `CRUD /api/teacher/grades`
- `CRUD /api/teacher/absences`
- `POST /api/teacher/absences/batch`
- `GET /api/teacher/averages/:studentId`
- `GET /api/student/grades`
- `GET /api/student/absences`
- `GET /api/student/averages`
