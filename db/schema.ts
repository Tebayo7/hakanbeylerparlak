import {
  boolean,
  index,
  integer,
  pgTable,
  serial,
  text,
  timestamp,
} from 'drizzle-orm/pg-core'

/**
 * Every uploaded file (gallery items and the images used for site/game
 * customisation). The bytes live in Netlify Blobs, split into chunks.
 * kind: 'photo' | 'video' | 'gif' | 'asset'
 */
export const files = pgTable('files', {
  id: text().primaryKey(),
  kind: text().notNull(),
  title: text().notNull().default(''),
  fileName: text('file_name').notNull(),
  mime: text().notNull(),
  size: integer().notNull(),
  chunkCount: integer('chunk_count').notNull(),
  chunkSize: integer('chunk_size').notNull(),
  hasThumb: boolean('has_thumb').notNull().default(false),
  complete: boolean().notNull().default(false),
  createdAt: timestamp('created_at').defaultNow().notNull(),
})

/** Simple key/value site settings (title, background, game images…). */
export const settings = pgTable('settings', {
  key: text().primaryKey(),
  value: text().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
})

/** Public chat room messages. Anyone can post with a nickname. */
export const chatMessages = pgTable(
  'chat_messages',
  {
    id: serial().primaryKey(),
    name: text().notNull(),
    body: text().notNull(),
    createdAt: timestamp('created_at').defaultNow().notNull(),
  },
  (t) => [index('chat_messages_created_at_idx').on(t.createdAt)],
)
