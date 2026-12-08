// Entry point: validates config, then starts the HTTP server.
import env from './config/env.js';
import app from './app.js';
import prisma from './config/prisma.js';

const server = app.listen(env.port, () => {
  console.log(`Server running on port ${env.port} (${env.nodeEnv})`);
});

// Hosting platforms like Render send SIGTERM when they restart the app.
// Stop accepting new requests, let in-flight ones finish, then close the
// database connection cleanly.
process.on('SIGTERM', () => {
  console.log('SIGTERM received, shutting down');
  server.close(async () => {
    await prisma.$disconnect();
    process.exit(0);
  });
});
