// Builds the Express app. It does NOT start listening: that happens in
// server.js. Keeping them apart lets tests import `app` without opening a port.
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');

const app = express();

app.use(helmet()); // sets safe default security headers
app.use(cors());
app.use(express.json({ limit: '10kb' })); // parse JSON bodies, reject huge ones

app.get('/api/health', (req, res) => {
  res.json({ success: true, message: 'API is running', data: null });
});

module.exports = app;
