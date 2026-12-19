import Link from 'next/link';
import { notFound } from 'next/navigation';
import { getComments, getPost } from '@/lib/posts';
import VoteButton from '@/components/vote-button';
import CommentForm from '@/components/comment-form';

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }) {
  const post = await getPost(Number((await params).id));
  return { title: post?.title ?? 'Not found' };
}

export default async function PostPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const post = await getPost(Number(id));
  if (!post) notFound();
  const comments = await getComments(post.id);

  return (
    <article>
      <Link href="/" className="text-sm font-semibold text-violet-600">← All posts</Link>
      <div className="mt-3 flex gap-4 rounded-xl border border-stone-200 bg-white p-4">
        <VoteButton postId={post.id} votes={post.votes} />
        <div className="flex-1">
          <span className="text-xs font-semibold uppercase text-stone-500">{post.category}</span>
          <h1 className="text-xl font-bold">{post.title}</h1>
          <p className="mt-2 text-stone-700">{post.body}</p>
          <p className="mt-3 text-xs text-stone-400">Posted {post.created_at.toLocaleDateString()}</p>
        </div>
      </div>
      <h2 className="mb-2 mt-6 font-semibold">{comments.length} comments</h2>
      <ul className="flex flex-col gap-2">
        {comments.map(c => (
          <li key={c.id} className="rounded-lg bg-white p-3">
            <p className="text-sm font-semibold">{c.author}</p>
            <p className="text-sm text-stone-700">{c.body}</p>
          </li>
        ))}
      </ul>
      <CommentForm postId={post.id} />
    </article>
  );
}
