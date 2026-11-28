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

## Check the database

Run the database verification script to check the tables, relationships, and saving and retrieving records:

```bash
npm run db:check
```

The script uses a temporary database and removes it after the check. Stop the server by pressing `Ctrl+C` in the terminal.
