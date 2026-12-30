import {
  pgTable,
  pgEnum,
  uuid,
  varchar,
  text,
  integer,
  smallint,
  boolean,
  timestamp,
  index,
  primaryKey,
  check,
} from 'drizzle-orm/pg-core';
import { sql } from 'drizzle-orm';

export const userRoleEnum = pgEnum('user_role', ['user', 'admin']);

// 1. Users
export const users = pgTable(
  'users',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    googleId: varchar('google_id', { length: 255 }).notNull().unique(),
    email: varchar('email', { length: 255 }).notNull().unique(),
    username: varchar('username', { length: 30 }).notNull().unique(),
    pfpUrl: text('pfp_url'),
    bio: varchar('bio', { length: 160 }),
    role: userRoleEnum('role').default('user').notNull(),
    isBanned: boolean('is_banned').default(false).notNull(),
    followersCount: integer('followers_count').default(0).notNull(),
    followingCount: integer('following_count').default(0).notNull(),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    check('users_followers_count_non_negative', sql`${table.followersCount} >= 0`),
    check('users_following_count_non_negative', sql`${table.followingCount} >= 0`),
  ]
);

// 2. Categories (slug as natural PK)
export const categories = pgTable('categories', {
  slug: varchar('slug', { length: 40 }).primaryKey(),
  name: varchar('name', { length: 60 }).notNull().unique(),
  description: varchar('description', { length: 160 }),
  sortOrder: smallint('sort_order').default(0).notNull(),
  isActive: boolean('is_active').default(true).notNull(),
});

// 3. Suggestions
export const suggestions = pgTable(
  'suggestions',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    userId: uuid('user_id')
      .references(() => users.id, { onDelete: 'cascade' })
      .notNull(),
    categorySlug: varchar('category_slug', { length: 40 })
      .references(() => categories.slug, {
        onDelete: 'restrict',
        onUpdate: 'cascade',
      })
      .notNull(),
    title: varchar('title', { length: 120 }).notNull(),
    description: varchar('description', { length: 500 }).notNull(),
    imageUrl: text('image_url'),
    externalLinks: text('external_links')
      .array()
      .default(sql`'{}'::text[]`)
      .notNull(),
    tags: text('tags')
      .array()
      .default(sql`'{}'::text[]`)
      .notNull(),
    likesCount: integer('likes_count').default(0).notNull(),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    check('suggestions_likes_count_non_negative', sql`${table.likesCount} >= 0`),
    // Cursor-based pagination indexes
    index('idx_suggestions_latest').on(table.createdAt.desc(), table.id.desc()),
    index('idx_suggestions_top').on(table.likesCount.desc(), table.id.desc()),
    index('idx_suggestions_cat_latest').on(
      table.categorySlug,
      table.createdAt.desc(),
      table.id.desc()
    ),
    index('idx_suggestions_cat_top').on(
      table.categorySlug,
      table.likesCount.desc(),
      table.id.desc()
    ),
    index('idx_suggestions_user_latest').on(
      table.userId,
      table.createdAt.desc(),
      table.id.desc()
    ),
    // GIN index for fast tag filtering
    index('idx_suggestions_tags_gin').using('gin', table.tags),
  ]
);

// 4. Likes
export const likes = pgTable(
  'likes',
  {
    userId: uuid('user_id')
      .references(() => users.id, { onDelete: 'cascade' })
      .notNull(),
    suggestionId: uuid('suggestion_id')
      .references(() => suggestions.id, { onDelete: 'cascade' })
      .notNull(),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    primaryKey({ columns: [table.userId, table.suggestionId] }),
    index('idx_likes_suggestion').on(table.suggestionId),
  ]
);

// 5. Bookmarks
export const bookmarks = pgTable(
  'bookmarks',
  {
    userId: uuid('user_id')
      .references(() => users.id, { onDelete: 'cascade' })
      .notNull(),
    suggestionId: uuid('suggestion_id')
      .references(() => suggestions.id, { onDelete: 'cascade' })
      .notNull(),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    primaryKey({ columns: [table.userId, table.suggestionId] }),
    index('idx_bookmarks_user_recent').on(table.userId, table.createdAt.desc()),
  ]
);

// 6. Follows (self-referencing N:M)
export const follows = pgTable(
  'follows',
  {
    followerId: uuid('follower_id')
      .references(() => users.id, { onDelete: 'cascade' })
      .notNull(),
    followingId: uuid('following_id')
      .references(() => users.id, { onDelete: 'cascade' })
      .notNull(),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    primaryKey({ columns: [table.followerId, table.followingId] }),
    check('no_self_follow', sql`${table.followerId} <> ${table.followingId}`),
    index('idx_follows_following').on(table.followingId, table.createdAt.desc()),
  ]
);

// Inferred Types
export type User = typeof users.$inferSelect;
export type NewUser = typeof users.$inferInsert;

export type Category = typeof categories.$inferSelect;
export type NewCategory = typeof categories.$inferInsert;

export type Suggestion = typeof suggestions.$inferSelect;
export type NewSuggestion = typeof suggestions.$inferInsert;

export type Like = typeof likes.$inferSelect;
export type Bookmark = typeof bookmarks.$inferSelect;
export type Follow = typeof follows.$inferSelect;
