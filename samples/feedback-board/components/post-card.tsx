import Link from 'next/link';
import type { Post } from '@/lib/posts';
import VoteButton from './vote-button';

export default function PostCard({ post }: { post: Post }) {
  return (
    <div className="flex gap-4 rounded-xl border border-stone-200 bg-white p-4">
      <VoteButton postId={post.id} votes={post.votes} />
      <div className="flex-1">
        <span className="text-xs font-semibold uppercase text-stone-500">{post.category}</span>
        <Link href={`/posts/${post.id}`} className="block text-lg font-semibold">{post.title}</Link>
        <p className="text-sm text-stone-600">{post.body}</p>
        <p className="mt-2 text-xs text-stone-400">{post.comment_count} comments · {post.created_at.toLocaleDateString()}</p>
      </div>
    </div>
  );
}
