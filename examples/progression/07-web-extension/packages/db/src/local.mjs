import { existsSync, mkdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { PGlite } from '@electric-sql/pglite';
import { PGLiteSocketServer } from '@electric-sql/pglite-socket';
import { drizzle } from 'drizzle-orm/pglite';
import { migrate } from 'drizzle-orm/pglite/migrator';

// PostgreSQL for this project only, stored in .anhedral/postgres. It never reads
// DATABASE_URL, so starting it cannot change a database you configured.
const port = Number(process.argv[2]);

if (!Number.isInteger(port) || port < 1 || port > 65535) throw Error('Run through pnpm db.');

const path = (relative) => fileURLToPath(new URL(relative, import.meta.url));
const data = path('../../../.anhedral/postgres');

mkdirSync(data, { recursive: true, mode: 0o700 });

const db = await PGlite.create(data);
const migrationsFolder = path('../drizzle');

if (existsSync(migrationsFolder + '/meta/_journal.json'))
  await migrate(drizzle(db), { migrationsFolder });

const server = new PGLiteSocketServer({ db, host: '127.0.0.1', port, maxConnections: 100 });

await server.start();

let closing = false;

async function close() {
  if (closing) return;
  closing = true;
  await server.stop();
  await db.close();
  process.exit();
}

for (const signal of ['SIGINT', 'SIGTERM', 'SIGHUP']) process.on(signal, close);

// The launcher holds this channel, so the database stops however the launcher ends.
process.on('disconnect', close);

process.send?.('ready');
