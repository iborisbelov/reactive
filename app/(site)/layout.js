import Link from 'next/link';
import { appUrl } from '@/lib/web/urls.mjs';
import { REPO_URL } from '@/lib/web/seo.mjs';
import Wordmark from '../wordmark';
import GitHubStar from '../github-star';

// Marketing site: announcement bar, nav, footer.
export default function SiteLayout({ children }) {
  return (
    <>
      <div className="announce"><i /><a href={REPO_URL} target="_blank" rel="noreferrer">Reactive is free and open source ↗</a></div>
      <nav className="nav">
        <div className="container nav-inner">
          <Link href="/" className="logo" aria-label="reactive.to home"><Wordmark /></Link>
          <div className="nav-right">
            <div className="nav-links">
              <a href="/#how">How it works</a>
              <a href="/#demo">Demo</a>
              <a href="/#faq">FAQ</a>
            </div>
            <a className="nav-account" href={`${appUrl()}/dashboard`}>Dashboard</a>
            <GitHubStar />
            <a href="/#upload" className="btn btn-primary btn-sm"><span>Convert<span className="hide-sm"> a project</span></span></a>
          </div>
        </div>
      </nav>
      {children}
      <footer className="footer">
        <div className="container footer-inner">
          <Wordmark small />
          <nav className="footer-links"><a href={`${appUrl()}/dashboard`}>Dashboard</a><a href="/terms">Terms</a><a href="/privacy">Privacy</a><a href="/guides/publish">Publish guide</a><a href="/cookies">Cookies</a><a href={REPO_URL} target="_blank" rel="noreferrer">GitHub</a><a href="mailto:support@reactive.to">Support</a></nav>
          <span className="label">© {new Date().getFullYear()} Reactive</span>
        </div>
      </footer>
    </>
  );
}
