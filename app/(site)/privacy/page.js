import LegalPage, { LEGAL } from '../legal';
export const metadata = { title: 'Privacy Policy', description: 'How Reactive collects, uses and protects your data and projects.', alternates: { canonical: '/privacy' }, openGraph: { title: 'Privacy Policy', description: 'How Reactive collects, uses and protects your data and projects.', url: '/privacy' } };

export default function Privacy() {
  return (
    <LegalPage eyebrow="Legal" title="Privacy Policy">
      <p>{LEGAL.entity} (“we”) is the controller of personal data processed through reactive.to. This policy explains what we collect, why, and your choices. Contact: {LEGAL.email}.</p>
      <h2>What we collect</h2>
      <ul>
        <li><b>Projects you upload</b> and their converted output, to run the conversion, show the preview and deliver the download.</li>
        <li><b>Technical data</b>: a session cookie and standard server logs (IP address, browser, time) for security and debugging.</li>
      </ul>
      <h2>Why (legal bases)</h2>
      <p>To provide the Service you asked for (contract), and to keep it secure and prevent abuse (legitimate interest).</p>
      <h2>Who processes it for us</h2>
      <ul>
        <li><b>Namecheap</b>: email hosting, when you write to us.</li>
        <li><b>Hostinger</b>: servers and storage.</li>
        <li><b>Expo (Snack)</b>: only when you choose “Show QR code” for the phone preview. We upload a compiled, minified bundle of the converted app and its images to Expo Snack so Expo Go can run it. Anyone with that link can open the preview; anonymous Snacks stop loading after 30 days. Your original upload is never sent.</li>
      </ul>
      <p>Some processors are outside your country; transfers rely on standard contractual clauses or equivalent safeguards. We do not sell personal data and do not use your code to train AI models.</p>
      <h2>How long we keep it</h2>
      <p>Projects are kept until you delete them from the dashboard. Server logs are kept for up to 30 days.</p>
      <h2>Your rights</h2>
      <p>You can access, correct or delete your data, object to or restrict processing, and complain to your data protection authority (in Canada, the Office of the Privacy Commissioner of Canada; in Alberta, the Office of the Information and Privacy Commissioner). You can download and delete projects yourself in the dashboard; for anything else, write to {LEGAL.email}.</p>
      <h2>Cookies</h2>
      <p>We only use cookies needed to run the Service. See the <a href="/cookies">Cookie Policy</a>.</p>
    </LegalPage>
  );
}
