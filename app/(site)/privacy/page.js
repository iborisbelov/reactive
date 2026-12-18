import LegalPage, { LEGAL } from '../legal';
export const metadata = { title: 'Privacy Policy', description: 'How Reactive collects, uses and protects your data, projects and payment information.', alternates: { canonical: '/privacy' }, openGraph: { title: 'Privacy Policy', description: 'How Reactive collects, uses and protects your data, projects and payment information.', url: '/privacy' } };

export default function Privacy() {
  return (
    <LegalPage eyebrow="Legal" title="Privacy Policy">
      <p>{LEGAL.entity} (“we”) is the controller of personal data processed through reactive.to. This policy explains what we collect, why, and your choices. Contact: {LEGAL.email}.</p>
      <h2>What we collect</h2>
      <ul>
        <li><b>Projects you upload</b> and their converted output, to run the conversion, show the preview and deliver the download.</li>
        <li><b>Account data</b>: email address, optional name, sign-in methods used, notification preference.</li>
        <li><b>Payment data</b>: handled by Stripe. We receive the payment status, customer and subscription IDs and your email; we never see full card numbers.</li>
        <li><b>Technical data</b>: a session cookie and standard server logs (IP address, browser, time) for security and debugging.</li>
      </ul>
      <h2>Why (legal bases)</h2>
      <p>To provide the Service you asked for (contract), to keep it secure and prevent abuse (legitimate interest), to meet tax and accounting duties (legal obligation), and to send product updates only if you leave them on (consent, which you can withdraw in Account → Notifications).</p>
      <h2>Who processes it for us</h2>
      <ul>
        <li><b>Stripe</b>: payments and subscriptions.</li>
        <li><b>Google</b>: sign-in, only if you choose “Continue with Google”.</li>
        <li><b>Namecheap</b>: email hosting and delivery of sign-in emails.</li>
        <li><b>Groq</b>: runs the AI editor. When you ask for a change, the relevant converted files and your instruction are sent to Groq to generate the edit; Groq does not use them to train models.</li>
        <li><b>Hostinger</b>: servers and storage.</li>
        <li><b>Expo (Snack)</b>: only when you choose “Show QR code” for the phone preview. We upload a compiled, minified bundle of the converted app and its images to Expo Snack so Expo Go can run it. Anyone with that link can open the preview; anonymous Snacks stop loading after 30 days. Your original upload is never sent.</li>
      </ul>
      <p>Some processors are outside your country; transfers rely on standard contractual clauses or equivalent safeguards. We do not sell personal data and do not use your code to train AI models.</p>
      <h2>How long we keep it</h2>
      <p>Projects and account data are kept until you delete them or your account. Payment records are kept as long as tax law requires. Server logs are kept for up to 30 days.</p>
      <h2>Your rights</h2>
      <p>You can access and download your data (Account → Download my data), correct it, delete your account (Account → Delete account), object to or restrict processing, and complain to your data protection authority (in Canada, the Office of the Privacy Commissioner of Canada; in Alberta, the Office of the Information and Privacy Commissioner). For anything else, write to {LEGAL.email}.</p>
      <h2>Cookies</h2>
      <p>We only use cookies needed to run the Service. See the <a href="/cookies">Cookie Policy</a>.</p>
    </LegalPage>
  );
}
