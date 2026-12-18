import LegalPage, { LEGAL } from '../legal';
export const metadata = { title: 'Terms of Service', description: 'The terms for using Reactive, the React to React Native converter by 612 Agency Inc.', alternates: { canonical: '/terms' }, openGraph: { title: 'Terms of Service', description: 'The terms for using Reactive, the React to React Native converter by 612 Agency Inc.', url: '/terms' } };

export default function Terms() {
  return (
    <LegalPage eyebrow="Legal" title="Terms of Service">
      <p>These terms govern your use of reactive.to (the “Service”), operated by {LEGAL.entity}, {LEGAL.address} (“we”, “us”). By uploading a project, creating an account or paying, you accept them.</p>
      <h2>1. The Service</h2>
      <p>reactive.to converts React web projects you upload into React Native (Expo) projects. You can preview the result in your browser for free and buy the full source code per project or with a Pro subscription. Conversion is automated and covers common patterns; it does not guarantee that every project converts completely or works without manual changes. The conversion report lists what needs review.</p>
      <h2>2. Your account</h2>
      <p>You can use the Service without an account. If you create one with an email link or Google, you are responsible for access to that email or Google account. Tell us at {LEGAL.email} if you believe your account was accessed without permission.</p>
      <h2>3. Your code</h2>
      <p>You keep all rights to the code you upload and to the converted output. You grant us a limited licence to store and process it only to provide the Service. We do not use your code to train models or sell it. You must have the right to upload the code, and it must not contain malware or content you are not allowed to share.</p>
      <h2>4. Payments and subscriptions</h2>
      <p>Single project unlocks are one-time payments. Pro is billed monthly or yearly in advance and renews automatically until you cancel; you can cancel anytime in your account, and access continues until the end of the paid period. Prices include or exclude taxes as shown at checkout. Payments are processed by Stripe. Refunds follow our <a href="/refunds">Refund Policy</a>.</p>
      <h2>5. Fair use</h2>
      <p>Pro is for you or your team. Sharing an account, reselling access, or automated bulk use that degrades the Service is not allowed. We may limit or suspend accounts that abuse the Service, after notice where reasonable.</p>
      <h2>6. Availability and changes</h2>
      <p>We work to keep the Service available but do not promise uninterrupted operation. We may change features or prices; price changes apply to subscriptions from the next billing period after notice.</p>
      <h2>7. Liability</h2>
      <p>The Service and converted code are provided “as is”. To the extent permitted by law, we are not liable for indirect or consequential losses, and our total liability is limited to the amount you paid us in the 12 months before the claim. Nothing here limits rights you have under consumer law that cannot be excluded.</p>
      <h2>8. Ending use</h2>
      <p>You can delete your account at any time in Account → Data & privacy. We may end the agreement if you materially breach these terms.</p>
      <h2>9. Law and contact</h2>
      <p>These terms are governed by the laws of {LEGAL.jurisdiction}, and disputes go to {LEGAL.courts}, unless consumer law where you live gives you the right to bring a claim locally. Questions: {LEGAL.email}.</p>
    </LegalPage>
  );
}
