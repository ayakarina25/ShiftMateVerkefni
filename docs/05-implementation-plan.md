# 05 – Implementation Plan – ShiftMate

## 1. Project Overview

ShiftMate is a web application designed for students who work part-time and need help managing their school, work, and study schedules.

The application will allow students to manage work shifts, school subjects, exams, assignments, and study sessions. It will also provide personalized study recommendations, detect scheduling conflicts, and calculate estimated earnings.

I will build ShiftMate using Node.js, Express, JavaScript, HTML, CSS, and SQLite.

The goal is to create a simple, useful, and reliable application that students can use to organize their daily responsibilities.

## 2. Development Approach

I will develop ShiftMate step by step using the GitHub Issues I have already created.

The project has 14 Issues. Each Issue describes a specific task and includes acceptance criteria that explain when the task is completed.

I will use GitHub Copilot Agent to help me with programming, testing, and finding errors.

I will review the agent's work and make sure I understand the changes before accepting them.

I will focus on completing the main features before adding any optional improvements.

## 3. Implementation Phases

### Phase 1 – Project Setup

**GitHub Issues: #1, #2, #3**

Tasks:

- Set up the Node.js and Express application.
- Create the SQLite database and necessary tables.
- Build the basic page layout and navigation.

**Expected result:** ShiftMate can run locally, connect to the database, and display its main pages.

### Phase 2 – Work and School Management

**GitHub Issues: #4, #5, #6**

Tasks:

- Allow students to add, edit, and delete work shifts.
- Allow students to manage subjects and difficulty levels.
- Allow students to add classes, exams, and assignment deadlines.
- Save the information in SQLite.

**Expected result:** Students can manage their work and school information.

### Phase 3 – Study Planner

**GitHub Issues: #7, #8, #9**

Tasks:

- Allow students to select subjects and set their daily study limits.
- Create and save study sessions.
- Allow students to complete, skip, and manually reschedule study sessions.
- Create a simple rule-based study recommendation system.
- Recommend study durations based on subject difficulty and upcoming exams.

**Expected result:** Students can create and adjust study plans based on their needs.

### Phase 4 – Weekly Schedule and Calculations

**GitHub Issues: #10, #11, #12, #13**

Tasks:

- Display work, school, and study activities in a weekly schedule.
- Detect overlapping activities and display warnings.
- Calculate working hours and estimated gross earnings.
- Display next-day reminders for skipped study sessions on the Weekly Schedule page.

**Expected result:** Students can view their responsibilities in one place, identify conflicts, and track their estimated earnings.

### Phase 5 – Testing and Improvements

**GitHub Issue: #14**

Tasks:

- Test the main application features.
- Check that data is saved correctly.
- Test the study recommendation calculations.
- Test scheduling conflicts and overnight shifts.
- Check input validation and error messages.
- Make sure the application works on desktop and mobile browsers.
- Fix errors and improve the appearance of the application.

**Expected result:** A working and tested ShiftMate application.

## 4. GitHub Workflow

I will use my GitHub Project board to organize and track development.

The board includes these statuses:

- **Backlog:** Tasks that are planned but not ready to start.
- **Ready:** Tasks that can be started.
- **In Progress:** Tasks currently being developed.
- **In Review:** Tasks being tested or checked.
- **Done:** Tasks that have been completed and verified.

At the beginning, Issues #1, #2, and #3 are in Ready. The remaining Issues are in Backlog.

I will move each Issue through the board as I work on it.

All Issues are assigned to me because ShiftMate is an individual project.

## 5. Testing Strategy

I will test each feature during development instead of waiting until the end of the project.

I will use the acceptance criteria in the GitHub Issues and `requirements.md` to check whether each feature works correctly.

Important tests include:

- Adding, editing, and deleting work shifts.
- Saving and retrieving data from SQLite.
- Calculating overnight working hours correctly.
- Detecting overlapping work and school activities.
- Checking that study recommendations follow the defined rules.
- Making sure study plans do not exceed the daily study limit.
- Completing, skipping, and rescheduling study sessions.
- Displaying reminders for skipped sessions.
- Rejecting invalid information.
- Testing the application on desktop and mobile screens.

An Issue will be moved to Done only after its acceptance criteria have been checked.

## 6. Risks and Challenges

Some parts of ShiftMate may be more challenging than others.

The main challenges are:

- Handling dates and times correctly.
- Calculating overlapping schedules.
- Creating the study recommendation algorithm.
- Managing the relationships between database tables.
- Making sure the different features work together.

To manage these challenges, I will work on one Issue at a time and test features regularly.

If something becomes too complicated, I will review the requirements and find a simpler solution that still meets the project's main goals.

## 7. Project Scope

I will follow the approved requirements in `docs/requirements.md`.

ShiftMate will focus on managing work and school schedules, creating flexible study plans, and estimating earnings.

The project will not include:

- User registration or login.
- Advanced artificial intelligence or machine learning.
- Automatic placement of study sessions into free time.
- Complicated tax or payroll calculations.
- External school or employer integrations.
- Email or SMS notifications.

The priority is to build the main features correctly and keep the project suitable for my programming level.

## 8. References

I will use the following documents during development:

- `docs/requirements.md`
- `docs/product-brief.md`
- `docs/design/project-design.pdf`
- GitHub Issues #1–#14
- ShiftMate GitHub Project board

## 9. Expected Final Result

The final result will be a working ShiftMate web application that helps students balance school, studying, and part-time work.

Students will be able to manage schedules, plan study sessions, receive study-time recommendations, identify scheduling conflicts, and calculate estimated earnings.

The application should be simple to use, reliable, and suitable for my final programming project.