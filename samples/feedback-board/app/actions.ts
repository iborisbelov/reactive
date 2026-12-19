'use server';

import { revalidatePath } from 'next/cache';
import * as posts from '@/lib/posts';

export async function upvote(postId: number) {
  await posts.upvote(postId);
  revalidatePath('/');
  revalidatePath(`/posts/${postId}`);
}

export type CommentState = { error: string | null; ok: number };

export async function addComment(prev: CommentState, formData: FormData): Promise<CommentState> {
  const postId = Number(formData.get('postId'));
  const author = String(formData.get('author') || '').trim() || 'Anonymous';
  const body = String(formData.get('body') || '').trim();
  if (body.length < 3) return { error: 'Comment is too short', ok: prev.ok };
  await posts.addComment(postId, author, body);
  revalidatePath(`/posts/${postId}`);
  return { error: null, ok: prev.ok + 1 };
}
