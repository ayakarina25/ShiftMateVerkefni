# AI Agent Task Template

**Instructions:** Fill in the sections relevant to your task. You may remove guidance text and sections that do not apply. Be specific and use criteria that can be tested. When the document is ready, paste it into your AI agent as an instruction or ask the agent to read this file.

---

## 01. Task Title

**Give the task a short, clear name.**

> [Set Up Node.js and Express Application]

## 02. Goal / Purpose

**What should be improved, completed, or working when this task is finished?**

> [Create the basic foundation for the ShiftMate web application using Node.js and Express]

## 03. Context / Background

**What does the agent need to know about the project, its users, or the existing system?**

> [ShiftMate is a final school programming project designed for students who work part-time]

## 04. Task Description

**What exactly should the agent do? Break larger tasks into smaller steps.**

1. Inspect the existing project structure.

2. Check whether package.json or a server file already exists.

3. Initialize the Node.js project if necessary.

4. Install and configure Express.

5. Create a simple home route (/).

6. Display a basic ShiftMate welcome page.

7. Configure the npm start command.

8. Update the README with instructions for running the application.

## 05. Scope

**Which files, folders, pages, or features are included in this task?**

- package.json

- package-lock.json

- The main server file

- Basic HTML or template files needed for the welcome page

- README.md

-.gitignore

---

## 06. Out of Scope / Do Not Do

**What must the agent NOT change or do?**

- Do not create the database yet.

- Do not implement work shifts or school events.

- Do not implement the study plan or earnings calculations.

- Do not create a login or registration system.

- Do not modify existing project documentation in the docs folder.

- Do not implement features outside this task.

## 07. Requirements and Constraints

**Technology, style, language, security, approvals, time limits, etc.**

- Use Node.js, Express and JavaScript.

- Keep the code simple and easy to understand.

- Use English for file names, variables and comments.

- Follow the existing project structure.

- Do not install unnecessary packages.

- Make sure node_modules is included in .gitignore.

## 08. Acceptance Criteria

**Describe observable, measurable outcomes. Each criterion should be testable.**

- AC-01: package.json exists and contains Express as a dependency.

- AC-02: The application starts successfully using npm start.

- AC-03: The home route (/) returns HTTP status 200.

- AC-04: The home page displays "Welcome to ShiftMate".

- AC-05: The application runs without errors.

- AC-06: README.md contains instructions for installing dependencies   and starting the application.

- AC-07: node_modules is ignored by Git.

## 09. Testing and Verification

**How should the agent check that the result meets the acceptance criteria?**

- Run npm install and verify that dependencies install successfully.

- Run npm start and verify that the server starts.

- Open http://localhost:3000 in a browser, using port 3000 unless another port is configured.

- Verify that the welcome message is displayed.

- Check the terminal for errors.

- Check that node_modules is ignored by Git.

## 10. References

**Which documents, examples, standards, or existing code should the agent follow?**

- ShiftMate requirements documentation in the docs folder.

- ShiftMate project design and wireframes.

- Existing GitHub repository.

- Express documentation: https://expressjs.com/

---

## 11. Workflow / Phases

**Should the agent inspect first, propose a plan, implement, and then test?**

1. Inspect the existing project files.

2. Create a short implementation plan.

3. Set up Node.js and Express.

4. Create the home route and welcome page.

5. Test the application.

6. Update README.md.

7. Report the results.

## 12. Permissions / Decision Boundaries

**What may the agent do independently, and when must it ask for approval?**

**The agent may:**

- Create the necessary application files.

- Install Express.

- Configure package.json.

- Update README.md and .gitignore.

- Run the application and perform tests.

**The agent must ask before:**

- Deleting existing files.

- Changing project requirements.

- Installing additional frameworks or unnecessary packages.

- Making major changes to the project structure.

- Committing or pushing changes to GitHub.

## 13. Deliverables

**What files, features, documents, or results must be provided?**

- Configured Node.js project.

- Working Express server.

- Basic ShiftMate welcome page.

- Working npm start command.

- Updated README.md.

- Testing results.

## 14. Reporting

**What should the final report include: changes, tests, problems, next steps?**

- [ ] Report which files were created or modified.

- [ ] Confirm that the ShiftMate application starts successfully using npm start.

- [ ] Report the test results for the home page.

- [ ] Explain any errors or problems encountered.

- [ ] Suggest the next implementation step for ShiftMate.

## 15. Risks and Stop Conditions

**When should the agent stop working and ask for a decision?**

- Stop and report if Node.js or Express cannot be installed.

- Ask for approval before modifying or deleting existing project files outside the task scope.

- Stop and report if the server cannot start after troubleshooting.

- Do not implement the SQLite database, work shifts, school events or other ShiftMate features during this task.

---

## Final Checklist Before Sending the Instruction

- [x] The goal is clear.
- [x] The scope is clearly defined.
- [x] The acceptance criteria are testable.
- [x] Tests have been specified.
- [x] Permissions and decision boundaries are clear.
- [x] Stop conditions have been defined.

**Tip:** You do not need to complete all 15 sections for a small task. Use the sections that help the agent work correctly, safely, and toward your intended goal.
