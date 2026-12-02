export {};

export * from './auth-schema';

import { bucket } from '@anhedral/bucket/schema';
import { pgTable, primaryKey, text } from 'drizzle-orm/pg-core';

export const storedFiles = pgTable(
  'stored_file',
  {
    ownerId: text('owner_id').notNull(),
    filename: text('filename').notNull(),
  },
  (t) => [primaryKey({ columns: [t.ownerId, t.filename] })],
);

export const privateFiles = bucket('files').files(storedFiles, {
  content: '{ownerId}/{filename}',
});

export * from './billing-schema';

export * from './rtc-schema';
