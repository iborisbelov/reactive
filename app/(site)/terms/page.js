import LegalPage, { LEGAL } from '../legal';
import { REPO_URL } from '@/lib/web/seo.mjs';
export const metadata = { title: 'Terms of Service', description: 'The terms for using Reactive, the React to React Native converter by 612 Agency Inc.', alternates: { canonical: '/terms' }, openGraph: { title: 'Terms of Service', description: 'The terms for using Reactive, the React to React Native converter by 612 Agency Inc.', url: '/terms' } };

export default function Terms() {
  return (
    <LegalPage eyebrow="Legal" title="Terms of Service">
      <p>These terms govern your use of reactive.to (the “Service”), operated by {LEGAL.entity}, {LEGAL.address} (“we”, “us”). By uploading a project you accept them.</p>
      <h2>1. The Service</h2>
      <p>reactive.to converts React web projects you upload into React Native (Expo) projects. You can preview the result in your browser and download it for free. Conversion is automated and covers common patterns; it does not guarantee that every project converts completely or works without manual changes. The conversion report lists what needs review.</p>
      <h2>2. Your code</h2>
      <p>You keep all rights to the code you upload and to the converted output. You grant us a limited licence to store and process it only to provide the Service. We do not sell your code or use it to train models. You must have the right to upload the code, and it must not contain malware or content you are not allowed to share.</p>
      <h2>3. Open source</h2>
      <p>The source code of Reactive is published <a href={REPO_URL}>on GitHub</a> under the MIT license. These terms cover the hosted Service; the license covers the code.</p>
      <h2>4. Fair use</h2>
      <p>Automated bulk use that degrades the Service is not allowed. We may limit or block access that abuses it.</p>
      <h2>5. Availability and changes</h2>
      <p>We work to keep the Service available but do not promise uninterrupted operation. We may change or stop the Service. Download the projects you want to keep.</p>
      <h2>6. Liability</h2>
      <p>The Service and converted code are provided “as is”. To the extent permitted by law, we are not liable for indirect or consequential losses. Nothing here limits rights you have under consumer law that cannot be excluded.</p>
      <h2>7. Ending use</h2>
      <p>You can delete a project at any time from the dashboard. We may end the agreement if you materially breach these terms.</p>
      <h2>8. Law and contact</h2>
      <p>These terms are governed by the laws of {LEGAL.jurisdiction}, and disputes go to {LEGAL.courts}, unless consumer law where you live gives you the right to bring a claim locally. Questions: {LEGAL.email}.</p>
    </LegalPage>
  );
}
