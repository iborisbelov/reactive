'use client';
import { useState } from 'react';

// "Open on your phone": asks the server for an Expo Snack link and shows it as a QR code for Expo Go.
export default function PhonePreview({ id, rev }) {
  const [state, setState] = useState({ status: 'idle' });
  const [forRev, setForRev] = useState(rev);
  if (forRev !== rev && state.status === 'ready') { setForRev(rev); setState({ status: 'idle' }); } // an AI edit changed the app

  async function open() {
    setState({ status: 'loading' });
    try {
      const res = await fetch(`/api/jobs/${id}/snack`, { method: 'POST' });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Something went wrong');
      setForRev(rev);
      setState({ status: 'ready', ...data });
    } catch (e) { setState({ status: 'error', error: e.message }); }
  }

  if (state.status !== 'ready') {
    return (
      <div className="phone-cta" id="phone">
        <div>
          <b>Try it on your phone</b>
          <p>Scan a QR code with Expo Go and run the converted app natively on iPhone or Android.</p>
        </div>
        <button type="button" className="btn btn-outline btn-sm" onClick={open} disabled={state.status === 'loading'}>
          {state.status === 'loading' ? 'Preparing… ~10 s' : 'Show QR code'}
        </button>
        {state.status === 'error' && <div className="error">{state.error}</div>}
      </div>
    );
  }
  return (
    <div className="phone-qr" id="phone">
      <div className="phone-qr-code" role="img" aria-label="QR code that opens the app in Expo Go" dangerouslySetInnerHTML={{ __html: state.qr }} />
      <div className="phone-qr-text">
        <b>Scan to open in Expo Go</b>
        <ol>
          <li>Install <b>Expo Go</b> from the <a href="https://apps.apple.com/app/expo-go/id982107779" target="_blank" rel="noreferrer">App Store</a> or <a href="https://play.google.com/store/apps/details?id=host.exp.exponent" target="_blank" rel="noreferrer">Google Play</a>.</li>
          <li>iPhone: scan with the Camera app. Android: scan inside Expo Go.</li>
        </ol>
        <a className="btn btn-primary btn-sm phone-qr-open" href={state.url}>Open in Expo Go</a>
        <p className="muted small">Runs on Expo SDK {state.sdk} through Expo Snack as a compiled bundle; the link works for 30 days. Data you enter isn’t kept between launches.</p>
      </div>
    </div>
  );
}
