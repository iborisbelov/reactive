import Link from 'next/link';
import { CATEGORIES, getPosts, type Sort } from '@/lib/posts';
import PostCard from '@/components/post-card';

export const dynamic = 'force-dynamic';

const SORTS = [{ id: 'top', label: 'Top' }, { id: 'new', label: 'New' }];

export default async function Home({ searchParams }: { searchParams: Promise<{ sort?: string; category?: string }> }) {
  const { sort = 'top', category } = await searchParams;
  const posts = await getPosts(sort as Sort, category);
  const total = posts.reduce((n, p) => n + p.votes, 0);
  const href = (s: string, c?: string) => `/?sort=${s}${c ? `&category=${c}` : ''}`;

  return (
    <div>
      <div className="mb-4 flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">{category ? `${category} ideas` : 'All ideas'}</h1>
          <p className="text-sm text-stone-500">{posts.length} posts · {total} votes</p>
        </div>
        <div className="flex gap-1 rounded-lg bg-stone-200 p-1">
          {SORTS.map(s => (
            <Link key={s.id} href={href(s.id, category)} className={s.id === sort ? 'rounded-md bg-white px-3 py-1 text-sm font-semibold' : 'rounded-md px-3 py-1 text-sm text-stone-500'}>
              {s.label}
            </Link>
          ))}
        </div>
      </div>
      <div className="mb-4 flex flex-wrap gap-2">
        <Link href={href(sort)} className={!category ? 'rounded-full bg-stone-900 px-3 py-1 text-sm text-white' : 'rounded-full border border-stone-300 px-3 py-1 text-sm'}>All</Link>
        {CATEGORIES.map(c => (
          <Link key={c} href={href(sort, c)} className={c === category ? 'rounded-full bg-stone-900 px-3 py-1 text-sm text-white' : 'rounded-full border border-stone-300 px-3 py-1 text-sm'}>{c}</Link>
        ))}
      </div>
      {posts.length === 0 ? (
        <p className="py-10 text-center text-stone-500">No posts yet.</p>
      ) : (
        <div className="flex flex-col gap-3">
          {posts.map(post => <PostCard key={post.id} post={post} />)}
        </div>
      )}
    </div>
  );
}
