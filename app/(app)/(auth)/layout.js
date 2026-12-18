import { siteUrl } from '@/lib/web/urls.mjs';
import Wordmark from '@/app/wordmark';

// Centered auth screen: logo on top, the card in the middle, legal links at the bottom.
export default function AuthLayout({ children }) {
  const s = siteUrl();
  return (
    <div className="auth-page">
      <header className="auth-top"><a href={s} aria-label="reactive.to"><Wordmark /></a></header>
      <main className="auth-main">{children}</main>
      <footer className="auth-legal">
        <a href={`${s}/terms`}>Terms</a><a href={`${s}/privacy`}>Privacy</a><a href={`${s}/refunds`}>Refunds</a><a href={`${s}/cookies`}>Cookies</a>
        <span>© {new Date().getFullYear()} 612 Agency Inc.</span>
      </footer>
    </div>
  );
}
