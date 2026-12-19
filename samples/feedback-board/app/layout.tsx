import type { Metadata } from 'next';
import Link from 'next/link';
import { Inter } from 'next/font/google';
import './globals.css';

const inter = Inter({ subsets: ['latin'] });

export const metadata: Metadata = { title: 'Feedback board', description: 'Vote on what we build next' };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className={`${inter.className} bg-stone-50 text-stone-900`}>
        <header className="border-b border-stone-200 bg-white">
          <div className="mx-auto flex max-w-2xl items-center justify-between px-4 py-3">
            <Link href="/" className="text-lg font-bold">{process.env.NEXT_PUBLIC_APP_NAME ?? 'Feedback'}</Link>
            <Link href="/new" className="rounded-lg bg-stone-900 px-3 py-2 text-sm font-semibold text-white">New post</Link>
          </div>
        </header>
        <main className="mx-auto w-full max-w-2xl px-4 py-6">{children}</main>
      </body>
    </html>
  );
}
