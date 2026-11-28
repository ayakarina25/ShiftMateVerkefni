const express = require('express');
const path = require('node:path');
const { initializeDatabase } = require('./database');

const app = express();
const port = 3000;

app.locals.database = initializeDatabase();
app.use(express.urlencoded({ extended: false }));
app.use(express.static(path.join(__dirname, 'public')));

const pages = {
  '/': {
    label: 'Home',
    title: 'Home',
    description: 'Welcome to ShiftMate. Keep work, school, and study plans in one place.'
  },
  '/schedule': {
    label: 'Weekly Schedule',
    title: 'Weekly Schedule',
    description: 'See your work, school, and study activities for the week.'
  },
  '/shifts': {
    label: 'Work Shifts',
    title: 'Work Shifts',
    description: 'Add, update, and review your saved work shifts.'
  },
  '/school': {
    label: 'School',
    title: 'School',
    description: 'Save your school subjects and their difficulty levels.'
  },
  '/study-planner': {
    label: 'Study Planner',
    title: 'Study Planner',
    description: 'Choose which saved subjects you want to study each day.'
  },
  '/earnings': {
    label: 'Earnings',
    title: 'Earnings',
    description: 'View your work hours and estimated earnings here.'
  }
};

const shiftSuccessMessages = {
  added: 'Work shift added successfully.',
  updated: 'Work shift updated successfully.',
  deleted: 'Work shift deleted successfully.'
};

const subjectSuccessMessages = {
  added: 'Subject added successfully.',
  updated: 'Subject updated successfully.',
  deleted: 'Subject deleted successfully.'
};

const selectionSuccessMessages = {
  saved: 'Daily subject selection saved successfully.'
};

function escapeHtml(value) {
  return String(value)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

function isValidDate(value) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return false;
  }

  const parsedDate = new Date(`${value}T00:00:00.000Z`);
  return !Number.isNaN(parsedDate.getTime()) && parsedDate.toISOString().slice(0, 10) === value;
}

function isValidTime(value) {
  return /^(?:[01]\d|2[0-3]):[0-5]\d$/.test(value);
}

function timeToMinutes(value) {
  const [hours, minutes] = value.split(':').map(Number);
  return hours * 60 + minutes;
}

function getShiftDurationMinutes(startTime, endTime) {
  let duration = timeToMinutes(endTime) - timeToMinutes(startTime);
  if (duration < 0) {
    duration += 24 * 60;
  }

  return duration;
}

function formatShiftDuration(minutes) {
  const hours = Number((minutes / 60).toFixed(2));
  return `${hours} ${hours === 1 ? 'hour' : 'hours'}`;
}

function validateShift(formValues = {}) {
  const date = typeof formValues.date === 'string' ? formValues.date.trim() : '';
  const startTime = typeof formValues.start_time === 'string' ? formValues.start_time.trim() : '';
  const endTime = typeof formValues.end_time === 'string' ? formValues.end_time.trim() : '';
  const workplace = typeof formValues.workplace === 'string' ? formValues.workplace.trim() : '';

  if (!date || !startTime || !endTime) {
    return { error: 'Date, start time, and end time are required.' };
  }

  if (!isValidDate(date)) {
    return { error: 'Enter a valid date in YYYY-MM-DD format.' };
  }

  if (!isValidTime(startTime) || !isValidTime(endTime)) {
    return { error: 'Enter valid start and end times in 24-hour HH:MM format.' };
  }

  if (startTime === endTime) {
    return { error: 'Start and end times cannot be the same.' };
  }

  return {
    shift: {
      date,
      start_time: startTime,
      end_time: endTime,
      workplace
    }
  };
}

function validateSubject(formValues = {}) {
  const name = typeof formValues.name === 'string' ? formValues.name.trim() : '';
  const difficulty = typeof formValues.difficulty === 'string' ? formValues.difficulty : '';

  if (!name) {
    return { error: 'Subject name is required.' };
  }

  if (!['Easy', 'Medium', 'Difficult'].includes(difficulty)) {
    return { error: 'Choose Easy, Medium, or Difficult as the difficulty level.' };
  }

  return { subject: { name, difficulty } };
}

function validateSubjectSelection(formValues = {}) {
  const studyDate = typeof formValues.study_date === 'string' ? formValues.study_date.trim() : '';
  if (!studyDate || !isValidDate(studyDate)) {
    return { error: 'Choose a valid date in YYYY-MM-DD format.' };
  }

  let rawIds = [];
  if (formValues.subject_ids !== undefined) {
    rawIds = Array.isArray(formValues.subject_ids)
      ? formValues.subject_ids
      : [formValues.subject_ids];
  }
  const subjectIds = [];

  for (const rawId of rawIds) {
    if (typeof rawId !== 'string' || !/^[1-9]\d*$/.test(rawId)) {
      return { error: 'Choose only saved subjects.' };
    }

    const subjectId = Number(rawId);
    if (!Number.isSafeInteger(subjectId)) {
      return { error: 'Choose only saved subjects.' };
    }

    if (!subjectIds.includes(subjectId)) {
      subjectIds.push(subjectId);
    }
  }

  return { selection: { studyDate, subjectIds } };
}

function getLocalDateString(date = new Date()) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function renderShiftForm(editingShift, formValues, errorMessage) {
  const isEditing = Boolean(editingShift);
  const values = formValues || editingShift || {};
  const action = isEditing ? `/shifts/${editingShift.id}/edit` : '/shifts';

  return `
        <section class="shift-section" aria-labelledby="shift-form-title">
          <h2 id="shift-form-title">${isEditing ? 'Edit work shift' : 'Add a work shift'}</h2>
          ${errorMessage ? `<p class="notice notice-error" role="alert">${escapeHtml(errorMessage)}</p>` : ''}
          <form class="shift-form" method="post" action="${action}">
            <label>
              Date
              <input name="date" type="date" required value="${escapeHtml(values.date || '')}">
            </label>
            <label>
              Start time
              <input name="start_time" type="time" required step="60" value="${escapeHtml(values.start_time || '')}">
            </label>
            <label>
              End time
              <input name="end_time" type="time" required step="60" value="${escapeHtml(values.end_time || '')}">
            </label>
            <label class="workplace-field">
              Workplace <span class="optional-label">(optional)</span>
              <input name="workplace" type="text" value="${escapeHtml(values.workplace || '')}">
            </label>
            <div class="form-actions">
              <button class="button button-primary" type="submit">${isEditing ? 'Save changes' : 'Add shift'}</button>
              ${isEditing ? '<a class="button button-secondary" href="/shifts">Cancel</a>' : ''}
            </div>
          </form>
        </section>`;
}

function renderShiftList(shifts) {
  if (shifts.length === 0) {
    return '<p class="empty-state">No work shifts yet. Add one using the form above.</p>';
  }

  const shiftItems = shifts.map((shift) => {
    const overnight = timeToMinutes(shift.end_time) < timeToMinutes(shift.start_time);
    const workplace = shift.workplace
      ? `<p><strong>Workplace:</strong> ${escapeHtml(shift.workplace)}</p>`
      : '<p><strong>Workplace:</strong> Not specified</p>';

    return `
          <li class="shift-item">
            <div class="shift-details">
              <h3>${escapeHtml(shift.date)}</h3>
              <p><strong>Time:</strong> ${escapeHtml(shift.start_time)}–${escapeHtml(shift.end_time)}${overnight ? ' <span class="overnight-label">(ends next day)</span>' : ''}</p>
              ${workplace}
              <p><strong>Duration:</strong> ${formatShiftDuration(getShiftDurationMinutes(shift.start_time, shift.end_time))}</p>
            </div>
            <div class="shift-actions">
              <a class="button button-secondary" href="/shifts/${shift.id}/edit">Edit</a>
              <form method="post" action="/shifts/${shift.id}/delete" onsubmit="return confirm('Delete this work shift?');">
                <button class="button button-danger" type="submit">Delete</button>
              </form>
            </div>
          </li>`;
  }).join('');

  return `<ul class="shift-list">${shiftItems}</ul>`;
}

function renderSubjectForm(editingSubject, formValues, errorMessage) {
  const isEditing = Boolean(editingSubject);
  const values = formValues || editingSubject || {};
  const action = isEditing ? `/school/subjects/${editingSubject.id}/edit` : '/school/subjects';
  const difficulties = ['Easy', 'Medium', 'Difficult']
    .map((difficulty) => {
      const selected = values.difficulty === difficulty ? ' selected' : '';
      return `<option value="${difficulty}"${selected}>${difficulty}</option>`;
    })
    .join('');

  return `
        <section class="subject-section" aria-labelledby="subject-form-title">
          <h2 id="subject-form-title">${isEditing ? 'Edit subject' : 'Add a subject'}</h2>
          ${errorMessage ? `<p class="notice notice-error" role="alert">${escapeHtml(errorMessage)}</p>` : ''}
          <form class="subject-form" method="post" action="${action}">
            <label>
              Subject name
              <input name="name" type="text" required value="${escapeHtml(values.name || '')}">
            </label>
            <label>
              Difficulty level
              <select name="difficulty" required>
                <option value="">Choose a level</option>
                ${difficulties}
              </select>
            </label>
            <div class="form-actions">
              <button class="button button-primary" type="submit">${isEditing ? 'Save changes' : 'Add subject'}</button>
              ${isEditing ? '<a class="button button-secondary" href="/school">Cancel</a>' : ''}
            </div>
          </form>
        </section>`;
}

function renderSubjectList(subjects) {
  if (subjects.length === 0) {
    return '<p class="empty-state">No subjects saved yet. Add one using the form above.</p>';
  }

  const items = subjects.map((subject) => `
          <li class="subject-item">
            <div class="subject-details">
              <h3>${escapeHtml(subject.name)}</h3>
              <p><strong>Difficulty:</strong> ${escapeHtml(subject.difficulty)}</p>
            </div>
            <div class="subject-actions">
              <a class="button button-secondary" href="/school/subjects/${subject.id}/edit">Edit</a>
              <form method="post" action="/school/subjects/${subject.id}/delete" onsubmit="return confirm('Delete this subject?');">
                <button class="button button-danger" type="submit">Delete</button>
              </form>
            </div>
          </li>`).join('');

  return `<ul class="subject-list">${items}</ul>`;
}

function renderStudySelection(options) {
  const subjects = options.subjects || [];
  const studyDate = options.studyDate || getLocalDateString();
  const selectedIds = new Set((options.selectedSubjectIds || []).map(String));
  const choices = subjects.map((subject) => `
                <li>
                  <label>
                    <input type="checkbox" name="subject_ids" value="${subject.id}"${selectedIds.has(String(subject.id)) ? ' checked' : ''}>
                    <span>${escapeHtml(subject.name)} <span class="difficulty-hint">(${escapeHtml(subject.difficulty)})</span></span>
                  </label>
                </li>`).join('');

  return `
        <section class="selection-section" aria-labelledby="selection-title">
          <h2 id="selection-title">Choose subjects for a day</h2>
          <p class="section-description">Save which subjects you plan to focus on. This does not create study sessions or recommendations.</p>
          ${options.selectionSuccessMessage ? `<p class="notice notice-success" role="status">${escapeHtml(options.selectionSuccessMessage)}</p>` : ''}
          ${options.selectionError ? `<p class="notice notice-error" role="alert">${escapeHtml(options.selectionError)}</p>` : ''}
          ${options.subjectsAvailable === false
            ? '<p class="empty-state">Subjects could not be loaded. Please try again.</p>'
            : subjects.length === 0
              ? '<p class="empty-state">Add subjects on the <a href="/school">School page</a> before choosing them here.</p>'
              : `
          <form class="selection-form" method="post" action="/study-planner/selections">
            <label class="selection-date">
              Date
              <input name="study_date" type="date" required value="${escapeHtml(studyDate)}">
            </label>
            <fieldset class="subject-options">
              <legend>Subjects to study</legend>
              <ul class="selection-list">${choices}</ul>
            </fieldset>
            <div class="form-actions">
              <button class="button button-primary" type="submit">Save selection</button>
            </div>
          </form>`}
        </section>`;
}

function renderPage(currentPath, options = {}) {
  const page = pages[currentPath];
  const navigation = Object.entries(pages)
    .map(([route, item]) => {
      const currentPage = route === currentPath;
      const activeClass = currentPage ? ' nav-link-active' : '';
      const currentAttribute = currentPage ? ' aria-current="page"' : '';

      return `<a class="nav-link${activeClass}" href="${route}"${currentAttribute}>${item.label}</a>`;
    })
    .join('\n');
  const shiftContent = currentPath === '/shifts'
    ? `
        ${options.successMessage ? `<p class="notice notice-success" role="status">${escapeHtml(options.successMessage)}</p>` : ''}
        ${renderShiftForm(options.editingShift, options.formValues, options.formError)}
        <section class="shift-section" aria-labelledby="saved-shifts-title">
          <h2 id="saved-shifts-title">Saved work shifts</h2>
          ${options.shiftsAvailable === false
            ? '<p class="empty-state">Saved shifts are unavailable right now.</p>'
            : renderShiftList(options.shifts || [])}
        </section>`
    : '';
  const schoolContent = currentPath === '/school'
    ? `
        ${options.subjectSuccessMessage ? `<p class="notice notice-success" role="status">${escapeHtml(options.subjectSuccessMessage)}</p>` : ''}
        ${renderSubjectForm(options.editingSubject, options.formValues, options.formError)}
        <section class="subject-section" aria-labelledby="saved-subjects-title">
          <h2 id="saved-subjects-title">Saved subjects</h2>
          ${options.subjectsAvailable === false
            ? '<p class="empty-state">Saved subjects are unavailable right now.</p>'
            : renderSubjectList(options.subjects || [])}
        </section>`
    : '';
  const studyPlannerContent = currentPath === '/study-planner'
    ? renderStudySelection(options)
    : '';

  return `<!DOCTYPE html>
<html lang="en">
  <head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <title>${page.title} | ShiftMate</title>
    <link rel="stylesheet" href="/styles.css">
  </head>
  <body>
    <header class="site-header">
      <div class="page-width header-content">
        <a class="brand" href="/">ShiftMate</a>
        <nav class="site-navigation" aria-label="Main navigation">
          ${navigation}
        </nav>
      </div>
    </header>
    <main class="page-width main-content">
      <section class="page-card" aria-labelledby="page-title">
        <p class="page-kicker">Work, school, and study in balance</p>
        <h1 id="page-title">${page.title}</h1>
        <p class="page-description">${page.description}</p>
        ${shiftContent}
        ${schoolContent}
        ${studyPlannerContent}
      </section>
    </main>
    <footer class="page-width site-footer">
      <p>ShiftMate &mdash; your week, in one place.</p>
    </footer>
  </body>
</html>`;
}

function parseId(value) {
  const id = Number(value);
  return Number.isSafeInteger(id) && id > 0 ? id : null;
}

function sendSchoolPage(response, options = {}, status = 200) {
  try {
    const subjects = app.locals.database
      .prepare('SELECT id, name, difficulty FROM subjects ORDER BY name COLLATE NOCASE, id')
      .all();
    return response.status(status).type('html').send(renderPage('/school', { ...options, subjects }));
  } catch (error) {
    console.error('Failed to load subjects:', error);
    return response.status(500).type('html').send(renderPage('/school', {
      ...options,
      subjectsAvailable: false,
      formError: 'Subjects could not be loaded. Please try again.'
    }));
  }
}

function sendStudyPlannerPage(response, studyDate, options = {}, status = 200) {
  try {
    const subjects = app.locals.database
      .prepare('SELECT id, name, difficulty FROM subjects ORDER BY name COLLATE NOCASE, id')
      .all();
    const selectedSubjectIds = app.locals.database
      .prepare('SELECT subject_id FROM daily_subject_selections WHERE study_date = ?')
      .all(studyDate)
      .map((selection) => selection.subject_id);

    return response.status(status).type('html').send(renderPage('/study-planner', {
      ...options,
      subjects,
      studyDate,
      selectedSubjectIds
    }));
  } catch (error) {
    console.error('Failed to load daily subject selections:', error);
    return response.status(500).type('html').send(renderPage('/study-planner', {
      ...options,
      subjectsAvailable: false,
      studyDate,
      selectionError: 'Subjects or saved selections could not be loaded. Please try again.'
    }));
  }
}

for (const route of Object.keys(pages)) {
  if (route === '/shifts' || route === '/school' || route === '/study-planner') {
    continue;
  }

  app.get(route, (request, response) => {
    response.type('html').send(renderPage(route));
  });
}

app.get('/shifts', (request, response) => {
  try {
    const shifts = app.locals.database
      .prepare('SELECT id, date, start_time, end_time, workplace FROM work_shifts ORDER BY date DESC, start_time ASC, id ASC')
      .all();
    const successMessage = shiftSuccessMessages[request.query.success];
    response.type('html').send(renderPage('/shifts', { shifts, successMessage }));
  } catch (error) {
    console.error('Failed to load work shifts:', error);
    response.status(500).type('html').send(renderPage('/shifts', {
      shiftsAvailable: false,
      formError: 'Work shifts could not be loaded. Please try again.'
    }));
  }
});

app.post('/shifts', (request, response) => {
  const result = validateShift(request.body);
  if (result.error) {
    return response.status(400).type('html').send(renderPage('/shifts', {
      formValues: request.body,
      formError: result.error
    }));
  }

  try {
    const { date, start_time, end_time, workplace } = result.shift;
    app.locals.database
      .prepare('INSERT INTO work_shifts (date, start_time, end_time, workplace) VALUES (?, ?, ?, ?)')
      .run(date, start_time, end_time, workplace || null);
    return response.redirect(303, '/shifts?success=added');
  } catch (error) {
    console.error('Failed to save work shift:', error);
    return response.status(500).type('html').send(renderPage('/shifts', {
      formValues: result.shift,
      formError: 'The work shift could not be saved. Please try again.'
    }));
  }
});

app.get('/shifts/:id/edit', (request, response) => {
  const shiftId = Number(request.params.id);
  if (!Number.isSafeInteger(shiftId) || shiftId < 1) {
    return response.status(404).type('html').send(renderPage('/shifts', {
      formError: 'That work shift could not be found.'
    }));
  }

  try {
    const editingShift = app.locals.database
      .prepare('SELECT id, date, start_time, end_time, workplace FROM work_shifts WHERE id = ?')
      .get(shiftId);

    if (!editingShift) {
      return response.status(404).type('html').send(renderPage('/shifts', {
        formError: 'That work shift could not be found.'
      }));
    }

    return response.type('html').send(renderPage('/shifts', { editingShift }));
  } catch (error) {
    console.error('Failed to find work shift for editing:', error);
    return response.status(500).type('html').send(renderPage('/shifts', {
      formError: 'The work shift could not be loaded for editing. Please try again.'
    }));
  }
});

app.post('/shifts/:id/edit', (request, response) => {
  const shiftId = Number(request.params.id);
  if (!Number.isSafeInteger(shiftId) || shiftId < 1) {
    return response.status(404).type('html').send(renderPage('/shifts', {
      formError: 'That work shift could not be found.'
    }));
  }

  const result = validateShift(request.body);
  if (result.error) {
    try {
      const existingShift = app.locals.database
        .prepare('SELECT id FROM work_shifts WHERE id = ?')
        .get(shiftId);
      if (!existingShift) {
        return response.status(404).type('html').send(renderPage('/shifts', {
          formError: 'That work shift could not be found.'
        }));
      }
    } catch (error) {
      console.error('Failed to find work shift for validation:', error);
      return response.status(500).type('html').send(renderPage('/shifts', {
        editingShift: { id: shiftId },
        formValues: request.body,
        formError: 'The work shift could not be loaded for editing. Please try again.'
      }));
    }

    return response.status(400).type('html').send(renderPage('/shifts', {
      editingShift: { id: shiftId },
      formValues: request.body,
      formError: result.error
    }));
  }

  try {
    const { date, start_time, end_time, workplace } = result.shift;
    const updateResult = app.locals.database
      .prepare('UPDATE work_shifts SET date = ?, start_time = ?, end_time = ?, workplace = ? WHERE id = ?')
      .run(date, start_time, end_time, workplace || null, shiftId);

    if (updateResult.changes === 0) {
      return response.status(404).type('html').send(renderPage('/shifts', {
        formError: 'That work shift could not be found.'
      }));
    }

    return response.redirect(303, '/shifts?success=updated');
  } catch (error) {
    console.error('Failed to update work shift:', error);
    return response.status(500).type('html').send(renderPage('/shifts', {
      editingShift: { id: shiftId },
      formValues: result.shift,
      formError: 'The work shift could not be updated. Please try again.'
    }));
  }
});

app.post('/shifts/:id/delete', (request, response) => {
  const shiftId = Number(request.params.id);
  if (!Number.isSafeInteger(shiftId) || shiftId < 1) {
    return response.status(404).type('html').send(renderPage('/shifts', {
      formError: 'That work shift could not be found.'
    }));
  }

  try {
    const deleteResult = app.locals.database
      .prepare('DELETE FROM work_shifts WHERE id = ?')
      .run(shiftId);
    if (deleteResult.changes === 0) {
      return response.status(404).type('html').send(renderPage('/shifts', {
        formError: 'That work shift could not be found.'
      }));
    }

    return response.redirect(303, '/shifts?success=deleted');
  } catch (error) {
    console.error('Failed to delete work shift:', error);
    return response.status(500).type('html').send(renderPage('/shifts', {
      formError: 'The work shift could not be deleted. Please try again.'
    }));
  }
});

app.get('/school', (request, response) => {
  const subjectSuccessMessage = subjectSuccessMessages[request.query.success];
  return sendSchoolPage(response, { subjectSuccessMessage });
});

app.post('/school/subjects', (request, response) => {
  const result = validateSubject(request.body);
  if (result.error) {
    return sendSchoolPage(response, {
      formValues: request.body,
      formError: result.error
    }, 400);
  }

  try {
    app.locals.database
      .prepare('INSERT INTO subjects (name, difficulty) VALUES (?, ?)')
      .run(result.subject.name, result.subject.difficulty);
    return response.redirect(303, '/school?success=added');
  } catch (error) {
    console.error('Failed to save subject:', error);
    return sendSchoolPage(response, {
      formValues: result.subject,
      formError: 'The subject could not be saved. Please try again.'
    }, 500);
  }
});

app.get('/school/subjects/:id/edit', (request, response) => {
  const subjectId = parseId(request.params.id);
  if (!subjectId) {
    return sendSchoolPage(response, { formError: 'That subject could not be found.' }, 404);
  }

  try {
    const editingSubject = app.locals.database
      .prepare('SELECT id, name, difficulty FROM subjects WHERE id = ?')
      .get(subjectId);
    if (!editingSubject) {
      return sendSchoolPage(response, { formError: 'That subject could not be found.' }, 404);
    }

    return sendSchoolPage(response, { editingSubject });
  } catch (error) {
    console.error('Failed to find subject for editing:', error);
    return sendSchoolPage(response, {
      formError: 'The subject could not be loaded for editing. Please try again.'
    }, 500);
  }
});

app.post('/school/subjects/:id/edit', (request, response) => {
  const subjectId = parseId(request.params.id);
  if (!subjectId) {
    return sendSchoolPage(response, { formError: 'That subject could not be found.' }, 404);
  }

  let editingSubject;
  try {
    editingSubject = app.locals.database
      .prepare('SELECT id FROM subjects WHERE id = ?')
      .get(subjectId);
  } catch (error) {
    console.error('Failed to find subject for validation:', error);
    return sendSchoolPage(response, {
      editingSubject: { id: subjectId },
      formValues: request.body,
      formError: 'The subject could not be loaded for editing. Please try again.'
    }, 500);
  }

  if (!editingSubject) {
    return sendSchoolPage(response, { formError: 'That subject could not be found.' }, 404);
  }

  const result = validateSubject(request.body);
  if (result.error) {
    return sendSchoolPage(response, {
      editingSubject,
      formValues: request.body,
      formError: result.error
    }, 400);
  }

  try {
    const updateResult = app.locals.database
      .prepare('UPDATE subjects SET name = ?, difficulty = ? WHERE id = ?')
      .run(result.subject.name, result.subject.difficulty, subjectId);
    if (updateResult.changes === 0) {
      return sendSchoolPage(response, { formError: 'That subject could not be found.' }, 404);
    }

    return response.redirect(303, '/school?success=updated');
  } catch (error) {
    console.error('Failed to update subject:', error);
    return sendSchoolPage(response, {
      editingSubject: { id: subjectId },
      formValues: result.subject,
      formError: 'The subject could not be updated. Please try again.'
    }, 500);
  }
});

app.post('/school/subjects/:id/delete', (request, response) => {
  const subjectId = parseId(request.params.id);
  if (!subjectId) {
    return sendSchoolPage(response, { formError: 'That subject could not be found.' }, 404);
  }

  try {
    const deleteResult = app.locals.database
      .prepare('DELETE FROM subjects WHERE id = ?')
      .run(subjectId);
    if (deleteResult.changes === 0) {
      return sendSchoolPage(response, { formError: 'That subject could not be found.' }, 404);
    }

    return response.redirect(303, '/school?success=deleted');
  } catch (error) {
    console.error('Failed to delete subject:', error);
    return sendSchoolPage(response, {
      formError: 'The subject could not be deleted. Please try again.'
    }, 500);
  }
});

app.get('/study-planner', (request, response) => {
  const queryDate = request.query.date;
  if (queryDate === undefined) {
    return sendStudyPlannerPage(response, getLocalDateString(), {
      selectionSuccessMessage: selectionSuccessMessages[request.query.success]
    });
  }

  if (typeof queryDate !== 'string' || !isValidDate(queryDate)) {
    return sendStudyPlannerPage(response, getLocalDateString(), {
      selectionError: 'Choose a valid date in YYYY-MM-DD format.'
    }, 400);
  }

  return sendStudyPlannerPage(response, queryDate, {
    selectionSuccessMessage: selectionSuccessMessages[request.query.success]
  });
});

app.post('/study-planner/selections', (request, response) => {
  const formValues = request.body || {};
  const result = validateSubjectSelection(formValues);
  if (result.error) {
    const submittedDate = typeof formValues.study_date === 'string' && isValidDate(formValues.study_date)
      ? formValues.study_date
      : getLocalDateString();
    return sendStudyPlannerPage(response, submittedDate, { selectionError: result.error }, 400);
  }

  const { studyDate, subjectIds } = result.selection;
  try {
    const findSubject = app.locals.database.prepare('SELECT id FROM subjects WHERE id = ?');
    if (subjectIds.some((subjectId) => !findSubject.get(subjectId))) {
      return sendStudyPlannerPage(response, studyDate, {
        selectionError: 'Choose only saved subjects.'
      }, 400);
    }

    const saveSelection = app.locals.database.transaction((date, ids) => {
      app.locals.database
        .prepare('DELETE FROM daily_subject_selections WHERE study_date = ?')
        .run(date);
      const insertSelection = app.locals.database
        .prepare('INSERT INTO daily_subject_selections (study_date, subject_id) VALUES (?, ?)');
      for (const subjectId of ids) {
        insertSelection.run(date, subjectId);
      }
    });
    saveSelection(studyDate, subjectIds);

    return response.redirect(303, `/study-planner?date=${encodeURIComponent(studyDate)}&success=saved`);
  } catch (error) {
    console.error('Failed to save daily subject selection:', error);
    return sendStudyPlannerPage(response, studyDate, {
      selectionError: 'The daily subject selection could not be saved. Please try again.'
    }, 500);
  }
});

app.listen(port, () => {
  console.log(`ShiftMate is running at http://localhost:${port}`);
});
