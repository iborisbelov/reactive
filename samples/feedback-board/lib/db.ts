import 'server-only';
import { Pool } from 'pg';

// Direct Postgres connection, server side only.
const pool = new Pool({ connectionString: process.env.DATABASE_URL });

let ready: Promise<void> | null = null;

async function migrate() {
  await pool.query(`
    create table if not exists posts (
      id serial primary key,
      title text not null,
      body text not null default '',
      category text not null default 'Feature',
      votes integer not null default 0,
      created_at timestamptz not null default now()
    );
    create table if not exists comments (
      id serial primary key,
      post_id integer not null references posts(id) on delete cascade,
      author text not null,
      body text not null,
      created_at timestamptz not null default now()
    );
  `);
  const { rows } = await pool.query('select count(*)::int as n from posts');
  if (rows[0].n === 0) {
    await pool.query(`
      insert into posts (title, body, category, votes, created_at) values
        ('Dark mode', 'Please add a dark theme for night owls.', 'Feature', 42, now() - interval '3 days'),
        ('Export to CSV', 'I need to export my boards to a spreadsheet.', 'Feature', 17, now() - interval '1 day'),
        ('Login link expires too fast', 'The magic link expires before I open my mail.', 'Bug', 9, now() - interval '5 hours');
      insert into comments (post_id, author, body) values (1, 'Maya', 'Yes please, my eyes!'), (1, 'Tom', 'Would love this on mobile too.');
    `);
  }
}

export async function query<T = Record<string, unknown>>(text: string, params: unknown[] = []): Promise<T[]> {
  ready ??= migrate();
  await ready;
  const result = await pool.query(text, params);
  return result.rows as T[];
}
