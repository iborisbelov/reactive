import { query } from './db';

export type Sort = 'top' | 'new';
export type Post = { id: number; title: string; body: string; category: string; votes: number; created_at: Date; comment_count: number };
export type Comment = { id: number; post_id: number; author: string; body: string; created_at: Date };

export const CATEGORIES = ['Feature', 'Bug', 'Improvement'];

export async function getPosts(sort: Sort = 'top', category?: string) {
  const order = sort === 'new' ? 'p.created_at desc' : 'p.votes desc, p.created_at desc';
  return query<Post>(
    `select p.*, (select count(*)::int from comments c where c.post_id = p.id) as comment_count
       from posts p where ($1::text is null or p.category = $1) order by ${order}`,
    [category ?? null],
  );
}

export async function getPost(id: number) {
  if (!Number.isInteger(id)) return null;
  const rows = await query<Post>('select p.*, 0 as comment_count from posts p where p.id = $1', [id]);
  return rows[0] ?? null;
}

export const getComments = (postId: number) =>
  query<Comment>('select * from comments where post_id = $1 order by created_at asc', [postId]);

export async function createPost(input: { title: string; body: string; category: string }) {
  const rows = await query<Post>('insert into posts (title, body, category) values ($1, $2, $3) returning *', [input.title, input.body, input.category]);
  return rows[0];
}

export async function addComment(postId: number, author: string, body: string) {
  await query('insert into comments (post_id, author, body) values ($1, $2, $3)', [postId, author, body]);
}

export async function upvote(postId: number) {
  await query('update posts set votes = votes + 1 where id = $1', [postId]);
}
