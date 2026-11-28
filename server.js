const express = require('express');

const app = express();
const port = 3000;

app.get('/', (request, response) => {
  response.send('<!DOCTYPE html><html lang="en"><head><meta charset="UTF-8"><title>ShiftMate</title></head><body><h1>Welcome to ShiftMate</h1></body></html>');
});

app.listen(port, () => {
  console.log(`ShiftMate is running at http://localhost:${port}`);
});
