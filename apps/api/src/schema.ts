import type { Level, Mode, Move, State } from '@moose/game';
import type { Pace, Portrait, Prefs } from '@moose/shared';
import { index, integer, primaryKey, sqliteTable, text } from 'drizzle-orm/sqlite-core';

const bool = (n: string) => integer(n, { mode: 'boolean' });
const date = (n: string) => integer(n, { mode: 'timestamp_ms' });

/* ---------- accounts (shape set by Better Auth, plus our own columns) ---------- */
export const user = sqliteTable('user', {
  id: text('id').primaryKey(), name: text('name').notNull(), email: text('email').notNull().unique(), emailVerified: bool('email_verified').notNull().default(false), image: text('image'), isAnonymous: bool('is_anonymous').default(false),
  createdAt: date('created_at').notNull(), updatedAt: date('updated_at').notNull(),
  title: text('title').notNull().default('Just Moose'), portrait: text('portrait', { mode: 'json' }).$type<Portrait>(), prefs: text('prefs', { mode: 'json' }).$type<Partial<Prefs>>(), friendCode: text('friend_code').unique(), seenAt: integer('seen_at').notNull().default(0),
});
export const session = sqliteTable('session', { id: text('id').primaryKey(), expiresAt: date('expires_at').notNull(), token: text('token').notNull().unique(), createdAt: date('created_at').notNull(), updatedAt: date('updated_at').notNull(), ipAddress: text('ip_address'), userAgent: text('user_agent'), userId: text('user_id').notNull().references(() => user.id, { onDelete: 'cascade' }) }, (t) => [index('session_user').on(t.userId)]);
export const account = sqliteTable('account', { id: text('id').primaryKey(), accountId: text('account_id').notNull(), providerId: text('provider_id').notNull(), userId: text('user_id').notNull().references(() => user.id, { onDelete: 'cascade' }), accessToken: text('access_token'), refreshToken: text('refresh_token'), idToken: text('id_token'), accessTokenExpiresAt: date('access_token_expires_at'), refreshTokenExpiresAt: date('refresh_token_expires_at'), scope: text('scope'), password: text('password'), createdAt: date('created_at').notNull(), updatedAt: date('updated_at').notNull() }, (t) => [index('account_user').on(t.userId)]);
export const verification = sqliteTable('verification', { id: text('id').primaryKey(), identifier: text('identifier').notNull(), value: text('value').notNull(), expiresAt: date('expires_at').notNull(), createdAt: date('created_at'), updatedAt: date('updated_at') }, (t) => [index('verification_identifier').on(t.identifier)]);
export const rateLimit = sqliteTable('rate_limit', { id: text('id').primaryKey(), key: text('key').notNull().unique(), count: integer('count').notNull(), lastRequest: integer('last_request').notNull() });
/** How many emails went out lately, by address, by visitor and in all. */
export const mailLimit = sqliteTable('mail_limit', { key: text('key').primaryKey(), count: integer('count').notNull(), until: integer('until').notNull() });

/* ---------- the game ---------- */
export const game = sqliteTable('game', {
  id: text('id').primaryKey(), code: text('code').notNull().unique(), name: text('name').notNull(), hostId: text('host_id').references(() => user.id, { onDelete: 'set null' }),
  status: text('status').$type<'lobby' | 'active' | 'done'>().notNull(), mode: text('mode').$type<Mode>().notNull(), pace: text('pace').$type<Pace>().notNull(), size: integer('size').notNull(), again: bool('again').notNull(), fillBots: bool('fill_bots').notNull(), level: text('level').$type<Level>().notNull(),
  seed: integer('seed').notNull(), /** Number of moves played. */ version: integer('version').notNull().default(0), state: text('state', { mode: 'json' }).$type<State>(),
  /** When the butler steps in. */ deadline: integer('deadline'), /** When to alert whoever's turn it is, and whether that is the reminder. */ alertAt: integer('alert_at'), nudge: bool('nudge').notNull().default(false),
  honk: text('honk', { mode: 'json' }).$type<{ seat: number; text: string; at: number }>(), nextId: text('next_id'), nextAt: integer('next_at'),
  createdAt: integer('created_at').notNull(), updatedAt: integer('updated_at').notNull(),
}, (t) => [index('game_deadline').on(t.deadline), index('game_alert').on(t.alertAt), index('game_next').on(t.nextAt)]);

export const seat = sqliteTable('seat', {
  gameId: text('game_id').notNull().references(() => game.id, { onDelete: 'cascade' }), idx: integer('idx').notNull(), userId: text('user_id').references(() => user.id, { onDelete: 'set null' }),
  /** Set for computer players. */ bot: text('bot').$type<Level>(), name: text('name').notNull(), title: text('title').notNull(), portrait: text('portrait', { mode: 'json' }).$type<Portrait>().notNull(),
  /** Turns missed in a row. The butler takes over for good at three, until they come back. */ missed: integer('missed').notNull().default(0), seenAt: integer('seen_at').notNull().default(0),
}, (t) => [primaryKey({ columns: [t.gameId, t.idx] }), index('seat_user').on(t.userId)]);

/** Every move, in order. The key makes two racing moves collide instead of both landing. */
export const move = sqliteTable('move', { gameId: text('game_id').notNull().references(() => game.id, { onDelete: 'cascade' }), seq: integer('seq').notNull(), move: text('move', { mode: 'json' }).$type<Move>().notNull(), by: text('by').$type<'human' | 'bot' | 'butler'>().notNull(), at: integer('at').notNull() }, (t) => [primaryKey({ columns: [t.gameId, t.seq] })]);

export const friendship = sqliteTable('friendship', { userId: text('user_id').notNull().references(() => user.id, { onDelete: 'cascade' }), friendId: text('friend_id').notNull().references(() => user.id, { onDelete: 'cascade' }) }, (t) => [primaryKey({ columns: [t.userId, t.friendId] })]);
export const invite = sqliteTable('invite', { gameId: text('game_id').notNull().references(() => game.id, { onDelete: 'cascade' }), userId: text('user_id').notNull().references(() => user.id, { onDelete: 'cascade' }), fromName: text('from_name').notNull() }, (t) => [primaryKey({ columns: [t.gameId, t.userId] }), index('invite_user').on(t.userId)]);
export const push = sqliteTable('push', { endpoint: text('endpoint').primaryKey(), userId: text('user_id').notNull().references(() => user.id, { onDelete: 'cascade' }), p256dh: text('p256dh').notNull(), auth: text('auth').notNull() }, (t) => [index('push_user').on(t.userId)]);
