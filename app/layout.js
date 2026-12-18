import { JetBrains_Mono } from 'next/font/google';
import Link from 'next/link';
import { getOwner } from '@/lib/web/owner.mjs';
import { getUserByOwner } from '@/lib/web/auth.mjs';
import './globals.css';

const mono = JetBrains_Mono({ subsets: ['latin'], variable: '--font-mono' });

export const metadata = {
  title: 'reactive.to — #1 AI Converter: React to React Native',
  description: 'Upload a React web project, get a working Expo / React Native app. Preview it in the browser before you pay.',
};

export default async function RootLayout({ children }) {
  const user = getUserByOwner(await getOwner());
  return (
    <html lang="en" className={mono.variable}>
      <body>
        <div className="announce"><i /><a href="/#pricing">Preview free. Pay only when you download ↗</a></div>
        <nav className="nav">
          <div className="container nav-inner">
            <Link href="/" className="logo" aria-label="reactive.to home">
              <span className="wordmark"><span className="mark" aria-hidden="true"><i /><b /><i /></span>REACTIVE</span>
            </Link>
            <div className="nav-right">
              <div className="nav-links">
                <a href="/#how">How it works</a>
                <a href="/#demo">Demo</a>
                <a href="/#pricing">Pricing</a>
                <a href="/#faq">FAQ</a>
              </div>
              <a className="nav-account" href="/account">{user ? 'Account' : 'Sign in'}</a>
              <a href="/#upload" className="btn btn-primary btn-sm">Convert a project</a>
            </div>
          </div>
        </nav>
        {children}
        <footer className="footer">
          <div className="container footer-inner">
            <span className="wordmark wordmark-sm"><span className="mark" aria-hidden="true"><i /><b /><i /></span>REACTIVE</span>
            <nav className="footer-links"><a href="/terms">Terms</a><a href="/privacy">Privacy</a><a href="/refunds">Refunds</a><a href="/cookies">Cookies</a><a href="mailto:support@reactive.to">Support</a></nav>
            <span className="label">© {new Date().getFullYear()} reactive.to / React → React Native</span>
          </div>
        </footer>
      </body>
    </html>
  );
}
