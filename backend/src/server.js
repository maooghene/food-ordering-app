// Entry point: validates config, then starts the HTTP server.
import env from './config/env.js';
import app from './app.js';

const server = app.listen(env.port, () => {
  console.log(`Server running on port ${env.port} (${env.nodeEnv})`);
});

// Hosting platforms like Render send SIGTERM when they restart the app.
// Closing the server first lets in-flight requests finish.
process.on('SIGTERM', () => {
  console.log('SIGTERM received, shutting down');
  server.close(() => process.exit(0));
});
