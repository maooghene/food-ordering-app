// Builds the Express app. It does NOT start listening: that happens in
// server.js. Keeping them apart lets tests import `app` without opening a port.
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');

const { sendSuccess } = require('./utils/response');
const notFound = require('./middleware/notFound');
const errorHandler = require('./middleware/errorHandler');

const app = express();

app.use(helmet()); // sets safe default security headers
app.use(cors());
app.use(express.json({ limit: '10kb' })); // parse JSON bodies, reject huge ones

app.get('/api/health', (req, res) => {
  sendSuccess(res, { message: 'API is running', data: { uptime: process.uptime() } });
});

// Feature routes (auth, foods, cart, orders) will be mounted here.

// These two MUST stay last: anything no route matched falls through to
// notFound, and every error ends up in errorHandler.
app.use(notFound);
app.use(errorHandler);

module.exports = app;
