/**
 * SQLite tables for the delivery desk.
 *
 * The file `data/prime-amigos.sqlite` is created on first launch and is not
 * committed. Delete that file (or use Reset sample data) to load the seed again.
 *
 * Dates on the roster are TEXT in YYYY-MM-DD form. Ids are integers.
 * Deleting a person or an engagement removes the rows that belong to it
 * (ON DELETE CASCADE).
 *
 * Sign-in lives in `users`, `user_permissions`, and `access_audit`. Those
 * tables are not part of the sample roster. Reset sample data does not
 * delete them.
 */

export const SCHEMA = `
CREATE TABLE IF NOT EXISTS app_meta (
  key TEXT PRIMARY KEY,
  value TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS people (
  id INTEGER PRIMARY KEY,
  name TEXT NOT NULL,
  role TEXT NOT NULL CHECK (role IN ('consultant', 'trainer', 'both')),
  email TEXT NOT NULL,
  notes TEXT NOT NULL DEFAULT '',
  photo_url TEXT
);

CREATE TABLE IF NOT EXISTS skills (
  id INTEGER PRIMARY KEY,
  name TEXT NOT NULL UNIQUE,
  category TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS person_skills (
  person_id INTEGER NOT NULL REFERENCES people(id) ON DELETE CASCADE,
  skill_id INTEGER NOT NULL REFERENCES skills(id) ON DELETE CASCADE,
  proficiency INTEGER NOT NULL CHECK (proficiency BETWEEN 1 AND 5),
  PRIMARY KEY (person_id, skill_id)
);

CREATE TABLE IF NOT EXISTS certifications (
  id INTEGER PRIMARY KEY,
  person_id INTEGER NOT NULL REFERENCES people(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  code TEXT NOT NULL,
  earned_on TEXT NOT NULL,
  expires_on TEXT
);

CREATE TABLE IF NOT EXISTS courses (
  id INTEGER PRIMARY KEY,
  code TEXT NOT NULL UNIQUE,
  title TEXT NOT NULL,
  duration_days REAL NOT NULL,
  vendor TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT ''
);

CREATE TABLE IF NOT EXISTS course_required_skills (
  course_id INTEGER NOT NULL REFERENCES courses(id) ON DELETE CASCADE,
  skill_id INTEGER NOT NULL REFERENCES skills(id) ON DELETE CASCADE,
  PRIMARY KEY (course_id, skill_id)
);

CREATE TABLE IF NOT EXISTS course_required_certs (
  course_id INTEGER NOT NULL REFERENCES courses(id) ON DELETE CASCADE,
  cert_code TEXT NOT NULL,
  PRIMARY KEY (course_id, cert_code)
);

CREATE TABLE IF NOT EXISTS person_qualified_courses (
  person_id INTEGER NOT NULL REFERENCES people(id) ON DELETE CASCADE,
  course_id INTEGER NOT NULL REFERENCES courses(id) ON DELETE CASCADE,
  PRIMARY KEY (person_id, course_id)
);

CREATE TABLE IF NOT EXISTS development_items (
  id INTEGER PRIMARY KEY,
  person_id INTEGER NOT NULL REFERENCES people(id) ON DELETE CASCADE,
  kind TEXT NOT NULL CHECK (kind IN ('course', 'skill', 'exam')),
  title TEXT NOT NULL,
  target_date TEXT NOT NULL,
  status TEXT NOT NULL CHECK (status IN ('not_started', 'in_progress', 'exam_booked', 'passed', 'failed')),
  notes TEXT NOT NULL DEFAULT ''
);

CREATE TABLE IF NOT EXISTS unavailable_dates (
  id INTEGER PRIMARY KEY,
  person_id INTEGER NOT NULL REFERENCES people(id) ON DELETE CASCADE,
  start_date TEXT NOT NULL,
  end_date TEXT NOT NULL,
  reason TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS engagements (
  id INTEGER PRIMARY KEY,
  kind TEXT NOT NULL CHECK (kind IN ('project', 'training')),
  title TEXT NOT NULL,
  client TEXT NOT NULL,
  start_date TEXT NOT NULL,
  end_date TEXT NOT NULL,
  delivery TEXT NOT NULL CHECK (delivery IN ('onsite', 'online', 'hybrid')),
  location TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL CHECK (status IN ('planned', 'confirmed', 'in_progress', 'completed', 'cancelled')),
  course_id INTEGER REFERENCES courses(id) ON DELETE SET NULL,
  notes TEXT NOT NULL DEFAULT ''
);

CREATE TABLE IF NOT EXISTS engagement_required_skills (
  engagement_id INTEGER NOT NULL REFERENCES engagements(id) ON DELETE CASCADE,
  skill_id INTEGER NOT NULL REFERENCES skills(id) ON DELETE CASCADE,
  PRIMARY KEY (engagement_id, skill_id)
);

CREATE TABLE IF NOT EXISTS assignments (
  id INTEGER PRIMARY KEY,
  person_id INTEGER NOT NULL REFERENCES people(id) ON DELETE CASCADE,
  engagement_id INTEGER NOT NULL REFERENCES engagements(id) ON DELETE CASCADE,
  start_date TEXT NOT NULL,
  end_date TEXT NOT NULL,
  role_label TEXT NOT NULL DEFAULT ''
);

CREATE TABLE IF NOT EXISTS users (
  id INTEGER PRIMARY KEY,
  email TEXT NOT NULL UNIQUE COLLATE NOCASE,
  name TEXT NOT NULL,
  image TEXT,
  provider TEXT NOT NULL,
  provider_account_id TEXT NOT NULL DEFAULT '',
  is_admin INTEGER NOT NULL DEFAULT 0 CHECK (is_admin IN (0, 1)),
  disabled INTEGER NOT NULL DEFAULT 0 CHECK (disabled IN (0, 1)),
  created_at TEXT NOT NULL,
  last_sign_in_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS user_permissions (
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  module TEXT NOT NULL,
  level TEXT NOT NULL CHECK (level IN ('none', 'view', 'edit')),
  PRIMARY KEY (user_id, module)
);

CREATE TABLE IF NOT EXISTS access_audit (
  id INTEGER PRIMARY KEY,
  at TEXT NOT NULL,
  actor_email TEXT NOT NULL,
  target_email TEXT NOT NULL,
  summary TEXT NOT NULL
);
`;
