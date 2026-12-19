'use client';

import { useOptimistic, useTransition } from 'react';
import { upvote } from '@/app/actions';

export default function VoteButton({ postId, votes }: { postId: number; votes: number }) {
  const [optimisticVotes, addVote] = useOptimistic(votes, (v: number, n: number) => v + n);
  const [pending, startTransition] = useTransition();

  return (
    <button
      onClick={() => startTransition(async () => { addVote(1); await upvote(postId); })}
      disabled={pending}
      className="flex h-16 w-14 flex-col items-center justify-center rounded-lg border border-stone-200 bg-stone-50"
    >
      <span className="text-xs text-stone-500">▲</span>
      <span className="font-bold">{optimisticVotes}</span>
    </button>
  );
}
