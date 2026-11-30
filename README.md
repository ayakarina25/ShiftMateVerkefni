# ShiftMate

ShiftMate is a local web application designed to help students organize work and school responsibilities.

## Requirements

- Node.js and npm

## Install dependencies

Open a terminal in the project folder and run:

```bash
npm install
```

## Run the application

```bash
npm start
```

The database is created automatically at `data/shiftmate.db` when the application starts. The home page is available at [http://localhost:3000](http://localhost:3000).

## Pages

- Home: `/`
- Weekly Schedule: `/schedule`
- Work Shifts: `/shifts`
- School: `/school`
- Study Planner: `/study-planner`
- Earnings: `/earnings`

## Manage work shifts

Open `/shifts` to add a shift with a date, start time, end time, and optional workplace. Saved shifts appear on the same page, where you can edit them or delete them after confirming. Times use the 24-hour format; an end time earlier than the start time means the shift ends the next day.

## View the weekly schedule

Open `/schedule` to see work shifts, classes, exams, assignment deadlines, and study sessions grouped from Monday through Sunday. Use Previous Week and Next Week to move through the schedule, or Today to return to the current week. Overnight shifts stay under their start date and are marked as ending the next day. Activities without a set time are shown as “Time not set.”

The Weekly Schedule also warns when timed activities overlap, including overnight work shifts and activities after midnight. An activity ending exactly when another begins is not a conflict. Untimed assignments, untimed exams, and study sessions without a start time are ignored. Warnings are recalculated from saved activities whenever the page loads.

The Weekly Schedule also shows saved study sessions marked Skipped for the previous local calendar day. Each reminder includes the subject, original date, and duration, with a link to manually reschedule the session in Study Planner. Reminders do not create sessions or change study limits and are only shown the following day.

## View working hours and earnings

Open `/earnings` to save or update your hourly wage and view the total shift hours and estimated gross earnings for a selected Monday–Sunday week. Overnight shifts count through the following midnight. Earnings are calculated before taxes and exclude breaks, premiums, and deductions.

## Manage subjects

Open `/school` to add subjects with an Easy, Medium, or Difficult level. You can edit or delete saved subjects; deleting one also removes its linked study sessions.

The School page also lets you manage classes, exams, and assignments. Classes require start and end times. Exams may be untimed or have both times, while assignments use a deadline date and optional due time.

Open `/study-planner` to choose a date, save its maximum study duration in minutes, and review that day's saved subject selections and study sessions. Daily subject selections remain separate from sessions: selecting a subject does not create a session.

To add a session, choose a saved subject, enter a positive duration in 15-minute increments, and optionally enter a start time. New sessions are saved as Planned. You can mark a Planned session Completed or Skipped; Completed sessions stay saved and count toward the daily limit, while Skipped sessions do not.

You can edit or delete Planned sessions, and reschedule Planned or Skipped sessions by choosing a new date and optional start time. The destination date must have a saved daily limit with enough time remaining. A rescheduled session becomes Planned. If a start time is entered, the session must finish on the same date. A limit of zero prevents active sessions from being added or rescheduled to that date.

Use **Get recommendations** to divide the remaining study time among the subjects saved for that date. Recommendations use each subject's difficulty and nearest upcoming exam: Easy, Medium, and Difficult have weights of 1, 2, and 3, with exam bonuses of 2 within 7 days and 1 within 8–14 days. Exams more than 14 days away add no bonus. The result uses 15-minute blocks and gives every selected subject at least one block when enough time is available. You can edit the suggested minutes, uncheck subjects, and save only the sessions you accept. Recommendations are not saved until you choose **Save accepted sessions**; use **Ignore recommendations** to discard them.

## Check the database

Run the database verification script to check the tables, relationships, and saving and retrieving records:

```bash
npm run db:check
```

The script uses a temporary database and removes it after the check. Stop the server by pressing `Ctrl+C` in the terminal.
