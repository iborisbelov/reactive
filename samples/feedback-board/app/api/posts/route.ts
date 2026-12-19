import { NextResponse } from 'next/server';
import { CATEGORIES, createPost, getPosts, type Sort } from '@/lib/posts';

export async function GET(req: Request) {
  const sort = (new URL(req.url).searchParams.get('sort') ?? 'top') as Sort;
  return NextResponse.json(await getPosts(sort));
}

export async function POST(req: Request) {
  const { title, body, category } = await req.json();
  if (typeof title !== 'string' || title.trim().length < 4) return NextResponse.json({ error: 'Title needs at least 4 characters' }, { status: 400 });
  const post = await createPost({ title: title.trim(), body: String(body ?? ''), category: CATEGORIES.includes(category) ? category : 'Feature' });
  return NextResponse.json(post, { status: 201 });
}
