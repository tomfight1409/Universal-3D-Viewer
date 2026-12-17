import { sqliteTable, text, integer, index } from 'drizzle-orm/sqlite-core';
export const models = sqliteTable('models',{
  id:text('id').primaryKey(),
  title:text('title').notNull(),
  folder:text('folder').notNull(),
  created:integer('created').notNull(),
  state:text('state').notNull(),
  triangles:integer('triangles').notNull(),
  sizes:text('sizes').notNull(),
  dimensions:text('dimensions').notNull(),
  access:text('access').notNull(),
  token:text('token').notNull().unique(),
  verifier:text('verifier'),
  expiry:integer('expiry').notNull().default(0),
  revision:integer('revision').notNull().default(1),
  window:integer('window').notNull().default(0),
  tries:integer('tries').notNull().default(0),
},t=>[index('gallery').on(t.state,t.access,t.created)]);
export const attempts = sqliteTable('attempts',{
  bucket:text('bucket').primaryKey(),
  slot:integer('slot').notNull(),
  n:integer('n').notNull(),
},t=>[index('timeslot').on(t.slot)]);
