import Link from 'next/link';

export default function NotFound() {
  return (
    <div className="py-16 text-center">
      <h1 className="text-xl font-bold">Not found</h1>
      <p className="mt-2 text-stone-500">This post does not exist or was removed.</p>
      <Link href="/" className="mt-4 inline-block font-semibold text-violet-600">Back to the board</Link>
    </div>
  );
}
