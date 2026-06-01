import { createApp } from './app';
import { env } from './config/env';
import { scheduleExpiryJob } from './jobs/expiryJob';

const app = createApp();

const server = app.listen(env.PORT, () => {
  // eslint-disable-next-line no-console
  console.log(`🔥 Fireguard API running on http://localhost:${env.PORT}${env.API_PREFIX}`);
  scheduleExpiryJob();
});

// Graceful shutdown.
for (const signal of ['SIGINT', 'SIGTERM'] as const) {
  process.on(signal, () => {
    // eslint-disable-next-line no-console
    console.log(`\n${signal} received, shutting down...`);
    server.close(() => process.exit(0));
  });
}
