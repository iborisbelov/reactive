import LegalPage, { LEGAL } from '../legal';
export const metadata = { title: 'Refund Policy', description: 'Refunds for single project unlocks and Pro subscriptions on Reactive.', alternates: { canonical: '/refunds' }, openGraph: { title: 'Refund Policy', description: 'Refunds for single project unlocks and Pro subscriptions on Reactive.', url: '/refunds' } };

export default function Refunds() {
  return (
    <LegalPage eyebrow="Legal" title="Refund Policy">
      <p>The free preview lets you see the converted app before you pay. If a purchase still doesn't work for you, here is how refunds work.</p>
      <h2>Single project ($29)</h2>
      <p>If the downloaded project doesn't build or is substantially different from the preview, write to {LEGAL.email} within 14 days of purchase with the project link. We'll try to fix it, and refund you in full if we can't.</p>
      <h2>Pro subscription</h2>
      <ul>
        <li><b>Monthly ($36)</b>: cancel anytime in Account → Plan & billing. You keep Pro until the end of the period already paid; we don't refund partial months.</li>
        <li><b>Yearly ($297)</b>: full refund if you ask within 14 days of the first payment or of a renewal. After that, cancel to stop the next renewal; access continues to the end of the year.</li>
      </ul>
      <h2>Your statutory rights</h2>
      <p>If you are a consumer in the EU or UK, you have a 14-day right of withdrawal for digital services. By starting the download of a converted project you ask us to deliver it immediately and acknowledge that the right of withdrawal ends once the download has started. This does not affect your rights if the product is faulty.</p>
      <h2>How refunds are paid</h2>
      <p>Refunds go back to the original payment method through Stripe and usually appear within 5–10 business days.</p>
    </LegalPage>
  );
}
