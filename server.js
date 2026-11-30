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
    title: 'Welcome to ShiftMate',
    description: 'Plan your work shifts, school events, and study sessions in one place.'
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
    description: 'Set a daily study limit and plan sessions with your saved subjects.'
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

const studySuccessMessages = {
  limitSaved: 'Daily study limit saved successfully.',
  sessionAdded: 'Study session saved successfully.',
  sessionUpdated: 'Study session updated successfully.',
  sessionDeleted: 'Study session deleted successfully.',
  sessionCompleted: 'Study session marked as completed.',
  sessionSkipped: 'Study session marked as skipped.',
  sessionRescheduled: 'Study session rescheduled successfully.',
  recommendationsSaved: 'Accepted study recommendations saved as Planned sessions.'
};

const eventSuccessMessages = {
  added: 'School event added successfully.',
  updated: 'School event updated successfully.',
  deleted: 'School event deleted successfully.'
};

const earningsSuccessMessages = {
  wageSaved: 'Hourly wage saved successfully.'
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

function validateHourlyWage(formValues = {}) {
  const rawWage = typeof formValues.hourly_wage === 'string'
    ? formValues.hourly_wage.trim()
    : '';
  if (!/^\d+(?:\.\d+)?$/.test(rawWage)) {
    return { error: 'Enter a valid non-negative hourly wage.' };
  }

  const hourlyWage = Number(rawWage);
  if (!Number.isFinite(hourlyWage) || hourlyWage < 0) {
    return { error: 'Hourly wage must be zero or a positive number.' };
  }

  return { hourlyWage };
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

function validateDailyStudyLimit(formValues = {}) {
  const studyDate = typeof formValues.study_date === 'string' ? formValues.study_date.trim() : '';
  const rawMinutes = typeof formValues.max_minutes === 'string' ? formValues.max_minutes.trim() : '';

  if (!studyDate || !isValidDate(studyDate)) {
    return { error: 'Choose a valid date in YYYY-MM-DD format.' };
  }

  if (!/^\d+$/.test(rawMinutes) || !Number.isSafeInteger(Number(rawMinutes))) {
    return { error: 'Enter the daily study limit as a whole number of minutes.' };
  }

  return {
    dailyLimit: {
      studyDate,
      maxMinutes: Number(rawMinutes)
    }
  };
}

function validateStudySession(formValues = {}) {
  const studyDate = typeof formValues.study_date === 'string' ? formValues.study_date.trim() : '';
  const subjectValue = typeof formValues.subject_id === 'string' ? formValues.subject_id.trim() : '';
  const rawDuration = typeof formValues.duration_minutes === 'string'
    ? formValues.duration_minutes.trim()
    : '';
  const startTime = typeof formValues.start_time === 'string' ? formValues.start_time.trim() : '';

  if (!studyDate || !isValidDate(studyDate)) {
    return { error: 'Choose a valid study date in YYYY-MM-DD format.' };
  }

  if (!/^[1-9]\d*$/.test(subjectValue) || !Number.isSafeInteger(Number(subjectValue))) {
    return { error: 'Choose a saved subject for the study session.' };
  }

  if (!/^\d+$/.test(rawDuration) || !Number.isSafeInteger(Number(rawDuration))) {
    return { error: 'Enter a positive duration in 15-minute increments.' };
  }

  const durationMinutes = Number(rawDuration);
  if (durationMinutes <= 0 || durationMinutes % 15 !== 0) {
    return { error: 'Study session duration must be a positive multiple of 15 minutes.' };
  }

  if (startTime && !isValidTime(startTime)) {
    return { error: 'Enter a valid start time in 24-hour HH:MM format, or leave it blank.' };
  }

  if (startTime && timeToMinutes(startTime) + durationMinutes >= 24 * 60) {
    return { error: 'A timed study session must finish before the next day.' };
  }

  return {
    studySession: {
      studyDate,
      subjectId: Number(subjectValue),
      durationMinutes,
      startTime: startTime || null
    }
  };
}

function getDaysBetweenDates(startDate, endDate) {
  const start = Date.parse(`${startDate}T00:00:00.000Z`);
  const end = Date.parse(`${endDate}T00:00:00.000Z`);
  return Math.round((end - start) / (24 * 60 * 60 * 1000));
}

function compareRecommendationTieBreakers(first, second) {
  if (first.nearestExamDate !== second.nearestExamDate) {
    if (!first.nearestExamDate) {
      return 1;
    }
    if (!second.nearestExamDate) {
      return -1;
    }
    return first.nearestExamDate.localeCompare(second.nearestExamDate);
  }

  const difficultyOrder = { Easy: 1, Medium: 2, Difficult: 3 };
  const difficultyDifference = difficultyOrder[second.difficulty] - difficultyOrder[first.difficulty];
  if (difficultyDifference !== 0) {
    return difficultyDifference;
  }

  const nameDifference = first.name.localeCompare(second.name, undefined, { sensitivity: 'base' });
  return nameDifference || first.id - second.id;
}

function calculateStudyRecommendations(subjects, examEvents, studyDate, availableMinutes) {
  if (subjects.length === 0) {
    return { error: 'Choose and save at least one subject for this date before requesting recommendations.' };
  }

  const availableBlocks = Math.floor(availableMinutes / 15);
  if (availableBlocks < subjects.length) {
    return {
      error: 'There is not enough study time to give each selected subject one 15-minute block. Choose fewer subjects or increase the daily limit.'
    };
  }

  const nearestExamDates = new Map();
  for (const exam of examEvents) {
    const daysUntilExam = getDaysBetweenDates(studyDate, exam.date);
    if (daysUntilExam < 0) {
      continue;
    }

    const currentDate = nearestExamDates.get(exam.subject_id);
    if (!currentDate || exam.date < currentDate) {
      nearestExamDates.set(exam.subject_id, exam.date);
    }
  }

  const difficultyWeights = { Easy: 1, Medium: 2, Difficult: 3 };
  const recommendations = subjects.map((subject) => {
    const nearestExamDate = nearestExamDates.get(subject.id) || null;
    const daysUntilExam = nearestExamDate
      ? getDaysBetweenDates(studyDate, nearestExamDate)
      : null;
    const examBonus = daysUntilExam === null ? 0 : daysUntilExam <= 7 ? 2 : daysUntilExam <= 14 ? 1 : 0;

    return {
      id: subject.id,
      name: subject.name,
      difficulty: subject.difficulty,
      nearestExamDate,
      examBonus,
      weight: difficultyWeights[subject.difficulty] + examBonus,
      extraBlocks: 0,
      fractionalRemainder: 0
    };
  });
  const distributableBlocks = availableBlocks - recommendations.length;
  const totalWeight = recommendations.reduce((sum, recommendation) => sum + recommendation.weight, 0);

  for (const recommendation of recommendations) {
    const proportionalShare = distributableBlocks * recommendation.weight / totalWeight;
    recommendation.extraBlocks = Math.floor(proportionalShare);
    recommendation.fractionalRemainder = proportionalShare - recommendation.extraBlocks;
  }

  const remainingBlocks = distributableBlocks
    - recommendations.reduce((sum, recommendation) => sum + recommendation.extraBlocks, 0);
  const remainderOrder = [...recommendations].sort((first, second) => {
    const remainderDifference = second.fractionalRemainder - first.fractionalRemainder;
    return remainderDifference || compareRecommendationTieBreakers(first, second);
  });
  for (let index = 0; index < remainingBlocks; index += 1) {
    remainderOrder[index].extraBlocks += 1;
  }

  return {
    recommendations: recommendations.map(({ fractionalRemainder, extraBlocks, ...recommendation }) => ({
      ...recommendation,
      durationMinutes: (extraBlocks + 1) * 15
    })),
    availableMinutes
  };
}

function validateSchoolEvent(formValues = {}) {
  const title = typeof formValues.title === 'string' ? formValues.title.trim() : '';
  const type = typeof formValues.type === 'string' ? formValues.type : '';
  const date = typeof formValues.date === 'string' ? formValues.date.trim() : '';
  const startTimeField = type === 'exam' ? formValues.exam_start_time : formValues.start_time;
  const endTimeField = type === 'exam' ? formValues.exam_end_time : formValues.end_time;
  const startTime = typeof startTimeField === 'string' ? startTimeField.trim() : '';
  const endTime = typeof endTimeField === 'string' ? endTimeField.trim() : '';
  const dueTime = typeof formValues.due_time === 'string' ? formValues.due_time.trim() : '';
  const subjectValue = formValues.subject_id === undefined || formValues.subject_id === null
    ? ''
    : formValues.subject_id;

  if (!['class', 'exam', 'assignment'].includes(type)) {
    return { error: 'Choose Class, Exam, or Assignment as the event type.' };
  }

  if (!title) {
    return { error: 'Event title is required.' };
  }

  if (!date || !isValidDate(date)) {
    return { error: 'Enter a valid date in YYYY-MM-DD format.' };
  }

  if (typeof subjectValue !== 'string') {
    return { error: 'Choose a saved subject or leave the subject blank.' };
  }

  const subjectIdText = subjectValue.trim();
  if (subjectIdText && !/^[1-9]\d*$/.test(subjectIdText)) {
    return { error: 'Choose a saved subject or leave the subject blank.' };
  }

  const subjectId = subjectIdText ? Number(subjectIdText) : null;
  if (subjectId !== null && !Number.isSafeInteger(subjectId)) {
    return { error: 'Choose a saved subject or leave the subject blank.' };
  }

  if (type === 'class') {
    if (!startTime || !endTime) {
      return { error: 'Classes require both a start time and an end time.' };
    }

    if (!isValidTime(startTime) || !isValidTime(endTime)) {
      return { error: 'Enter valid times in 24-hour HH:MM format.' };
    }

    if (timeToMinutes(endTime) <= timeToMinutes(startTime)) {
      return { error: 'The end time must be later than the start time.' };
    }
  }

  if (type === 'exam') {
    if (Boolean(startTime) !== Boolean(endTime)) {
      return { error: 'For exams, enter both times or leave both blank.' };
    }

    if (startTime && (!isValidTime(startTime) || !isValidTime(endTime))) {
      return { error: 'Enter valid times in 24-hour HH:MM format.' };
    }

    if (startTime && timeToMinutes(endTime) <= timeToMinutes(startTime)) {
      return { error: 'The exam end time must be later than its start time.' };
    }
  }

  if (type === 'assignment' && dueTime && !isValidTime(dueTime)) {
    return { error: 'Enter a valid due time in 24-hour HH:MM format.' };
  }

  return {
    schoolEvent: {
      subject_id: subjectId,
      title,
      type,
      date,
      start_time: type === 'class' || type === 'exam' ? startTime || null : null,
      end_time: type === 'class' || type === 'exam' ? endTime || null : null,
      due_time: type === 'assignment' ? dueTime || null : null
    }
  };
}

function getLocalDateString(date = new Date()) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function dateFromLocalString(dateString) {
  const [year, month, day] = dateString.split('-').map(Number);
  const date = new Date(0);
  date.setFullYear(year, month - 1, day);
  date.setHours(0, 0, 0, 0);
  return date;
}

function addDaysToLocalDate(dateString, days) {
  const date = dateFromLocalString(dateString);
  date.setDate(date.getDate() + days);
  return getLocalDateString(date);
}

function getMondayDate(date) {
  const monday = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  const daysSinceMonday = (monday.getDay() + 6) % 7;
  monday.setDate(monday.getDate() - daysSinceMonday);
  return getLocalDateString(monday);
}

function getWeekDates(weekStart) {
  return Array.from({ length: 7 }, (_, index) => addDaysToLocalDate(weekStart, index));
}

function formatLocalDate(dateString, options) {
  return dateFromLocalString(dateString).toLocaleDateString(undefined, options);
}

function formatSessionEndTime(startTime, durationMinutes) {
  const endMinutes = timeToMinutes(startTime) + durationMinutes;
  const hours = String(Math.floor(endMinutes / 60)).padStart(2, '0');
  const minutes = String(endMinutes % 60).padStart(2, '0');
  return `${hours}:${minutes}`;
}

function getDateOrdinal(dateString) {
  const [year, month, day] = dateString.split('-').map(Number);
  return Math.floor(Date.UTC(year, month - 1, day) / (24 * 60 * 60 * 1000));
}

function formatAbsoluteMinute(absoluteMinute) {
  const dayOffset = Math.floor(absoluteMinute / (24 * 60));
  const minuteOfDay = absoluteMinute - dayOffset * 24 * 60;
  const date = new Date(dayOffset * 24 * 60 * 60 * 1000);
  const dateString = date.toISOString().slice(0, 10);
  const hours = String(Math.floor(minuteOfDay / 60)).padStart(2, '0');
  const minutes = String(minuteOfDay % 60).padStart(2, '0');
  return `${dateString} ${hours}:${minutes}`;
}

function findScheduleConflicts(timedActivities) {
  const conflicts = [];
  for (let firstIndex = 0; firstIndex < timedActivities.length; firstIndex += 1) {
    const first = timedActivities[firstIndex];
    for (let secondIndex = firstIndex + 1; secondIndex < timedActivities.length; secondIndex += 1) {
      const second = timedActivities[secondIndex];
      if (first.startMinute >= second.endMinute || second.startMinute >= first.endMinute) {
        continue;
      }

      if (!first.inWeek && !second.inWeek) {
        continue;
      }

      const overlapStart = Math.max(first.startMinute, second.startMinute);
      const overlapEnd = Math.min(first.endMinute, second.endMinute);
      conflicts.push({
        first,
        second,
        overlapStart,
        overlapEnd,
        overlapText: `${formatAbsoluteMinute(overlapStart)} to ${formatAbsoluteMinute(overlapEnd)}`
      });
    }
  }

  return conflicts.sort((first, second) => first.overlapStart - second.overlapStart
    || first.first.title.localeCompare(second.first.title, undefined, { sensitivity: 'base' })
    || first.second.title.localeCompare(second.second.title, undefined, { sensitivity: 'base' }));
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

function renderSchoolEventForm(editingEvent, formValues, subjects, errorMessage) {
  const isEditing = Boolean(editingEvent);
  const values = formValues || editingEvent || {};
  const type = ['class', 'exam', 'assignment'].includes(values.type) ? values.type : 'class';
  const action = isEditing ? `/school/events/${editingEvent.id}/edit` : '/school/events';
  const examStartTime = values.exam_start_time === undefined ? values.start_time : values.exam_start_time;
  const examEndTime = values.exam_end_time === undefined ? values.end_time : values.exam_end_time;
  const subjectOptions = subjects.map((subject) => {
    const selected = String(values.subject_id || '') === String(subject.id) ? ' selected' : '';
    return `<option value="${subject.id}"${selected}>${escapeHtml(subject.name)}</option>`;
  }).join('');

  return `
        <section class="event-section" aria-labelledby="event-form-title">
          <h2 id="event-form-title">${isEditing ? 'Edit school event' : 'Add a school event'}</h2>
          ${errorMessage ? `<p class="notice notice-error" role="alert">${escapeHtml(errorMessage)}</p>` : ''}
          <form class="event-form" method="post" action="${action}">
            <label>
              Event type
              <select id="event-type" name="type" required>
                <option value="class"${type === 'class' ? ' selected' : ''}>Class</option>
                <option value="exam"${type === 'exam' ? ' selected' : ''}>Exam</option>
                <option value="assignment"${type === 'assignment' ? ' selected' : ''}>Assignment</option>
              </select>
            </label>
            <label>
              Event title
              <input name="title" type="text" required value="${escapeHtml(values.title || '')}">
            </label>
            <label>
              <span id="event-date-label">Date</span>
              <input name="date" type="date" required value="${escapeHtml(values.date || '')}">
            </label>
            <label>
              Related subject <span class="optional-label">(optional)</span>
              <select name="subject_id">
                <option value="">No related subject</option>
                ${subjectOptions}
              </select>
            </label>
            <fieldset class="event-fields" data-event-fields="class"${type === 'class' ? '' : ' hidden'}>
              <legend>Class time</legend>
              <label>
                Start time
                <input name="start_time" type="time" step="60" required data-required="true" value="${escapeHtml(values.start_time || '')}">
              </label>
              <label>
                End time
                <input name="end_time" type="time" step="60" required data-required="true" value="${escapeHtml(values.end_time || '')}">
              </label>
            </fieldset>
            <fieldset class="event-fields" data-event-fields="exam"${type === 'exam' ? '' : ' hidden'}>
              <legend>Exam time <span class="optional-label">(optional, enter both or neither)</span></legend>
              <label>
                Start time
                <input name="exam_start_time" type="time" step="60" data-required="false" value="${escapeHtml(examStartTime || '')}">
              </label>
              <label>
                End time
                <input name="exam_end_time" type="time" step="60" data-required="false" value="${escapeHtml(examEndTime || '')}">
              </label>
            </fieldset>
            <fieldset class="event-fields" data-event-fields="assignment"${type === 'assignment' ? '' : ' hidden'}>
              <legend>Assignment due time</legend>
              <label>
                Due time <span class="optional-label">(optional)</span>
                <input name="due_time" type="time" step="60" data-required="false" value="${escapeHtml(values.due_time || '')}">
              </label>
            </fieldset>
            <div class="form-actions">
              <button class="button button-primary" type="submit">${isEditing ? 'Save changes' : 'Add event'}</button>
              ${isEditing ? '<a class="button button-secondary" href="/school">Cancel</a>' : ''}
            </div>
          </form>
        </section>`;
}

function renderSchoolEventList(events) {
  if (events.length === 0) {
    return '<p class="empty-state">No school events saved yet. Add one using the form above.</p>';
  }

  const eventItems = events.map((schoolEvent) => {
    const eventType = {
      class: 'Class',
      exam: 'Exam',
      assignment: 'Assignment'
    }[schoolEvent.type];
    const dateLabel = schoolEvent.type === 'assignment' ? 'Deadline' : 'Date';
    let timeDetails = '';
    if (schoolEvent.type === 'class') {
      timeDetails = `<p><strong>Time:</strong> ${escapeHtml(schoolEvent.start_time)}–${escapeHtml(schoolEvent.end_time)}</p>`;
    } else if (schoolEvent.type === 'exam') {
      const examTime = schoolEvent.start_time && schoolEvent.end_time
        ? `${escapeHtml(schoolEvent.start_time)}–${escapeHtml(schoolEvent.end_time)}`
        : 'Time not set';
      timeDetails = `<p><strong>Time:</strong> ${examTime}</p>`;
    } else {
      timeDetails = `<p><strong>Due time:</strong> ${schoolEvent.due_time ? escapeHtml(schoolEvent.due_time) : 'Not set'}</p>`;
    }

    return `
          <li class="school-event-item">
            <div class="event-details">
              <h3>${escapeHtml(schoolEvent.title)}</h3>
              <p><strong>Type:</strong> ${eventType}</p>
              <p><strong>${dateLabel}:</strong> ${escapeHtml(schoolEvent.date)}</p>
              ${timeDetails}
              <p><strong>Subject:</strong> ${schoolEvent.subject_name ? escapeHtml(schoolEvent.subject_name) : 'None'}</p>
            </div>
            <div class="event-actions">
              <a class="button button-secondary" href="/school/events/${schoolEvent.id}/edit">Edit</a>
              <form method="post" action="/school/events/${schoolEvent.id}/delete" onsubmit="return confirm('Delete this school event?');">
                <button class="button button-danger" type="submit">Delete</button>
              </form>
            </div>
          </li>`;
  }).join('');

  return `<ul class="school-event-list">${eventItems}</ul>`;
}

function renderStudySessionForm(editingSession, formValues, subjects, errorMessage, studyDate) {
  const isEditing = Boolean(editingSession);
  const values = formValues || editingSession || {};
  const sessionDate = values.study_date || studyDate;
  const action = isEditing
    ? `/study-planner/sessions/${editingSession.id}/edit`
    : '/study-planner/sessions';
  const durationValue = values.duration_minutes === undefined ? '' : values.duration_minutes;
  const subjectOptions = subjects.map((subject) => {
    const selected = String(values.subject_id || '') === String(subject.id) ? ' selected' : '';
    return `<option value="${subject.id}"${selected}>${escapeHtml(subject.name)}</option>`;
  }).join('');

  return `
        <section class="study-section" aria-labelledby="study-session-form-title">
          <h2 id="study-session-form-title">${isEditing ? 'Edit or reschedule study session' : 'Add a study session'}</h2>
          ${errorMessage ? `<p class="notice notice-error" role="alert">${escapeHtml(errorMessage)}</p>` : ''}
          ${isEditing
            ? `<p class="section-description">${escapeHtml(editingSession.subject_name)} - current date: ${escapeHtml(editingSession.study_date)}</p>`
            : ''}
          ${subjects.length === 0
            ? '<p class="empty-state">Add subjects on the <a href="/school">School page</a> before creating study sessions.</p>'
            : `
          <form class="study-form" method="post" action="${action}">
            ${isEditing
              ? `<label>
                  Study date
                  <input name="study_date" type="date" required value="${escapeHtml(sessionDate)}">
                </label>`
              : `<input type="hidden" name="study_date" value="${escapeHtml(sessionDate)}">`}
            ${isEditing
              ? `<input type="hidden" name="subject_id" value="${escapeHtml(values.subject_id || '')}">`
              : `<label>
                  Subject
                  <select name="subject_id" required>
                    <option value="">Choose a saved subject</option>
                    ${subjectOptions}
                  </select>
                </label>`}
            <label>
              Duration (minutes)
              <input name="duration_minutes" type="number" min="15" step="15" required value="${escapeHtml(durationValue)}">
            </label>
            <label>
              Start time <span class="optional-label">(optional)</span>
              <input name="start_time" type="time" step="60" value="${escapeHtml(values.start_time || '')}">
            </label>
            <div class="form-actions">
              <button class="button button-primary" type="submit">${isEditing ? 'Save changes' : 'Add session'}</button>
              ${isEditing ? `<a class="button button-secondary" href="/study-planner?date=${encodeURIComponent(editingSession.study_date)}">Cancel</a>` : ''}
            </div>
          </form>`}
        </section>`;
}

function renderStudySessionList(sessions) {
  if (sessions.length === 0) {
    return '<p class="empty-state">No study sessions saved for this date yet.</p>';
  }

  const items = sessions.map((session) => `
          <li class="study-session-item">
            <div class="study-session-details">
              <h3>${escapeHtml(session.subject_name)}</h3>
              <p><strong>Duration:</strong> ${escapeHtml(session.duration_minutes)} minutes</p>
              <p><strong>Start time:</strong> ${session.start_time ? escapeHtml(session.start_time) : 'Not set'}</p>
              <p><strong>Status:</strong> ${escapeHtml(session.status)}</p>
            </div>
            <div class="study-session-actions">
              ${session.status === 'Planned'
                ? `<form method="post" action="/study-planner/sessions/${session.id}/status">
                    <input type="hidden" name="status" value="Completed">
                    <button class="button button-primary" type="submit">Mark completed</button>
                  </form>
                  <form method="post" action="/study-planner/sessions/${session.id}/status">
                    <input type="hidden" name="status" value="Skipped">
                    <button class="button button-secondary" type="submit">Mark skipped</button>
                  </form>`
                : ''}
              ${session.status === 'Planned' || session.status === 'Skipped'
                ? `<a class="button button-secondary" href="/study-planner/sessions/${session.id}/edit">${session.status === 'Skipped' ? 'Reschedule' : 'Edit / reschedule'}</a>`
                : ''}
              ${session.status === 'Planned'
                ? `<form method="post" action="/study-planner/sessions/${session.id}/delete" onsubmit="return confirm('Delete this planned study session?');">
                    <button class="button button-danger" type="submit">Delete</button>
                  </form>`
                : ''}
            </div>
          </li>`).join('');

  return `<ul class="study-session-list">${items}</ul>`;
}

function renderStudyRecommendations(options, studyDate) {
  const recommendations = options.recommendations || [];
  const generateForm = `
          <form class="recommendation-generate-form" method="post" action="/study-planner/recommendations">
            <input type="hidden" name="study_date" value="${escapeHtml(studyDate)}">
            <button class="button button-primary" type="submit">Get recommendations</button>
          </form>`;

  if (recommendations.length === 0) {
    return `
        <section class="study-section study-workflow-step" data-step="4" aria-labelledby="recommendations-title">
          <p class="workflow-step-label">Step 4</p>
          <h2 id="recommendations-title">Study recommendations</h2>
          <p class="section-description">Get a suggested study-time split for the subjects saved for this date. Recommendations are not saved as sessions until you choose to save them.</p>
          ${options.recommendationError ? `<p class="notice notice-error" role="alert">${escapeHtml(options.recommendationError)}</p>` : ''}
          ${generateForm}
        </section>`;
  }

  const acceptedIds = new Set((options.acceptedRecommendationIds || recommendations.map((item) => item.id)).map(String));
  const durationValues = options.recommendationDurations || {};
  const recommendationRows = recommendations.map((recommendation) => {
    const duration = durationValues[recommendation.id] === undefined
      ? recommendation.durationMinutes
      : durationValues[recommendation.id];
    return `
                <li class="recommendation-item">
                  <label class="recommendation-accept">
                    <input type="checkbox" name="accepted_subject_ids" value="${recommendation.id}"${acceptedIds.has(String(recommendation.id)) ? ' checked' : ''}>
                    <span><strong>${escapeHtml(recommendation.name)}</strong> <span class="difficulty-hint">(${escapeHtml(recommendation.difficulty)})</span></span>
                  </label>
                  <label>
                    Minutes
                    <input name="duration_${recommendation.id}" type="number" value="${escapeHtml(duration)}">
                  </label>
                  <p class="recommendation-exam">${recommendation.nearestExamDate
                    ? `Next exam: ${escapeHtml(recommendation.nearestExamDate)}`
                    : 'No upcoming exam for this subject'}</p>
                </li>`;
  }).join('');

  return `
        <section class="study-section study-workflow-step" data-step="4" aria-labelledby="recommendations-title">
          <p class="workflow-step-label">Step 4</p>
          <h2 id="recommendations-title">Study recommendations</h2>
          ${options.recommendationError ? `<p class="notice notice-error" role="alert">${escapeHtml(options.recommendationError)}</p>` : ''}
          <p class="section-description">Available time: ${escapeHtml(options.recommendationAvailableMinutes)} minutes. Edit the minutes or uncheck subjects you do not want to save. No session is created until you submit the save form.</p>
          ${generateForm}
          <form class="recommendation-save-form" method="post" action="/study-planner/recommendations/save">
            <input type="hidden" name="study_date" value="${escapeHtml(studyDate)}">
            <ul class="recommendation-list">${recommendationRows}</ul>
            <div class="form-actions">
              <button class="button button-primary" type="submit">Save accepted sessions</button>
              <a class="button button-secondary" href="/study-planner?date=${encodeURIComponent(studyDate)}">Ignore recommendations</a>
            </div>
          </form>
        </section>`;
}

function renderStudySelection(options) {
  const subjects = options.subjects || [];
  const studyDate = options.studyDate || getLocalDateString();
  const selectedIds = new Set((options.selectedSubjectIds || []).map(String));
  const dailyLimit = options.dailyLimit || null;
  const activeMinutes = options.activeStudyMinutes || 0;
  const remainingMinutes = dailyLimit ? dailyLimit.max_minutes - activeMinutes : null;
  const limitInputValue = options.dailyLimitValues && options.dailyLimitValues.max_minutes !== undefined
    ? options.dailyLimitValues.max_minutes
    : dailyLimit
      ? dailyLimit.max_minutes
      : '';
  const choices = subjects.map((subject) => `
                <li>
                  <label>
                    <input type="checkbox" name="subject_ids" value="${subject.id}"${selectedIds.has(String(subject.id)) ? ' checked' : ''}>
                    <span>${escapeHtml(subject.name)} <span class="difficulty-hint">(${escapeHtml(subject.difficulty)})</span></span>
                  </label>
                </li>`).join('');
  const subjectSelectionSection = `
        <section class="selection-section study-workflow-step" data-step="2" aria-labelledby="selection-title">
          <p class="workflow-step-label">Step 2</p>
          <h2 id="selection-title">Choose subjects for a day</h2>
          <p class="section-description">Save subjects you may want to focus on. This selection does not create study sessions.</p>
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

  return `
        <section class="study-date-section study-workflow-step" data-step="1" aria-labelledby="study-date-title">
          <p class="workflow-step-label">Step 1</p>
          <h2 id="study-date-title">Choose a study date</h2>
          <p class="section-description">Choose the date you want to plan or review.</p>
          <form class="study-date-form" method="get" action="/study-planner">
            <label>
              Study date
              <input name="date" type="date" required value="${escapeHtml(studyDate)}">
            </label>
            <div class="form-actions">
              <button class="button button-secondary" type="submit">View date</button>
            </div>
          </form>
        </section>
        ${options.studySuccessMessage ? `<p class="notice notice-success" role="status">${escapeHtml(options.studySuccessMessage)}</p>` : ''}
        ${subjectSelectionSection}
        <section class="study-section study-workflow-step" data-step="3" aria-labelledby="daily-limit-title">
          <p class="workflow-step-label">Step 3</p>
          <h2 id="daily-limit-title">Daily study limit</h2>
          <p class="section-description">Set the maximum study time you want to plan for this date.</p>
          ${options.dailyLimitError ? `<p class="notice notice-error" role="alert">${escapeHtml(options.dailyLimitError)}</p>` : ''}
          <p class="section-description">${dailyLimit
            ? `Saved limit for ${escapeHtml(studyDate)}: ${escapeHtml(dailyLimit.max_minutes)} minutes.`
            : 'No daily study limit has been saved for this date yet.'}</p>
          <form class="study-limit-form" method="post" action="/study-planner/limits">
            <input type="hidden" name="study_date" value="${escapeHtml(studyDate)}">
            <label>
              Maximum study duration (minutes)
              <input name="max_minutes" type="number" min="0" step="1" required value="${escapeHtml(limitInputValue)}">
            </label>
            <div class="form-actions">
              <button class="button button-primary" type="submit">Save daily limit</button>
            </div>
          </form>
        </section>
        ${renderStudyRecommendations(options, studyDate)}
        <section class="study-session-stage study-workflow-step" data-step="5" aria-labelledby="study-sessions-title">
          <p class="workflow-step-label">Step 5</p>
          <section class="study-section" aria-labelledby="study-sessions-title">
            <h2 id="study-sessions-title">Study sessions for ${escapeHtml(studyDate)}</h2>
            <p class="section-description">Review session status, edit or reschedule sessions, and remove planned sessions.</p>
            ${options.sessionError ? `<p class="notice notice-error" role="alert">${escapeHtml(options.sessionError)}</p>` : ''}
            <div class="study-totals" aria-live="polite">
              <p><strong>Active study duration:</strong> ${activeMinutes} minutes</p>
              <p><strong>Remaining today:</strong> ${remainingMinutes === null ? 'Set a daily limit first' : `${Math.max(0, remainingMinutes)} minutes`}</p>
            </div>
            ${options.sessionsAvailable === false
              ? '<p class="empty-state">Study sessions could not be loaded. Please try again.</p>'
              : renderStudySessionList(options.studySessions || [])}
          </section>
          ${renderStudySessionForm(options.editingSession, options.sessionFormValues, subjects, options.sessionFormError, studyDate)}
        </section>
        `;
}

function renderScheduleActivity(activity) {
  const extraDetails = [
    activity.detail ? `<p>${escapeHtml(activity.detail)}</p>` : '',
    activity.status ? `<p><strong>Status:</strong> ${escapeHtml(activity.status)}</p>` : ''
  ].join('');

  return `
            <li class="schedule-activity schedule-activity-${activity.category}">
              <article>
                <div class="schedule-activity-heading">
                  <span class="schedule-category">${escapeHtml(activity.categoryLabel)}</span>
                  <h3>${escapeHtml(activity.title)}</h3>
                </div>
                <p><strong>Type:</strong> ${escapeHtml(activity.type)}</p>
                <p><strong>Time:</strong> ${escapeHtml(activity.timeText)}</p>
                ${extraDetails}
              </article>
            </li>`;
}

function renderScheduleConflicts(conflicts) {
  if (conflicts.length === 0) {
    return '';
  }

  const formatActivity = (activity) => {
    const timeRange = activity.date === activity.endDate
      ? `${activity.date} ${activity.startTime}–${activity.endTime}`
      : `${activity.date} ${activity.startTime}–${activity.endDate} ${activity.endTime}`;
    return `${activity.title} (${activity.type}, ${timeRange})`;
  };
  const items = conflicts.map((conflict) => `
            <li class="schedule-conflict-item">
              <p><strong>${escapeHtml(formatActivity(conflict.first))}</strong> overlaps <strong>${escapeHtml(formatActivity(conflict.second))}</strong>.</p>
              <p><strong>Overlapping time:</strong> ${escapeHtml(conflict.overlapText)}</p>
            </li>`).join('');

  return `
          <section class="schedule-conflicts" aria-labelledby="schedule-conflicts-title">
            <h2 id="schedule-conflicts-title">Conflict warnings</h2>
            <ul class="schedule-conflict-list">${items}</ul>
          </section>`;
}

function renderSkippedSessionReminders(reminders) {
  const reminderItems = reminders.map((reminder) => `
            <li class="schedule-reminder-item">
              <p><strong>Reminder:</strong> You skipped ${escapeHtml(reminder.subject_name)} on ${escapeHtml(reminder.study_date)} (${escapeHtml(reminder.duration_minutes)} minutes).</p>
              <a class="button button-secondary" href="/study-planner?date=${encodeURIComponent(reminder.study_date)}">Reschedule in Study Planner</a>
            </li>`).join('');

  return `
          <section class="schedule-reminders" aria-labelledby="schedule-reminders-title">
            <h2 id="schedule-reminders-title">Skipped study sessions from yesterday</h2>
            ${reminders.length === 0
              ? '<p class="empty-state">No study sessions were skipped yesterday.</p>'
              : `<ul class="schedule-reminder-list">${reminderItems}</ul>`}
          </section>`;
}

function renderWeeklySchedule(options) {
  const weekDates = options.weekDates || [];
  const activitiesByDate = options.activitiesByDate || {};
  const weekHasActivities = weekDates.some((date) => (activitiesByDate[date] || []).length > 0);
  const todayDate = getLocalDateString();
  const previousWeek = addDaysToLocalDate(options.weekStart, -7);
  const nextWeek = addDaysToLocalDate(options.weekStart, 7);
  const todayWeek = getMondayDate(dateFromLocalString(todayDate));
  const weekRange = weekDates.length === 7
    ? `${formatLocalDate(weekDates[0], { month: 'long', day: 'numeric', year: 'numeric' })} – ${formatLocalDate(weekDates[6], { month: 'long', day: 'numeric', year: 'numeric' })}`
    : '';
  const daySections = weekDates.map((date) => {
    const activities = activitiesByDate[date] || [];
    const todayLabel = date === todayDate ? '<span class="today-label">Today</span>' : '';
    const activityItems = options.scheduleAvailable === false
      ? '<li class="empty-state schedule-day-empty">Activities could not be loaded.</li>'
      : activities.length === 0
        ? '<li class="empty-state schedule-day-empty">No activities scheduled for this day.</li>'
        : activities.map(renderScheduleActivity).join('');

    return `
          <section class="schedule-day${date === todayDate ? ' schedule-day-today' : ''}" aria-labelledby="schedule-day-${date}">
            <header class="schedule-day-header">
              <h2 id="schedule-day-${date}">${escapeHtml(formatLocalDate(date, { weekday: 'long', month: 'long', day: 'numeric' }))}</h2>
              ${todayLabel}
            </header>
            <ul class="schedule-activity-list">${activityItems}</ul>
          </section>`;
  }).join('');

  return `
        <section class="weekly-schedule" aria-labelledby="schedule-title">
          <h2 class="schedule-title" id="schedule-title">Week of ${escapeHtml(weekRange)}</h2>
          ${options.scheduleError ? `<p class="notice notice-error" role="alert">${escapeHtml(options.scheduleError)}</p>` : ''}
          <nav class="week-navigation" aria-label="Weekly schedule navigation">
            <a class="button button-secondary" href="/schedule?week=${encodeURIComponent(previousWeek)}">Previous Week</a>
            <a class="button button-secondary" href="/schedule?week=${encodeURIComponent(todayWeek)}">Today</a>
            <a class="button button-secondary" href="/schedule?week=${encodeURIComponent(nextWeek)}">Next Week</a>
          </nav>
          ${options.scheduleAvailable === false ? '' : renderSkippedSessionReminders(options.skippedSessionReminders || [])}
          ${options.scheduleAvailable === false ? '' : renderScheduleConflicts(options.conflicts || [])}
          ${options.scheduleAvailable === false || weekHasActivities ? '' : '<p class="empty-state week-empty-state">No activities scheduled this week. Add work shifts, school events, or study sessions to see them here.</p>'}
          <div class="schedule-day-list">${daySections}</div>
        </section>`;
}

function formatIskAmount(amount) {
  return `${new Intl.NumberFormat(undefined, { maximumFractionDigits: 2 }).format(amount)} ISK`;
}

function renderEarnings(options) {
  const weekDates = options.weekDates || [];
  const weekRange = weekDates.length === 7
    ? `${formatLocalDate(weekDates[0], { month: 'long', day: 'numeric', year: 'numeric' })} – ${formatLocalDate(weekDates[6], { month: 'long', day: 'numeric', year: 'numeric' })}`
    : '';
  const previousWeek = addDaysToLocalDate(options.weekStart, -7);
  const nextWeek = addDaysToLocalDate(options.weekStart, 7);
  const todayWeek = getMondayDate(dateFromLocalString(getLocalDateString()));
  const wageValue = options.hourlyWageValues && options.hourlyWageValues.hourly_wage !== undefined
    ? options.hourlyWageValues.hourly_wage
    : options.hourlyWage === null
      ? ''
      : options.hourlyWage;
  const grossEarnings = options.hourlyWage === null
    ? null
    : options.totalShiftMinutes / 60 * options.hourlyWage;

  return `
        <section class="earnings-section" aria-labelledby="earnings-title">
          <h2 class="earnings-period" id="earnings-title">Week of ${escapeHtml(weekRange)}</h2>
          ${options.earningsError ? `<p class="notice notice-error" role="alert">${escapeHtml(options.earningsError)}</p>` : ''}
          ${options.successMessage ? `<p class="notice notice-success" role="status">${escapeHtml(options.successMessage)}</p>` : ''}
          <nav class="week-navigation" aria-label="Earnings week navigation">
            <a class="button button-secondary" href="/earnings?week=${encodeURIComponent(previousWeek)}">Previous Week</a>
            <a class="button button-secondary" href="/earnings?week=${encodeURIComponent(todayWeek)}">Today</a>
            <a class="button button-secondary" href="/earnings?week=${encodeURIComponent(nextWeek)}">Next Week</a>
          </nav>
          <form class="earnings-date-form" method="get" action="/earnings">
            <label>
              Select a date in the week
              <input name="week" type="date" required value="${escapeHtml(options.weekStart)}">
            </label>
            <button class="button button-secondary" type="submit">View week</button>
          </form>
          <form class="earnings-wage-form" method="post" action="/earnings/wage">
            <input type="hidden" name="week" value="${escapeHtml(options.weekStart)}">
            <label>
              Hourly wage (ISK per hour)
              <input name="hourly_wage" type="number" min="0" step="any" required value="${escapeHtml(wageValue)}">
            </label>
            <button class="button button-primary" type="submit">Save hourly wage</button>
          </form>
          <section class="earnings-summary" aria-label="Weekly earnings summary">
            <article class="earnings-summary-item">
              <h3>Hourly wage</h3>
              <p>${options.hourlyWage === null ? 'No hourly wage saved' : `${formatIskAmount(options.hourlyWage)} per hour`}</p>
            </article>
            <article class="earnings-summary-item">
              <h3>Total working hours</h3>
              <p>${escapeHtml(formatShiftDuration(options.totalShiftMinutes))}</p>
            </article>
            <article class="earnings-summary-item">
              <h3>Estimated gross earnings</h3>
              <p>${grossEarnings === null ? 'Save an hourly wage to calculate earnings' : formatIskAmount(grossEarnings)}</p>
            </article>
          </section>
          ${options.shiftsAvailable === false
            ? '<p class="empty-state">Work shifts could not be loaded.</p>'
            : options.shiftCount === 0
              ? '<p class="empty-state">No work shifts are saved for this week. Add work shifts to see weekly hours and estimated earnings.</p>'
              : '<p class="earnings-note">Gross earnings are estimates before taxes and exclude breaks, premiums, and deductions.</p>'}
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
        <div class="school-layout">
          <section class="school-column" aria-labelledby="school-subjects-title">
            <h2 id="school-subjects-title">Subjects</h2>
            <p class="section-description">Add subjects and keep their difficulty levels up to date.</p>
            ${options.subjectSuccessMessage ? `<p class="notice notice-success" role="status">${escapeHtml(options.subjectSuccessMessage)}</p>` : ''}
            ${renderSubjectForm(options.editingSubject, options.formValues, options.formError)}
            <section class="subject-section" aria-labelledby="saved-subjects-title">
              <h2 id="saved-subjects-title">Saved subjects</h2>
              ${options.subjectsAvailable === false
                ? '<p class="empty-state">Saved subjects are unavailable right now.</p>'
                : renderSubjectList(options.subjects || [])}
            </section>
          </section>
          <section class="school-column" aria-labelledby="school-events-title">
            <h2 id="school-events-title">School events</h2>
            <p class="section-description">Manage classes, exams, and assignment deadlines.</p>
            ${options.eventSuccessMessage ? `<p class="notice notice-success" role="status">${escapeHtml(options.eventSuccessMessage)}</p>` : ''}
            ${renderSchoolEventForm(options.editingEvent, options.eventFormValues, options.subjects || [], options.eventFormError)}
            <section class="event-section" aria-labelledby="saved-events-title">
              <h2 id="saved-events-title">Saved school events</h2>
              ${options.eventsAvailable === false
                ? '<p class="empty-state">Saved school events are unavailable right now.</p>'
                : renderSchoolEventList(options.schoolEvents || [])}
            </section>
          </section>
        </div>`
    : '';
  const homeContent = currentPath === '/'
    ? `
        <nav class="home-navigation" aria-label="ShiftMate sections">
          <a class="home-navigation-card" href="/schedule">
            <h2>Weekly Schedule</h2>
            <p>See work, school, and study plans together for the week.</p>
          </a>
          <a class="home-navigation-card" href="/shifts">
            <h2>Work Shifts</h2>
            <p>Add shifts and review your saved work hours.</p>
          </a>
          <a class="home-navigation-card" href="/school">
            <h2>School</h2>
            <p>Organize subjects, classes, exams, and assignments.</p>
          </a>
          <a class="home-navigation-card" href="/study-planner">
            <h2>Study Planner</h2>
            <p>Choose subjects, set study limits, and manage sessions.</p>
          </a>
          <a class="home-navigation-card" href="/earnings">
            <h2>Earnings</h2>
            <p>Review weekly work hours and estimated gross earnings.</p>
          </a>
        </nav>`
    : '';
  const studyPlannerContent = currentPath === '/study-planner'
    ? renderStudySelection(options)
    : '';
  const scheduleContent = currentPath === '/schedule'
    ? renderWeeklySchedule(options)
    : '';
  const earningsContent = currentPath === '/earnings'
    ? renderEarnings(options)
    : '';
  const schoolEventScript = currentPath === '/school'
    ? '<script src="/school-events.js" defer></script>'
    : '';

  return `<!DOCTYPE html>
<html lang="en">
  <head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <title>${page.title} | ShiftMate</title>
    <link rel="stylesheet" href="/styles.css">
    ${schoolEventScript}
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
        ${homeContent}
        ${shiftContent}
        ${schoolContent}
        ${scheduleContent}
        ${studyPlannerContent}
        ${earningsContent}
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
    const schoolEvents = app.locals.database
      .prepare(`
        SELECT school_events.id, school_events.subject_id, school_events.title, school_events.type,
          school_events.date, school_events.start_time, school_events.end_time, school_events.due_time,
          subjects.name AS subject_name
        FROM school_events
        LEFT JOIN subjects ON school_events.subject_id = subjects.id
        ORDER BY school_events.date ASC, school_events.id ASC
      `)
      .all();
    return response.status(status).type('html').send(renderPage('/school', { ...options, subjects, schoolEvents }));
  } catch (error) {
    console.error('Failed to load school information:', error);
    return response.status(500).type('html').send(renderPage('/school', {
      ...options,
      subjectsAvailable: false,
      eventsAvailable: false,
      formError: 'School information could not be loaded. Please try again.',
      eventFormError: 'School information could not be loaded. Please try again.'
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
    const dailyLimit = app.locals.database
      .prepare('SELECT study_date, max_minutes FROM daily_study_limits WHERE study_date = ?')
      .get(studyDate) || null;
    const studySessions = app.locals.database
      .prepare(`
        SELECT study_sessions.id, study_sessions.subject_id, study_sessions.study_date,
          study_sessions.duration_minutes, study_sessions.start_time, study_sessions.status,
          subjects.name AS subject_name
        FROM study_sessions
        JOIN subjects ON study_sessions.subject_id = subjects.id
        WHERE study_sessions.study_date = ?
        ORDER BY study_sessions.start_time IS NULL, study_sessions.start_time, study_sessions.id
      `)
      .all(studyDate);
    const activeStudyMinutes = app.locals.database
      .prepare(`
        SELECT COALESCE(SUM(duration_minutes), 0) AS total_minutes
        FROM study_sessions
        WHERE study_date = ? AND status IN ('Planned', 'Completed')
      `)
      .get(studyDate).total_minutes;

    return response.status(status).type('html').send(renderPage('/study-planner', {
      ...options,
      subjects,
      studyDate,
      selectedSubjectIds,
      dailyLimit,
      studySessions,
      activeStudyMinutes
    }));
  } catch (error) {
    console.error('Failed to load study planner information:', error);
    return response.status(500).type('html').send(renderPage('/study-planner', {
      ...options,
      subjectsAvailable: false,
      sessionsAvailable: false,
      studyDate,
      selectionError: 'Subjects or saved selections could not be loaded. Please try again.',
      sessionError: 'Study sessions or daily limits could not be loaded. Please try again.'
    }));
  }
}

function sendEarningsPage(response, weekStart, options = {}, status = 200) {
  const weekDates = getWeekDates(weekStart);
  const weekEnd = weekDates[6];

  try {
    const database = app.locals.database;
    const wageSetting = database
      .prepare('SELECT hourly_wage FROM settings ORDER BY id LIMIT 1')
      .get();
    const shifts = database.prepare(`
      SELECT start_time, end_time
      FROM work_shifts
      WHERE date >= ? AND date <= ?
      ORDER BY date, start_time, id
    `).all(weekStart, weekEnd);
    const totalShiftMinutes = shifts.reduce(
      (total, shift) => total + getShiftDurationMinutes(shift.start_time, shift.end_time),
      0
    );

    return response.status(status).type('html').send(renderPage('/earnings', {
      ...options,
      weekStart,
      weekDates,
      hourlyWage: wageSetting ? wageSetting.hourly_wage : null,
      totalShiftMinutes,
      shiftCount: shifts.length,
      shiftsAvailable: true
    }));
  } catch (error) {
    console.error('Failed to load earnings information:', error);
    return response.status(500).type('html').send(renderPage('/earnings', {
      ...options,
      weekStart,
      weekDates,
      hourlyWage: null,
      totalShiftMinutes: 0,
      shiftCount: 0,
      shiftsAvailable: false,
      earningsError: 'Hourly wage or work shifts could not be loaded. Please try again.'
    }));
  }
}

function getStudyRecommendationData(database, studyDate) {
  const dailyLimit = database
    .prepare('SELECT max_minutes FROM daily_study_limits WHERE study_date = ?')
    .get(studyDate);
  if (!dailyLimit) {
    return { error: 'Save a daily study limit for this date before requesting recommendations.' };
  }

  const selectedSubjects = database
    .prepare(`
      SELECT subjects.id, subjects.name, subjects.difficulty
      FROM daily_subject_selections
      JOIN subjects ON daily_subject_selections.subject_id = subjects.id
      WHERE daily_subject_selections.study_date = ?
      ORDER BY subjects.name COLLATE NOCASE, subjects.id
    `)
    .all(studyDate);
  if (selectedSubjects.length === 0) {
    return { error: 'Choose and save at least one subject for this date before requesting recommendations.' };
  }

  const activeMinutes = database
    .prepare(`
      SELECT COALESCE(SUM(duration_minutes), 0) AS total_minutes
      FROM study_sessions
      WHERE study_date = ? AND status IN ('Planned', 'Completed')
    `)
    .get(studyDate).total_minutes;
  const availableMinutes = Math.max(0, dailyLimit.max_minutes - activeMinutes);
  const placeholders = selectedSubjects.map(() => '?').join(', ');
  const examEvents = database
    .prepare(`
      SELECT subject_id, date
      FROM school_events
      WHERE type = 'exam' AND date >= ? AND subject_id IN (${placeholders})
      ORDER BY date
    `)
    .all(studyDate, ...selectedSubjects.map((subject) => subject.id));
  const result = calculateStudyRecommendations(selectedSubjects, examEvents, studyDate, availableMinutes);
  if (result.error) {
    return result;
  }

  return {
    recommendations: result.recommendations,
    availableMinutes,
    activeMinutes
  };
}

function sendWeeklySchedulePage(response, weekStart, options = {}, status = 200) {
  const weekDates = getWeekDates(weekStart);
  const weekEnd = weekDates[6];
  const previousDate = addDaysToLocalDate(weekStart, -1);
  const followingDate = addDaysToLocalDate(weekEnd, 1);

  try {
    const database = app.locals.database;
    const shifts = database.prepare(`
      SELECT id, date, start_time, end_time, workplace
      FROM work_shifts
      WHERE date >= ? AND date <= ?
      ORDER BY date, start_time, id
    `).all(previousDate, followingDate);
    const schoolEvents = database.prepare(`
      SELECT school_events.id, school_events.title, school_events.type, school_events.date,
        school_events.start_time, school_events.end_time, school_events.due_time,
        subjects.name AS subject_name
      FROM school_events
      LEFT JOIN subjects ON school_events.subject_id = subjects.id
      WHERE school_events.date >= ? AND school_events.date <= ?
      ORDER BY school_events.date, school_events.start_time, school_events.due_time, school_events.id
    `).all(weekStart, followingDate);
    const studySessions = database.prepare(`
      SELECT study_sessions.id, study_sessions.study_date, study_sessions.duration_minutes,
        study_sessions.start_time, study_sessions.status, subjects.name AS subject_name
      FROM study_sessions
      JOIN subjects ON study_sessions.subject_id = subjects.id
      WHERE study_sessions.study_date >= ? AND study_sessions.study_date <= ?
      ORDER BY study_sessions.study_date, study_sessions.start_time, study_sessions.id
    `).all(weekStart, followingDate);
    const reminderDate = addDaysToLocalDate(getLocalDateString(), -1);
    const skippedSessionReminders = database.prepare(`
      SELECT study_sessions.id, study_sessions.study_date, study_sessions.duration_minutes,
        subjects.name AS subject_name
      FROM study_sessions
      JOIN subjects ON study_sessions.subject_id = subjects.id
      WHERE study_sessions.study_date = ? AND study_sessions.status = 'Skipped'
      ORDER BY study_sessions.start_time IS NULL, study_sessions.start_time, study_sessions.id
    `).all(reminderDate);
    const activitiesByDate = Object.fromEntries(weekDates.map((date) => [date, []]));
    const timedActivities = [];

    for (const shift of shifts) {
      const overnight = shift.end_time < shift.start_time;
      const shiftEndDate = overnight ? addDaysToLocalDate(shift.date, 1) : shift.date;
      const activity = {
        category: 'work',
        categoryLabel: 'Work',
        title: shift.workplace || 'Work shift',
        type: 'Work shift',
        timeText: `${shift.start_time}–${shift.end_time}${overnight ? ' (ends next day)' : ''}`,
        detail: '',
        sortTime: timeToMinutes(shift.start_time),
        id: shift.id
      };
      if (shift.date >= weekStart && shift.date <= weekEnd) {
        activitiesByDate[shift.date].push(activity);
      }
      const startMinute = getDateOrdinal(shift.date) * 24 * 60 + timeToMinutes(shift.start_time);
      timedActivities.push({
        title: activity.title,
        type: activity.type,
        date: shift.date,
        startTime: shift.start_time,
        endTime: shift.end_time,
        endDate: shiftEndDate,
        startMinute,
        endMinute: getDateOrdinal(shiftEndDate) * 24 * 60 + timeToMinutes(shift.end_time),
        inWeek: shift.date >= weekStart && shift.date <= weekEnd
      });
    }

    const eventTypes = {
      class: 'Class',
      exam: 'Exam',
      assignment: 'Assignment deadline'
    };
    for (const schoolEvent of schoolEvents) {
      let timeText = 'Time not set';
      let sortTime = Number.POSITIVE_INFINITY;
      const hasTimedInterval = (schoolEvent.type === 'class' || schoolEvent.type === 'exam')
        && schoolEvent.start_time
        && schoolEvent.end_time;
      if (schoolEvent.type === 'class' || schoolEvent.type === 'exam') {
        if (hasTimedInterval) {
          timeText = `${schoolEvent.start_time}–${schoolEvent.end_time}`;
          sortTime = timeToMinutes(schoolEvent.start_time);
        }
      } else if (schoolEvent.due_time) {
        timeText = `Due ${schoolEvent.due_time}`;
        sortTime = timeToMinutes(schoolEvent.due_time);
      }

      const activity = {
        category: 'school',
        categoryLabel: 'School',
        title: schoolEvent.title,
        type: eventTypes[schoolEvent.type],
        timeText,
        detail: schoolEvent.subject_name ? `Subject: ${schoolEvent.subject_name}` : '',
        sortTime,
        id: schoolEvent.id
      };
      if (schoolEvent.date >= weekStart && schoolEvent.date <= weekEnd) {
        activitiesByDate[schoolEvent.date].push(activity);
      }
      if (hasTimedInterval) {
        timedActivities.push({
          title: schoolEvent.title,
          type: eventTypes[schoolEvent.type],
          date: schoolEvent.date,
          startTime: schoolEvent.start_time,
          endTime: schoolEvent.end_time,
          endDate: schoolEvent.date,
          startMinute: getDateOrdinal(schoolEvent.date) * 24 * 60 + timeToMinutes(schoolEvent.start_time),
          endMinute: getDateOrdinal(schoolEvent.date) * 24 * 60 + timeToMinutes(schoolEvent.end_time),
          inWeek: schoolEvent.date >= weekStart && schoolEvent.date <= weekEnd
        });
      }
    }

    for (const studySession of studySessions) {
      const timeText = studySession.start_time
        ? `${studySession.start_time}–${formatSessionEndTime(studySession.start_time, studySession.duration_minutes)}`
        : 'Time not set';
      const activity = {
        category: 'study',
        categoryLabel: 'Study',
        title: studySession.subject_name,
        type: 'Study session',
        timeText,
        detail: `Duration: ${studySession.duration_minutes} minutes`,
        status: studySession.status,
        sortTime: studySession.start_time
          ? timeToMinutes(studySession.start_time)
          : Number.POSITIVE_INFINITY,
        id: studySession.id
      };
      if (studySession.study_date >= weekStart && studySession.study_date <= weekEnd) {
        activitiesByDate[studySession.study_date].push(activity);
      }
      if (studySession.start_time) {
        const sessionEndTime = formatSessionEndTime(studySession.start_time, studySession.duration_minutes);
        timedActivities.push({
          title: studySession.subject_name,
          type: `Study session (${studySession.status})`,
          date: studySession.study_date,
          startTime: studySession.start_time,
          endTime: sessionEndTime,
          endDate: studySession.study_date,
          startMinute: getDateOrdinal(studySession.study_date) * 24 * 60 + timeToMinutes(studySession.start_time),
          endMinute: getDateOrdinal(studySession.study_date) * 24 * 60 + timeToMinutes(sessionEndTime),
          inWeek: studySession.study_date >= weekStart && studySession.study_date <= weekEnd
        });
      }
    }

    for (const activities of Object.values(activitiesByDate)) {
      activities.sort((first, second) => first.sortTime - second.sortTime
        || first.category.localeCompare(second.category)
        || first.title.localeCompare(second.title, undefined, { sensitivity: 'base' })
        || first.id - second.id);
    }
    const conflicts = findScheduleConflicts(timedActivities);

    return response.status(status).type('html').send(renderPage('/schedule', {
      ...options,
      weekStart,
      weekDates,
      activitiesByDate,
      skippedSessionReminders,
      conflicts,
      scheduleAvailable: true
    }));
  } catch (error) {
    console.error('Failed to load weekly schedule:', error);
    return response.status(500).type('html').send(renderPage('/schedule', {
      ...options,
      weekStart,
      weekDates,
      activitiesByDate: Object.fromEntries(weekDates.map((date) => [date, []])),
      scheduleAvailable: false,
      scheduleError: 'The weekly schedule could not be loaded. Please try again.'
    }));
  }
}

for (const route of Object.keys(pages)) {
  if (route === '/schedule' || route === '/shifts' || route === '/school' || route === '/study-planner' || route === '/earnings') {
    continue;
  }

  app.get(route, (request, response) => {
    response.type('html').send(renderPage(route));
  });
}

app.get('/schedule', (request, response) => {
  const today = getLocalDateString();
  const currentWeek = getMondayDate(dateFromLocalString(today));
  if (request.query.week === undefined) {
    return sendWeeklySchedulePage(response, currentWeek);
  }

  if (typeof request.query.week !== 'string' || !isValidDate(request.query.week)) {
    return sendWeeklySchedulePage(response, currentWeek, {
      scheduleError: 'Choose a valid date to view its week.'
    }, 400);
  }

  return sendWeeklySchedulePage(response, getMondayDate(dateFromLocalString(request.query.week)));
});

app.get('/earnings', (request, response) => {
  const today = getLocalDateString();
  const currentWeek = getMondayDate(dateFromLocalString(today));
  const successMessage = earningsSuccessMessages[request.query.success];
  if (request.query.week === undefined) {
    return sendEarningsPage(response, currentWeek, { successMessage });
  }

  if (typeof request.query.week !== 'string' || !isValidDate(request.query.week)) {
    return sendEarningsPage(response, currentWeek, {
      successMessage,
      earningsError: 'Choose a valid date to view its week.'
    }, 400);
  }

  return sendEarningsPage(response, getMondayDate(dateFromLocalString(request.query.week)), { successMessage });
});

app.post('/earnings/wage', (request, response) => {
  const today = getLocalDateString();
  const currentWeek = getMondayDate(dateFromLocalString(today));
  const submittedWeek = typeof request.body.week === 'string' && isValidDate(request.body.week)
    ? getMondayDate(dateFromLocalString(request.body.week))
    : currentWeek;
  const wageResult = validateHourlyWage(request.body);

  if (typeof request.body.week !== 'string' || !isValidDate(request.body.week)) {
    return sendEarningsPage(response, submittedWeek, {
      hourlyWageValues: request.body,
      earningsError: 'Choose a valid week before saving the hourly wage.'
    }, 400);
  }
  if (wageResult.error) {
    return sendEarningsPage(response, submittedWeek, {
      hourlyWageValues: request.body,
      earningsError: wageResult.error
    }, 400);
  }

  try {
    const updateResult = app.locals.database
      .prepare('UPDATE settings SET hourly_wage = ?')
      .run(wageResult.hourlyWage);
    if (updateResult.changes === 0) {
      app.locals.database
        .prepare('INSERT INTO settings (hourly_wage) VALUES (?)')
        .run(wageResult.hourlyWage);
    }

    return response.redirect(303, `/earnings?week=${encodeURIComponent(submittedWeek)}&success=wageSaved`);
  } catch (error) {
    console.error('Failed to save hourly wage:', error);
    return sendEarningsPage(response, submittedWeek, {
      hourlyWageValues: request.body,
      earningsError: 'The hourly wage could not be saved. Please try again.'
    }, 500);
  }
});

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
  const eventSuccessMessage = eventSuccessMessages[request.query.eventSuccess];
  return sendSchoolPage(response, { subjectSuccessMessage, eventSuccessMessage });
});

app.post('/school/events', (request, response) => {
  const result = validateSchoolEvent(request.body);
  if (result.error) {
    return sendSchoolPage(response, {
      eventFormValues: request.body,
      eventFormError: result.error
    }, 400);
  }

  try {
    const schoolEvent = result.schoolEvent;
    if (schoolEvent.subject_id !== null
      && !app.locals.database.prepare('SELECT id FROM subjects WHERE id = ?').get(schoolEvent.subject_id)) {
      return sendSchoolPage(response, {
        eventFormValues: request.body,
        eventFormError: 'Choose a saved subject or leave the subject blank.'
      }, 400);
    }

    app.locals.database
      .prepare(`
        INSERT INTO school_events (subject_id, title, type, date, start_time, end_time, due_time)
        VALUES (?, ?, ?, ?, ?, ?, ?)
      `)
      .run(
        schoolEvent.subject_id,
        schoolEvent.title,
        schoolEvent.type,
        schoolEvent.date,
        schoolEvent.start_time,
        schoolEvent.end_time,
        schoolEvent.due_time
      );
    return response.redirect(303, '/school?eventSuccess=added');
  } catch (error) {
    console.error('Failed to save school event:', error);
    return sendSchoolPage(response, {
      eventFormValues: result.schoolEvent,
      eventFormError: 'The school event could not be saved. Please try again.'
    }, 500);
  }
});

app.get('/school/events/:id/edit', (request, response) => {
  const eventId = parseId(request.params.id);
  if (!eventId) {
    return sendSchoolPage(response, { eventFormError: 'That school event could not be found.' }, 404);
  }

  try {
    const editingEvent = app.locals.database
      .prepare(`
        SELECT id, subject_id, title, type, date, start_time, end_time, due_time
        FROM school_events
        WHERE id = ?
      `)
      .get(eventId);
    if (!editingEvent) {
      return sendSchoolPage(response, { eventFormError: 'That school event could not be found.' }, 404);
    }

    return sendSchoolPage(response, { editingEvent });
  } catch (error) {
    console.error('Failed to find school event for editing:', error);
    return sendSchoolPage(response, {
      eventFormError: 'The school event could not be loaded for editing. Please try again.'
    }, 500);
  }
});

app.post('/school/events/:id/edit', (request, response) => {
  const eventId = parseId(request.params.id);
  if (!eventId) {
    return sendSchoolPage(response, { eventFormError: 'That school event could not be found.' }, 404);
  }

  let editingEvent;
  try {
    editingEvent = app.locals.database
      .prepare('SELECT id FROM school_events WHERE id = ?')
      .get(eventId);
  } catch (error) {
    console.error('Failed to find school event for validation:', error);
    return sendSchoolPage(response, {
      eventFormValues: request.body,
      eventFormError: 'The school event could not be loaded for editing. Please try again.'
    }, 500);
  }

  if (!editingEvent) {
    return sendSchoolPage(response, { eventFormError: 'That school event could not be found.' }, 404);
  }

  const result = validateSchoolEvent(request.body);
  if (result.error) {
    return sendSchoolPage(response, {
      editingEvent,
      eventFormValues: request.body,
      eventFormError: result.error
    }, 400);
  }

  try {
    const schoolEvent = result.schoolEvent;
    if (schoolEvent.subject_id !== null
      && !app.locals.database.prepare('SELECT id FROM subjects WHERE id = ?').get(schoolEvent.subject_id)) {
      return sendSchoolPage(response, {
        editingEvent,
        eventFormValues: request.body,
        eventFormError: 'Choose a saved subject or leave the subject blank.'
      }, 400);
    }

    const updateResult = app.locals.database
      .prepare(`
        UPDATE school_events
        SET subject_id = ?, title = ?, type = ?, date = ?, start_time = ?, end_time = ?, due_time = ?
        WHERE id = ?
      `)
      .run(
        schoolEvent.subject_id,
        schoolEvent.title,
        schoolEvent.type,
        schoolEvent.date,
        schoolEvent.start_time,
        schoolEvent.end_time,
        schoolEvent.due_time,
        eventId
      );
    if (updateResult.changes === 0) {
      return sendSchoolPage(response, { eventFormError: 'That school event could not be found.' }, 404);
    }

    return response.redirect(303, '/school?eventSuccess=updated');
  } catch (error) {
    console.error('Failed to update school event:', error);
    return sendSchoolPage(response, {
      editingEvent,
      eventFormValues: result.schoolEvent,
      eventFormError: 'The school event could not be updated. Please try again.'
    }, 500);
  }
});

app.post('/school/events/:id/delete', (request, response) => {
  const eventId = parseId(request.params.id);
  if (!eventId) {
    return sendSchoolPage(response, { eventFormError: 'That school event could not be found.' }, 404);
  }

  try {
    const deleteResult = app.locals.database
      .prepare('DELETE FROM school_events WHERE id = ?')
      .run(eventId);
    if (deleteResult.changes === 0) {
      return sendSchoolPage(response, { eventFormError: 'That school event could not be found.' }, 404);
    }

    return response.redirect(303, '/school?eventSuccess=deleted');
  } catch (error) {
    console.error('Failed to delete school event:', error);
    return sendSchoolPage(response, {
      eventFormError: 'The school event could not be deleted. Please try again.'
    }, 500);
  }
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
  const studySuccessMessage = studySuccessMessages[request.query.studySuccess];
  if (queryDate === undefined) {
    return sendStudyPlannerPage(response, getLocalDateString(), {
      selectionSuccessMessage: selectionSuccessMessages[request.query.success],
      studySuccessMessage
    });
  }

  if (typeof queryDate !== 'string' || !isValidDate(queryDate)) {
    return sendStudyPlannerPage(response, getLocalDateString(), {
      selectionError: 'Choose a valid date in YYYY-MM-DD format.',
      studySuccessMessage
    }, 400);
  }

  return sendStudyPlannerPage(response, queryDate, {
    selectionSuccessMessage: selectionSuccessMessages[request.query.success],
    studySuccessMessage
  });
});

app.post('/study-planner/recommendations', (request, response) => {
  const submittedDate = request.body.study_date;
  if (typeof submittedDate !== 'string' || !isValidDate(submittedDate)) {
    const studyDate = getLocalDateString();
    return sendStudyPlannerPage(response, studyDate, {
      recommendationError: 'Choose a valid study date before requesting recommendations.'
    }, 400);
  }

  try {
    const result = getStudyRecommendationData(app.locals.database, submittedDate);
    if (result.error) {
      return sendStudyPlannerPage(response, submittedDate, {
        recommendationError: result.error
      }, 400);
    }

    return sendStudyPlannerPage(response, submittedDate, {
      recommendations: result.recommendations,
      recommendationAvailableMinutes: result.availableMinutes
    });
  } catch (error) {
    console.error('Failed to generate study recommendations:', error);
    return sendStudyPlannerPage(response, submittedDate, {
      recommendationError: 'Study recommendations could not be generated. Please try again.'
    }, 500);
  }
});

app.post('/study-planner/recommendations/save', (request, response) => {
  const submittedDate = request.body.study_date;
  if (typeof submittedDate !== 'string' || !isValidDate(submittedDate)) {
    const studyDate = getLocalDateString();
    return sendStudyPlannerPage(response, studyDate, {
      recommendationError: 'Choose a valid study date before saving recommendations.'
    }, 400);
  }

  const rawIds = request.body.accepted_subject_ids === undefined
    ? []
    : Array.isArray(request.body.accepted_subject_ids)
      ? request.body.accepted_subject_ids
      : [request.body.accepted_subject_ids];
  const acceptedSubjectIds = rawIds.map(parseId);
  const durationValues = {};
  const formValuesError = acceptedSubjectIds.some((subjectId, index) => {
    if (!subjectId || acceptedSubjectIds.indexOf(subjectId) !== index) {
      return true;
    }
    const rawDuration = request.body[`duration_${subjectId}`];
    const duration = Number(rawDuration);
    if (typeof rawDuration !== 'string'
      || !Number.isSafeInteger(duration)
      || duration < 15
      || duration % 15 !== 0) {
      return true;
    }
    durationValues[subjectId] = duration;
    return false;
  });

  const showSaveError = (message, status) => {
    try {
      const currentData = getStudyRecommendationData(app.locals.database, submittedDate);
      return sendStudyPlannerPage(response, submittedDate, {
        recommendations: currentData.recommendations,
        recommendationAvailableMinutes: currentData.availableMinutes,
        recommendationError: message,
        acceptedRecommendationIds: acceptedSubjectIds.filter(Boolean),
        recommendationDurations: durationValues
      }, status);
    } catch (error) {
      console.error('Failed to reload study recommendations after a save error:', error);
      return sendStudyPlannerPage(response, submittedDate, {
        recommendationError: message
      }, status);
    }
  };

  if (acceptedSubjectIds.length === 0) {
    return showSaveError('Accept at least one subject, or ignore the recommendations without saving.', 400);
  }
  if (formValuesError) {
    return showSaveError('Each accepted recommendation must have a positive duration in 15-minute increments.', 400);
  }

  try {
    const saveResult = app.locals.database.transaction(() => {
      const dailyLimit = app.locals.database
        .prepare('SELECT max_minutes FROM daily_study_limits WHERE study_date = ?')
        .get(submittedDate);
      if (!dailyLimit) {
        return { error: 'Save a daily study limit for this date before saving study sessions.' };
      }

      const selectionPlaceholders = acceptedSubjectIds.map(() => '?').join(', ');
      const selectedSubjects = app.locals.database
        .prepare(`
          SELECT subjects.id
          FROM daily_subject_selections
          JOIN subjects ON daily_subject_selections.subject_id = subjects.id
          WHERE daily_subject_selections.study_date = ?
            AND subjects.id IN (${selectionPlaceholders})
        `)
        .all(submittedDate, ...acceptedSubjectIds);
      if (selectedSubjects.length !== acceptedSubjectIds.length) {
        return { error: 'Only subjects saved for this date can be added from recommendations.' };
      }

      const activeMinutes = app.locals.database
        .prepare(`
          SELECT COALESCE(SUM(duration_minutes), 0) AS total_minutes
          FROM study_sessions
          WHERE study_date = ? AND status IN ('Planned', 'Completed')
        `)
        .get(submittedDate).total_minutes;
      const requestedMinutes = acceptedSubjectIds
        .reduce((sum, subjectId) => sum + durationValues[subjectId], 0);
      if (activeMinutes + requestedMinutes > dailyLimit.max_minutes) {
        return {
          error: `These sessions need ${requestedMinutes} minutes, but only ${Math.max(0, dailyLimit.max_minutes - activeMinutes)} minutes remain.`
        };
      }

      const insertSession = app.locals.database.prepare(`
        INSERT INTO study_sessions (subject_id, study_date, duration_minutes, start_time, status)
        VALUES (?, ?, ?, NULL, 'Planned')
      `);
      for (const subjectId of acceptedSubjectIds) {
        insertSession.run(subjectId, submittedDate, durationValues[subjectId]);
      }

      return { savedCount: acceptedSubjectIds.length };
    })();

    if (saveResult.error) {
      return showSaveError(saveResult.error, 400);
    }

    return response.redirect(303, `/study-planner?date=${encodeURIComponent(submittedDate)}&studySuccess=recommendationsSaved`);
  } catch (error) {
    console.error('Failed to save accepted study recommendations:', error);
    return showSaveError('The accepted study sessions could not be saved. Please try again.', 500);
  }
});

app.post('/study-planner/limits', (request, response) => {
  const result = validateDailyStudyLimit(request.body);
  const submittedDate = typeof request.body.study_date === 'string' && isValidDate(request.body.study_date)
    ? request.body.study_date
    : getLocalDateString();
  if (result.error) {
    return sendStudyPlannerPage(response, submittedDate, {
      dailyLimitValues: request.body,
      dailyLimitError: result.error
    }, 400);
  }

  const { studyDate, maxMinutes } = result.dailyLimit;
  try {
    const activeMinutes = app.locals.database
      .prepare(`
        SELECT COALESCE(SUM(duration_minutes), 0) AS total_minutes
        FROM study_sessions
        WHERE study_date = ? AND status IN ('Planned', 'Completed')
      `)
      .get(studyDate).total_minutes;
    if (activeMinutes > maxMinutes) {
      return sendStudyPlannerPage(response, studyDate, {
        dailyLimitValues: request.body,
        dailyLimitError: `The limit cannot be lower than the ${activeMinutes} active study minutes already planned for this date.`
      }, 400);
    }

    app.locals.database
      .prepare(`
        INSERT INTO daily_study_limits (study_date, max_minutes)
        VALUES (?, ?)
        ON CONFLICT(study_date) DO UPDATE SET max_minutes = excluded.max_minutes
      `)
      .run(studyDate, maxMinutes);
    return response.redirect(303, `/study-planner?date=${encodeURIComponent(studyDate)}&studySuccess=limitSaved`);
  } catch (error) {
    console.error('Failed to save daily study limit:', error);
    return sendStudyPlannerPage(response, studyDate, {
      dailyLimitValues: request.body,
      dailyLimitError: 'The daily study limit could not be saved. Please try again.'
    }, 500);
  }
});

app.post('/study-planner/sessions', (request, response) => {
  const result = validateStudySession(request.body);
  const submittedDate = typeof request.body.study_date === 'string' && isValidDate(request.body.study_date)
    ? request.body.study_date
    : getLocalDateString();
  if (result.error) {
    return sendStudyPlannerPage(response, submittedDate, {
      sessionFormValues: request.body,
      sessionFormError: result.error
    }, 400);
  }

  const session = result.studySession;
  try {
    const saveResult = app.locals.database.transaction(() => {
      const subject = app.locals.database
        .prepare('SELECT id FROM subjects WHERE id = ?')
        .get(session.subjectId);
      if (!subject) {
        return { error: 'Choose a saved subject for the study session.' };
      }

      const dailyLimit = app.locals.database
        .prepare('SELECT max_minutes FROM daily_study_limits WHERE study_date = ?')
        .get(session.studyDate);
      if (!dailyLimit) {
        return { error: 'Save a daily study limit before adding sessions for this date.' };
      }

      const activeMinutes = app.locals.database
        .prepare(`
          SELECT COALESCE(SUM(duration_minutes), 0) AS total_minutes
          FROM study_sessions
          WHERE study_date = ? AND status IN ('Planned', 'Completed')
        `)
        .get(session.studyDate).total_minutes;
      if (activeMinutes + session.durationMinutes > dailyLimit.max_minutes) {
        return {
          error: `This session would exceed the daily limit. Only ${Math.max(0, dailyLimit.max_minutes - activeMinutes)} minutes remain.`
        };
      }

      app.locals.database
        .prepare(`
          INSERT INTO study_sessions (subject_id, study_date, duration_minutes, start_time, status)
          VALUES (?, ?, ?, ?, 'Planned')
        `)
        .run(session.subjectId, session.studyDate, session.durationMinutes, session.startTime);
      return { error: null };
    })();

    if (saveResult.error) {
      return sendStudyPlannerPage(response, session.studyDate, {
        sessionFormValues: request.body,
        sessionFormError: saveResult.error
      }, 400);
    }

    return response.redirect(303, `/study-planner?date=${encodeURIComponent(session.studyDate)}&studySuccess=sessionAdded`);
  } catch (error) {
    console.error('Failed to save study session:', error);
    return sendStudyPlannerPage(response, session.studyDate, {
      sessionFormValues: request.body,
      sessionFormError: 'The study session could not be saved. Please try again.'
    }, 500);
  }
});

app.get('/study-planner/sessions/:id/edit', (request, response) => {
  const sessionId = parseId(request.params.id);
  if (!sessionId) {
    return sendStudyPlannerPage(response, getLocalDateString(), {
      sessionError: 'That study session could not be found.'
    }, 404);
  }

  try {
    const editingSession = app.locals.database
      .prepare(`
        SELECT study_sessions.id, study_sessions.subject_id, study_sessions.study_date,
          study_sessions.duration_minutes, study_sessions.start_time, study_sessions.status,
          subjects.name AS subject_name
        FROM study_sessions
        JOIN subjects ON study_sessions.subject_id = subjects.id
        WHERE study_sessions.id = ?
      `)
      .get(sessionId);
    if (!editingSession) {
      return sendStudyPlannerPage(response, getLocalDateString(), {
        sessionError: 'That study session could not be found.'
      }, 404);
    }
    if (!['Planned', 'Skipped'].includes(editingSession.status)) {
      return sendStudyPlannerPage(response, editingSession.study_date, {
        sessionError: 'Only Planned or Skipped study sessions can be edited or rescheduled.'
      }, 400);
    }

    return sendStudyPlannerPage(response, editingSession.study_date, { editingSession });
  } catch (error) {
    console.error('Failed to load study session for editing:', error);
    return sendStudyPlannerPage(response, getLocalDateString(), {
      sessionError: 'The study session could not be loaded for editing. Please try again.'
    }, 500);
  }
});

app.post('/study-planner/sessions/:id/status', (request, response) => {
  const sessionId = parseId(request.params.id);
  const newStatus = request.body && request.body.status;
  if (!sessionId || !['Completed', 'Skipped'].includes(newStatus)) {
    return sendStudyPlannerPage(response, getLocalDateString(), {
      sessionError: 'Choose a valid status for a saved Planned study session.'
    }, 400);
  }

  try {
    const changeResult = app.locals.database.transaction(() => {
      const session = app.locals.database
        .prepare('SELECT study_date, status FROM study_sessions WHERE id = ?')
        .get(sessionId);
      if (!session) {
        return { error: 'That study session could not be found.', status: 404 };
      }
      if (session.status !== 'Planned') {
        return {
          error: 'Only Planned study sessions can be marked Completed or Skipped.',
          status: 400,
          studyDate: session.study_date
        };
      }

      const updateResult = app.locals.database
        .prepare("UPDATE study_sessions SET status = ? WHERE id = ? AND status = 'Planned'")
        .run(newStatus, sessionId);
      if (updateResult.changes === 0) {
        return {
          error: 'That Planned study session could not be updated.',
          status: 400,
          studyDate: session.study_date
        };
      }

      return { studyDate: session.study_date };
    })();

    if (changeResult.error) {
      return sendStudyPlannerPage(response, changeResult.studyDate || getLocalDateString(), {
        sessionError: changeResult.error
      }, changeResult.status);
    }
    const successKey = newStatus === 'Completed' ? 'sessionCompleted' : 'sessionSkipped';
    return response.redirect(303, `/study-planner?date=${encodeURIComponent(changeResult.studyDate)}&studySuccess=${successKey}`);
  } catch (error) {
    console.error('Failed to update study session status:', error);
    return sendStudyPlannerPage(response, getLocalDateString(), {
      sessionError: 'The study session status could not be updated. Please try again.'
    }, 500);
  }
});

app.post('/study-planner/sessions/:id/edit', (request, response) => {
  const sessionId = parseId(request.params.id);
  const fallbackDate = typeof request.body.study_date === 'string' && isValidDate(request.body.study_date)
    ? request.body.study_date
    : getLocalDateString();
  if (!sessionId) {
    return sendStudyPlannerPage(response, fallbackDate, {
      sessionFormValues: request.body,
      sessionFormError: 'That study session could not be found.'
    }, 404);
  }

  let editingSession;
  try {
    editingSession = app.locals.database
      .prepare(`
        SELECT study_sessions.id, study_sessions.subject_id, study_sessions.study_date,
          study_sessions.duration_minutes, study_sessions.start_time, study_sessions.status,
          subjects.name AS subject_name
        FROM study_sessions
        JOIN subjects ON study_sessions.subject_id = subjects.id
        WHERE study_sessions.id = ?
      `)
      .get(sessionId);
  } catch (error) {
    console.error('Failed to find study session for editing:', error);
    return sendStudyPlannerPage(response, fallbackDate, {
      sessionFormValues: request.body,
      sessionFormError: 'The study session could not be loaded for editing. Please try again.'
    }, 500);
  }

  if (!editingSession) {
    return sendStudyPlannerPage(response, fallbackDate, {
      sessionFormValues: request.body,
      sessionFormError: 'That study session could not be found.'
    }, 404);
  }
  if (!['Planned', 'Skipped'].includes(editingSession.status)) {
    return sendStudyPlannerPage(response, editingSession.study_date, {
      sessionError: 'Only Planned or Skipped study sessions can be edited or rescheduled.'
    }, 400);
  }

  const result = validateStudySession(request.body);
  if (result.error) {
    return sendStudyPlannerPage(response, fallbackDate, {
      editingSession,
      sessionFormValues: request.body,
      sessionFormError: result.error
    }, 400);
  }
  if (result.studySession.subjectId !== editingSession.subject_id) {
    return sendStudyPlannerPage(response, result.studySession.studyDate, {
      editingSession,
      sessionFormValues: request.body,
      sessionFormError: 'A study session cannot be changed to another subject.'
    }, 400);
  }

  try {
    const updateResult = app.locals.database.transaction(() => {
      const currentSession = app.locals.database
        .prepare('SELECT subject_id, study_date, status FROM study_sessions WHERE id = ?')
        .get(sessionId);
      if (!currentSession) {
        return { error: 'That study session could not be found.', status: 404 };
      }
      if (!['Planned', 'Skipped'].includes(currentSession.status)) {
        return {
          error: 'Only Planned or Skipped study sessions can be edited or rescheduled.',
          status: 400
        };
      }
      if (currentSession.subject_id !== result.studySession.subjectId) {
        return { error: 'A study session cannot be changed to another subject.', status: 400 };
      }

      const dailyLimit = app.locals.database
        .prepare('SELECT max_minutes FROM daily_study_limits WHERE study_date = ?')
        .get(result.studySession.studyDate);
      if (!dailyLimit) {
        return {
          error: 'Save a daily study limit for the destination date before rescheduling.',
          status: 400
        };
      }

      const activeMinutes = app.locals.database
        .prepare(`
          SELECT COALESCE(SUM(duration_minutes), 0) AS total_minutes
          FROM study_sessions
          WHERE study_date = ? AND status IN ('Planned', 'Completed') AND id != ?
        `)
        .get(result.studySession.studyDate, sessionId).total_minutes;
      if (activeMinutes + result.studySession.durationMinutes > dailyLimit.max_minutes) {
        return {
          error: `This reschedule would exceed the destination day's limit. Only ${Math.max(0, dailyLimit.max_minutes - activeMinutes)} minutes remain.`,
          status: 400
        };
      }

      const update = app.locals.database
        .prepare(`
          UPDATE study_sessions
          SET study_date = ?, duration_minutes = ?, start_time = ?, status = 'Planned'
          WHERE id = ? AND status IN ('Planned', 'Skipped')
        `)
        .run(
          result.studySession.studyDate,
          result.studySession.durationMinutes,
          result.studySession.startTime,
          sessionId
        );
      if (update.changes === 0) {
        return { error: 'That Planned or Skipped study session could not be updated.', status: 400 };
      }
      return {
        previousDate: currentSession.study_date,
        previousStatus: currentSession.status
      };
    })();

    if (updateResult.error) {
      return sendStudyPlannerPage(response, result.studySession.studyDate, {
        editingSession,
        sessionFormValues: request.body,
        sessionFormError: updateResult.error
      }, updateResult.status);
    }

    const wasRescheduled = updateResult.previousDate !== result.studySession.studyDate
      || updateResult.previousStatus === 'Skipped';
    const successKey = wasRescheduled ? 'sessionRescheduled' : 'sessionUpdated';
    return response.redirect(303, `/study-planner?date=${encodeURIComponent(result.studySession.studyDate)}&studySuccess=${successKey}`);
  } catch (error) {
    console.error('Failed to update study session:', error);
    return sendStudyPlannerPage(response, result.studySession.studyDate, {
      editingSession,
      sessionFormValues: request.body,
      sessionFormError: 'The study session could not be updated. Please try again.'
    }, 500);
  }
});

app.post('/study-planner/sessions/:id/delete', (request, response) => {
  const sessionId = parseId(request.params.id);
  if (!sessionId) {
    return sendStudyPlannerPage(response, getLocalDateString(), {
      sessionError: 'That study session could not be found.'
    }, 404);
  }

  try {
    const session = app.locals.database
      .prepare('SELECT study_date, status FROM study_sessions WHERE id = ?')
      .get(sessionId);
    if (!session) {
      return sendStudyPlannerPage(response, getLocalDateString(), {
        sessionError: 'That study session could not be found.'
      }, 404);
    }
    if (session.status !== 'Planned') {
      return sendStudyPlannerPage(response, session.study_date, {
        sessionError: 'Only Planned study sessions can be deleted.'
      }, 400);
    }

    const deleteResult = app.locals.database
      .prepare("DELETE FROM study_sessions WHERE id = ? AND status = 'Planned'")
      .run(sessionId);
    if (deleteResult.changes === 0) {
      return sendStudyPlannerPage(response, session.study_date, {
        sessionError: 'That Planned study session could not be found.'
      }, 404);
    }

    return response.redirect(303, `/study-planner?date=${encodeURIComponent(session.study_date)}&studySuccess=sessionDeleted`);
  } catch (error) {
    console.error('Failed to delete study session:', error);
    return sendStudyPlannerPage(response, getLocalDateString(), {
      sessionError: 'The study session could not be deleted. Please try again.'
    }, 500);
  }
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
