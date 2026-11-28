const express = require('express');
const path = require('node:path');
const { initializeDatabase } = require('./database');

const app = express();
const port = 3000;

app.locals.database = initializeDatabase();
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
    description: 'Your work shift management page will be available here.'
  },
  '/school': {
    label: 'School',
    title: 'School',
    description: 'Keep track of classes, exams, and assignments here.'
  },
  '/study-planner': {
    label: 'Study Planner',
    title: 'Study Planner',
    description: 'Plan and review your study sessions here.'
  },
  '/earnings': {
    label: 'Earnings',
    title: 'Earnings',
    description: 'View your work hours and estimated earnings here.'
  }
};

function renderPage(currentPath) {
  const page = pages[currentPath];
  const navigation = Object.entries(pages)
    .map(([route, item]) => {
      const currentPage = route === currentPath;
      const activeClass = currentPage ? ' nav-link-active' : '';
      const currentAttribute = currentPage ? ' aria-current="page"' : '';

      return `<a class="nav-link${activeClass}" href="${route}"${currentAttribute}>${item.label}</a>`;
    })
    .join('\n');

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
      </section>
    </main>
    <footer class="page-width site-footer">
      <p>ShiftMate &mdash; your week, in one place.</p>
    </footer>
  </body>
</html>`;
}

for (const route of Object.keys(pages)) {
  app.get(route, (request, response) => {
    response.type('html').send(renderPage(route));
  });
}

app.listen(port, () => {
  console.log(`ShiftMate is running at http://localhost:${port}`);
});
