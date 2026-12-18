import LegalPage from '../legal';
export const metadata = { title: 'Cookie Policy', description: 'The only cookies Reactive uses: strictly necessary ones.', alternates: { canonical: '/cookies' }, openGraph: { title: 'Cookie Policy', description: 'The only cookies Reactive uses: strictly necessary ones.', url: '/cookies' } };

export default function Cookies() {
  return (
    <LegalPage eyebrow="Legal" title="Cookie Policy">
      <p>reactive.to uses only cookies that are strictly necessary to run the Service. We don't use advertising or analytics cookies, so there is no cookie banner.</p>
      <table className="legal-table"><thead><tr><th>Name</th><th>Purpose</th><th>Lifetime</th></tr></thead><tbody>
        <tr><td><code>rid</code></td><td>Keeps your projects, purchases and signed-in account together in this browser.</td><td>1 year</td></tr>
        <tr><td><code>g_state</code></td><td>Protects “Continue with Google” against forged sign-in requests.</td><td>10 minutes</td></tr>
      </tbody></table>
      <p>Stripe sets its own cookies on the checkout page to prevent fraud; see Stripe's privacy policy. You can delete cookies in your browser at any time; you will then be signed out.</p>
    </LegalPage>
  );
}
