// Deletes expired admin sessions (docs/auth.md#cleanup). Run it on a schedule, e.g. hourly:
//   npm run auth:cleanup -w server                          (development, from the repo)
//   node --env-file=.env dist/scripts/cleanup-sessions.js   (production, after npm run build)
import { prisma } from '../lib/prisma.js';
import { cleanupExpiredSessions } from '../services/auth.js';

cleanupExpiredSessions()
  .then((count) => {
    console.log(`Deleted ${count} expired admin session${count === 1 ? '' : 's'}.`);
  })
  .catch((error: unknown) => {
    console.error('Session cleanup failed:', error instanceof Error ? error.message : error);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
