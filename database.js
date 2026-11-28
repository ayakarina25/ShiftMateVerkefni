const fs = require('node:fs');
const path = require('node:path');
const Database = require('better-sqlite3');

const defaultDatabasePath = path.join(__dirname, 'data', 'shiftmate.db');

function initializeDatabase(databasePath = defaultDatabasePath) {
  fs.mkdirSync(path.dirname(databasePath), { recursive: true });

  const database = new Database(databasePath);
  database.pragma('foreign_keys = ON');
  database.exec(`
    CREATE TABLE IF NOT EXISTS work_shifts (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      date TEXT NOT NULL,
      start_time TEXT NOT NULL,
      end_time TEXT NOT NULL,
      workplace TEXT
    );

    CREATE TABLE IF NOT EXISTS subjects (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL CHECK (length(trim(name)) > 0),
      difficulty TEXT NOT NULL CHECK (difficulty IN ('Easy', 'Medium', 'Difficult'))
    );

    CREATE TABLE IF NOT EXISTS school_events (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      subject_id INTEGER REFERENCES subjects(id) ON DELETE SET NULL,
      title TEXT NOT NULL,
      type TEXT NOT NULL CHECK (type IN ('class', 'exam', 'assignment')),
      date TEXT NOT NULL,
      start_time TEXT,
      end_time TEXT,
      due_time TEXT
    );

    CREATE TABLE IF NOT EXISTS daily_study_limits (
      study_date TEXT PRIMARY KEY,
      max_minutes INTEGER NOT NULL CHECK (max_minutes >= 0)
    );

    CREATE TABLE IF NOT EXISTS study_sessions (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      subject_id INTEGER NOT NULL REFERENCES subjects(id) ON DELETE CASCADE,
      study_date TEXT NOT NULL REFERENCES daily_study_limits(study_date) ON DELETE CASCADE,
      duration_minutes INTEGER NOT NULL CHECK (duration_minutes > 0 AND duration_minutes % 15 = 0),
      start_time TEXT,
      status TEXT NOT NULL CHECK (status IN ('Planned', 'Completed', 'Skipped'))
    );

    CREATE TABLE IF NOT EXISTS daily_subject_selections (
      study_date TEXT NOT NULL,
      subject_id INTEGER NOT NULL REFERENCES subjects(id) ON DELETE CASCADE,
      PRIMARY KEY (study_date, subject_id)
    );

    CREATE TABLE IF NOT EXISTS settings (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      hourly_wage REAL NOT NULL CHECK (hourly_wage >= 0)
    );
  `);

  return database;
}

module.exports = { initializeDatabase };
