import LegalPage from '../legal';
export const metadata = { title: 'Cookie Policy', description: 'The only cookies Reactive uses: strictly necessary ones.', alternates: { canonical: '/cookies' }, openGraph: { title: 'Cookie Policy', description: 'The only cookies Reactive uses: strictly necessary ones.', url: '/cookies' } };

export default function Cookies() {
  return (
    <LegalPage eyebrow="Legal" title="Cookie Policy">
      <p>reactive.to uses only cookies that are strictly necessary to run the Service. We don't use advertising or analytics cookies, so there is no cookie banner.</p>
      <table className="legal-table"><thead><tr><th>Name</th><th>Purpose</th><th>Lifetime</th></tr></thead><tbody>
        <tr><td><code>rid</code></td><td>Connects your projects to this browser.</td><td>1 year</td></tr>
        <tr><td><code>side</code></td><td>Remembers whether the dashboard sidebar is collapsed.</td><td>1 year</td></tr>
      </tbody></table>
      <p>You can delete cookies in your browser at any time. Your projects will then no longer open from this browser, so download them first.</p>
    </LegalPage>
  );
}
