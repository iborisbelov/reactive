import Link from 'next/link';
import { getOwner } from '@/lib/web/owner.mjs';
import { getUserByOwner } from '@/lib/web/auth.mjs';
import { appUrl } from '@/lib/web/urls.mjs';
import Wordmark from '../wordmark';

// Marketing site: announcement bar, nav, footer.
export default async function SiteLayout({ children }) {
  const user = getUserByOwner(await getOwner());
  return (
    <>
      <div className="announce"><i /><a href="/#pricing">Preview free. Pay only when you download ↗</a></div>
      <nav className="nav">
        <div className="container nav-inner">
          <Link href="/" className="logo" aria-label="reactive.to home"><Wordmark /></Link>
          <div className="nav-right">
            <div className="nav-links">
              <a href="/#how">How it works</a>
              <a href="/#demo">Demo</a>
              <a href="/#pricing">Pricing</a>
              <a href="/#faq">FAQ</a>
            </div>
            <a className="nav-account" href={`${appUrl()}${user ? '/dashboard' : '/login'}`}>{user ? 'Dashboard' : 'Sign in'}</a>
            <a href="/#upload" className="btn btn-primary btn-sm">Convert<span className="hide-sm"> a project</span></a>
          </div>
        </div>
      </nav>
      {children}
      <footer className="footer">
        <div className="container footer-inner">
          <Wordmark small />
          <nav className="footer-links"><a href="/terms">Terms</a><a href="/privacy">Privacy</a><a href="/guides/publish">Publish guide</a><a href="/refunds">Refunds</a><a href="/cookies">Cookies</a><a href="mailto:support@reactive.to">Support</a></nav>
          <span className="label">© {new Date().getFullYear()} Reactive</span>
        </div>
      </footer>
    </>
  );
}
