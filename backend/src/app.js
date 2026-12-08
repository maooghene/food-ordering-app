// Builds the Express app. It does NOT start listening: that happens in
// server.js. Keeping them apart lets tests import `app` without opening a port.
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';

import { sendSuccess } from './utils/response.js';
import notFound from './middleware/notFound.js';
import errorHandler from './middleware/errorHandler.js';
import authRoutes from './routes/auth.routes.js';

const app = express();

app.use(helmet()); // sets safe default security headers
app.use(cors());
app.use(express.json({ limit: '10kb' })); // parse JSON bodies, reject huge ones

app.get('/api/health', (req, res) => {
  sendSuccess(res, { message: 'API is running', data: { uptime: process.uptime() } });
});

app.use('/api/auth', authRoutes);
// Food, cart and order routes will be mounted here.

// These two MUST stay last: anything no route matched falls through to
// notFound, and every error ends up in errorHandler.
app.use(notFound);
app.use(errorHandler);

export default app;
