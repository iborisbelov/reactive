// Shared layout for the legal pages. Company details come from env so they are set once:
// LEGAL_ENTITY, LEGAL_ADDRESS, SUPPORT_EMAIL (defaults below are the operating company).
export const LEGAL = {
  entity: process.env.LEGAL_ENTITY || '612 Agency Inc.',
  address: process.env.LEGAL_ADDRESS || '108 Waterfront Ct SW, Calgary, AB, Canada',
  email: process.env.SUPPORT_EMAIL || 'support@reactive.to',
  updated: 'December 18, 2026',
  jurisdiction: 'the Province of Alberta and the federal laws of Canada that apply there',
  courts: 'the courts of Calgary, Alberta',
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
