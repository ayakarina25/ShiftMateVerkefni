# Product Brief – ShiftMate

## Project Name

**ShiftMate – Smart Work & Study Schedule Manager**

## Purpose

ShiftMate is a web application designed to help students who work part-time manage their work shifts, school responsibilities, study time, and estimated earnings in one place.

The application also helps students create flexible study plans based on their selected subjects, subject difficulty, upcoming exams, and daily study limits.

## Target User

The main users are high school and university students who work part-time while studying.

## Problem

Students who work while attending school often struggle to manage their work shifts, classes, exams, assignments, and study sessions.

They may also find it difficult to decide when to study and how much time to spend on different subjects.

Using separate calendars or notes can lead to scheduling conflicts, missed deadlines, and difficulty keeping track of working hours.

ShiftMate aims to solve these problems by bringing everything together in one application and helping students organize their time more easily.

## Data We Will Use

Unlike my previous Game Discovery project, ShiftMate will not use a predefined dataset.

Students will enter their own information, which will be saved in a SQLite database.

The application will use:

- Work shifts (date, start time, end time, and optional workplace). 
- Hourly wage.
- School subjects and difficulty levels (Easy, Medium, Difficult).
- Classes, exams, and assignment deadlines.
- Daily study limits.
- Study sessions (subject, date, duration, optional start time, and status).
- Working hours calculated from saved shifts.
- Estimated gross earnings.

## Main User Flow

1. The student opens ShiftMate.
2. The student adds their work shifts and hourly wage.
3. The student adds school subjects, classes, exams, and assignment deadlines.
4. The application saves the information in SQLite.
5. The student opens the Study Planner and selects subjects and a daily study limit.
6. The student can request study recommendations or enter study durations manually.
7. The student reviews, adjusts, and saves their study sessions.
8. The student views work, school, and study activities together in the Weekly Schedule.
9. The system displays warnings if timed activities overlap.
10. The system calculates working hours and estimated gross earnings.
11. The student can mark study sessions as Completed or Skipped, or reschedule them.
12. Skipped sessions display a reminder on the Weekly Schedule page the following day.

## Minimum Viable Product (MVP)

The first working version of ShiftMate will include five main features.

# 1. Work Shift Management

- Add, edit, and delete work shifts.
- Save shift dates, times, and optional workplace information.
- Support overnight shifts.

# 2. School and Subject Management

- Add, edit, and delete school subjects.
- Assign difficulty levels to subjects.
- Manage classes, exams, and assignment deadlines.
- Save school information in SQLite.

# 3. Weekly Schedule and Conflict Detection

- Display work shifts, school events, and study sessions in a weekly list.
- Group activities by date.
- Allow students to view previous and upcoming weeks.
- Display warnings when timed activities overlap.

# 4. Personalized Study Planner

- Allow students to choose which subjects they want to study.
- Set a maximum daily study duration.
- Suggest study durations based on subject difficulty and upcoming exams.
- Allow students to adjust recommended study durations.
- Save study sessions.
- Mark sessions as Completed or Skipped, or manually reschedule them.
- Display next-day reminders for skipped sessions on the Weekly Schedule page.
- The recommendations will use simple JavaScript rules, not AI or machine learning.

# 5. Working Hours and Earnings

- Allow students to save an hourly wage
- Calculate working hours from saved shifts.
- Display estimated gross earnings.
- Exclude taxes, breaks, and additional pay rates.

## Should Have

These features could improve the application after the main MVP features are working:

- Monthly work statistics.
- Monthly calendar navigation.
-Different colors for work and school activities.
- Search and filtering of shifts and school events.

The application will already include a responsive layout and helpful error and empty-state messages as part of its basic requirements.

## Could Have

Optional features that could improve the application:

- Different hourly rates for evenings and weekends.
- Monthly earnings charts.
- Earnings and savings targets.
- Warnings about late shifts before early exams.
- Exporting schedules to PDF.
- Shift status tracking (scheduled, completed, cancelled).

## Out of Scope

The following features will not be included in the first version:

- Multiple user accounts and authentication.
- Connections to employers' scheduling systems.
- Automatic shift swapping between employees.
- Real payroll processing and tax calculations.
- Email or SMS notifications.
- AI-generated work schedules.
- Native mobile applications.

## Technical Approach

The application will use:

- Node.js and Express.js for the backend.
- SQLite for storing information.
- HTML, CSS, and JavaScript for the frontend.
- GitHub for version control and project management.
- GitHub Copilot Agent to assist with development.

The first version will be a local, single-user web application.

## Main Risks

1. **Time calculations:** Shifts that continue past midnight must be handled correctly.
2. **Scheduling conflicts:** The application must correctly identify overlapping timed activities.
3. **Salary accuracy:** Estimated earnings may differ from actual salary because taxes, breaks, and additional pay rates are not included.
4. **Invalid data:** Incorrect or missing information must not cause the application to crash.
5. **Project complexity:** Too many features could make the project difficult to finish.

## Agent Feedback

### Suggestion I Accepted

The Agent suggested starting with a simple weekly schedule instead of building a full interactive calendar immediately.

I accepted this suggestion because it makes the project easier to develop and test. I can add a more advanced calendar later after the main features are working.

### Suggestion I Rejected

The Agent suggested treating assignments as all-day events unless a specific time is provided.

### Why I Rejected It

I rejected this suggestion because assignments usually have deadlines rather than fixed schedules. I prefer to display assignments with their due dates and use specific start and end times for exams and study sessions. This will also make conflict detection more accurate.
