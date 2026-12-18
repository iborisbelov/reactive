// Shared layout for the legal pages. Company details come from env so they are set once:
// LEGAL_ENTITY, LEGAL_ADDRESS, SUPPORT_EMAIL. Until they are, the pages show bracketed placeholders.
export const LEGAL = {
  entity: process.env.LEGAL_ENTITY || '[Legal entity name]',
  address: process.env.LEGAL_ADDRESS || '[Registered address]',
  email: process.env.SUPPORT_EMAIL || 'support@reactive.to',
  updated: 'December 18, 2026',
};

export default function LegalPage({ eyebrow, title, children }) {
  return (
    <main className="container legal">
      <div className="eyebrow">{eyebrow}</div>
      <h1 className="h2">{title}</h1>
      <p className="label legal-date">Last updated {LEGAL.updated}</p>
      <nav className="legal-nav"><a href="/terms">Terms</a><a href="/privacy">Privacy</a><a href="/refunds">Refunds</a><a href="/cookies">Cookies</a></nav>
      <div className="legal-body">{children}</div>
    </main>
  );
}
