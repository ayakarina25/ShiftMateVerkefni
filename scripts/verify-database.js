const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { randomBytes } = require('node:crypto');
const { initializeDatabase } = require('../database');

const testDatabasePath = path.join(
  os.tmpdir(),
  `shiftmate-db-check-${randomBytes(8).toString('hex')}.db`
);

const expectedTables = [
  'daily_study_limits',
  'daily_subject_selections',
  'school_events',
  'settings',
  'study_sessions',
  'subjects',
  'work_shifts'
];

let database;

try {
  database = initializeDatabase(testDatabasePath);

  const tableNames = database
    .prepare("SELECT name FROM sqlite_master WHERE type = 'table' AND name NOT LIKE 'sqlite_%'")
    .all()
    .map((table) => table.name)
    .sort();

  assert.deepEqual(tableNames, expectedTables);

  const studySessionForeignKeys = database.pragma('foreign_key_list(study_sessions)');
  assert(studySessionForeignKeys.some((key) => key.table === 'subjects'));
  assert(studySessionForeignKeys.some((key) => key.table === 'daily_study_limits'));
  const dailySelectionForeignKeys = database.pragma('foreign_key_list(daily_subject_selections)');
  assert(dailySelectionForeignKeys.some((key) => key.table === 'subjects' && key.on_delete === 'CASCADE'));
  assert.equal(database.pragma('foreign_keys')[0].foreign_keys, 1);

  const subjectId = database
    .prepare('INSERT INTO subjects (name, difficulty) VALUES (?, ?)')
    .run('Database check', 'Easy').lastInsertRowid;
  const studyDate = '2099-01-01';
  database
    .prepare('INSERT INTO daily_study_limits (study_date, max_minutes) VALUES (?, ?)')
    .run(studyDate, 60);
  const eventId = database
    .prepare(`
      INSERT INTO school_events (subject_id, title, type, date, start_time, end_time)
      VALUES (?, ?, ?, ?, ?, ?)
    `)
    .run(subjectId, 'Database check event', 'class', studyDate, '09:00', '10:00').lastInsertRowid;
  database
    .prepare('INSERT INTO work_shifts (date, start_time, end_time, workplace) VALUES (?, ?, ?, ?)')
    .run(studyDate, '12:00', '16:00', 'Database check workplace');
  const sessionId = database
    .prepare(`
      INSERT INTO study_sessions (subject_id, study_date, duration_minutes, start_time, status)
      VALUES (?, ?, ?, ?, ?)
    `)
    .run(subjectId, studyDate, 30, '17:00', 'Planned').lastInsertRowid;
  database
    .prepare('INSERT INTO daily_subject_selections (study_date, subject_id) VALUES (?, ?)')
    .run(studyDate, subjectId);
  assert.equal(database.prepare('SELECT COUNT(*) AS count FROM study_sessions').get().count, 1);
  database.prepare('INSERT INTO settings (hourly_wage) VALUES (?)').run(1800);

  database.close();
  database = initializeDatabase(testDatabasePath);

  assert.equal(database.prepare('SELECT name FROM subjects WHERE id = ?').get(subjectId).name, 'Database check');
  assert.equal(
    database.prepare('SELECT max_minutes FROM daily_study_limits WHERE study_date = ?').get(studyDate).max_minutes,
    60
  );
  assert.equal(
    database.prepare('SELECT title FROM school_events WHERE id = ?').get(eventId).title,
    'Database check event'
  );
  assert.equal(
    database.prepare('SELECT date FROM work_shifts').get().date,
    studyDate
  );
  assert.equal(database.prepare('SELECT hourly_wage FROM settings').get().hourly_wage, 1800);
  assert.equal(database.prepare('SELECT duration_minutes FROM study_sessions WHERE id = ?').get(sessionId).duration_minutes, 30);
  assert.equal(
    database.prepare('SELECT subject_id FROM daily_subject_selections WHERE study_date = ?').get(studyDate).subject_id,
    subjectId
  );

  database.prepare('DELETE FROM subjects WHERE id = ?').run(subjectId);
  assert.equal(database.prepare('SELECT COUNT(*) AS count FROM study_sessions WHERE id = ?').get(sessionId).count, 0);
  assert.equal(
    database.prepare('SELECT COUNT(*) AS count FROM daily_subject_selections WHERE study_date = ?').get(studyDate).count,
    0
  );
  assert.equal(database.prepare('SELECT subject_id FROM school_events WHERE id = ?').get(eventId).subject_id, null);

  console.log('Database check passed: seven tables, foreign keys, saved records, retrieval, and persistence.');
} finally {
  if (database && database.open) {
    database.close();
  }

  if (fs.existsSync(testDatabasePath)) {
    fs.unlinkSync(testDatabasePath);
  }
}
