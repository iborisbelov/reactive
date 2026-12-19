'use client';

import { useActionState, useEffect, useRef } from 'react';
import { useFormStatus } from 'react-dom';
import { addComment, type CommentState } from '@/app/actions';

function Submit() {
  const { pending } = useFormStatus();
  return (
    <button type="submit" disabled={pending} className="self-start rounded-lg bg-stone-900 px-4 py-2 text-sm font-semibold text-white">
      {pending ? 'Posting…' : 'Post comment'}
    </button>
  );
}

export default function CommentForm({ postId }: { postId: number }) {
  const [state, formAction] = useActionState<CommentState, FormData>(addComment, { error: null, ok: 0 });
  const formRef = useRef<HTMLFormElement>(null);

  useEffect(() => { if (state.ok) formRef.current?.reset(); }, [state.ok]);

  return (
    <form ref={formRef} action={formAction} className="mt-4 flex flex-col gap-2">
      <input type="hidden" name="postId" value={postId} />
      <input name="author" placeholder="Your name" className="rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm" />
      <textarea name="body" placeholder="Add a comment" rows={3} className="rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm" />
      {state.error && <p className="text-sm text-red-600">{state.error}</p>}
      <Submit />
    </form>
  );
}
