# AI Agent Task Template – ShiftMate

## 01. Task Title

Set Up Node.js and Express Application

## 02. Goal / Purpose

Create the basic foundation for the ShiftMate web application using Node.js and Express.

The application should run locally and display a simple welcome page.

## 03. Context / Background

ShiftMate is my final school programming project designed for students who work part-time.

The application will help students manage work shifts, school responsibilities, study sessions, and estimated earnings.

This task focuses only on setting up the Node.js and Express application. Other features will be developed later.

## 04. Task Description

1. Inspect the existing project structure.
2. Check whether `package.json` or a server file already exists.
3. Initialize the Node.js project if necessary.
4. Install and configure Express.
5. Create a simple home route (`/`).
6. Display a basic ShiftMate welcome page.
7. Configure the `npm start` command.
8. Update the README with instructions for running the application.

## 05. Scope

The agent may work on:

- `package.json`
- `package-lock.json`
- The main server file
- Basic HTML or template files needed for the welcome page
- `README.md`
- `.gitignore`

## 06. Out of Scope / Do Not Do

- Do not create the SQLite database yet.
- Do not implement work shifts or school events.
- Do not implement study plans or earnings calculations.
- Do not create a login or registration system.
- Do not modify existing project documentation in the `docs` folder.
- Do not implement features outside this task.

## 07. Requirements and Constraints

- Use Node.js, Express, and JavaScript.
- Keep the code simple and easy to understand.
- Use English for file names, variables, and comments.
- Follow the existing project structure.
- Do not install unnecessary packages.
- Make sure `node_modules` is included in `.gitignore`.
- Use port 3000 for the local server.

## 08. Acceptance Criteria

- [ ] AC-01: `package.json` exists and contains Express as a dependency.
- [ ] AC-02: The application starts successfully using `npm start`.
- [ ] AC-03: The home route (`/`) returns HTTP status 200.
- [ ] AC-04: The home page displays "Welcome to ShiftMate".
- [ ] AC-05: The application runs without errors.
- [ ] AC-06: `README.md` contains instructions for installing dependencies and starting the application.
- [ ] AC-07: `node_modules` is ignored by Git.

## 09. Testing and Verification

- [ ] Run `npm install` and verify that dependencies install successfully.
- [ ] Run `npm start` and verify that the server starts.
- [ ] Open `http://localhost:3000` in a browser.
- [ ] Verify that the welcome message is displayed.
- [ ] Verify that the home route returns HTTP status 200.
- [ ] Check the terminal for errors.
- [ ] Check that `node_modules` is ignored by Git.

## 10. References

- `docs/requirements.md`
- `docs/product-brief.md`
- `docs/design/project-design.pdf`
- Existing ShiftMate GitHub repository
- GitHub Issue – Set Up Node.js and Express Application
- Express documentation: https://expressjs.com/

## 11. Workflow / Phases

1. Inspect the existing project files.
2. Create a short implementation plan.
3. Set up Node.js and Express.
4. Create the home route and welcome page.
5. Test the application.
6. Update `README.md`.
7. Report the results.

## 12. Permissions / Decision Boundaries

**The agent may:**

- Read existing project files.
- Create the necessary application files.
- Install Express.
- Configure `package.json`.
- Update `README.md` and `.gitignore`.
- Run the application and perform local tests.

**The agent must ask before:**

- Deleting existing files.
- Changing project requirements.
- Installing additional frameworks or unnecessary packages.
- Making major changes to the project structure.
- Committing or pushing changes to GitHub.

## 13. Deliverables

- [ ] Configured Node.js project.
- [ ] Working Express server.
- [ ] Basic ShiftMate welcome page.
- [ ] Working `npm start` command.
- [ ] Updated `README.md`.
- [ ] Testing results.

## 14. Reporting

The final report must include:

- [ ] Which files were created or modified.
- [ ] Confirmation that ShiftMate starts successfully using `npm start`.
- [ ] Test results for the home page.
- [ ] Any errors or problems encountered.
- [ ] The suggested next implementation step for ShiftMate.

## 15. Risks and Stop Conditions

- Stop and report if Node.js or Express cannot be installed.
- Ask for approval before modifying or deleting existing project files outside the task scope.
- Stop and report if the server cannot start after troubleshooting.
- Do not implement the SQLite database, work shifts, school events, or other ShiftMate features during this task.

---

## Final Checklist

- [x] The goal is clear.
- [x] The scope is clearly defined.
- [x] The acceptance criteria are testable.
- [x] Tests have been specified.
- [x] Permissions and decision boundaries are clear.
- [x] Stop conditions have been defined.