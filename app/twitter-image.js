import { ImageResponse } from 'next/og';

export const alt = 'Reactive — convert React apps to React Native';
export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';

// Share card in the site's style: paper background, dot field, circuit line, black CTA.
export default function Image() {
  const dots = 'radial-gradient(#cfd1cc 1.4px, transparent 1.6px)';
  return new ImageResponse(
    (
      <div style={{ width: '100%', height: '100%', display: 'flex', flexDirection: 'column', justifyContent: 'space-between', background: '#f8f8f5', padding: '64px 72px', fontFamily: 'Arial', position: 'relative' }}>
        <div style={{ position: 'absolute', left: 0, top: 0, bottom: 0, width: 300, backgroundImage: dots, backgroundSize: '12px 12px', opacity: 0.8 }} />
        <div style={{ position: 'absolute', right: 160, top: 0, bottom: 0, width: 2, background: '#b47cff' }} />
        <div style={{ position: 'absolute', right: 152, top: 120, width: 18, height: 18, background: '#8b43f5' }} />
        <div style={{ position: 'absolute', right: 152, top: 430, width: 18, height: 18, background: '#ff9bb8' }} />
        <div style={{ display: 'flex', alignItems: 'center', gap: 16, fontSize: 34, letterSpacing: 6, color: '#171818' }}>
          <div style={{ width: 14, height: 14, background: '#cfd1cc' }} /><div style={{ width: 16, height: 2, background: '#171818' }} /><div style={{ width: 14, height: 14, background: '#8b43f5' }} />REACTIVE
        </div>
        <div style={{ display: 'flex', flexDirection: 'column' }}>
          <div style={{ fontSize: 84, lineHeight: 1.05, letterSpacing: -3, color: '#171818' }}>React apps to</div>
          <div style={{ fontSize: 84, lineHeight: 1.05, letterSpacing: -3, color: '#171818' }}>React Native, in seconds.</div>
          <div style={{ fontSize: 30, color: '#6c7075', marginTop: 24 }}>Free preview · AI editor · Expo project from $36/mo</div>
        </div>
        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 20, letterSpacing: 3, color: '#6c7075' }}>
          <span>INPUT / REACT</span><span>OUTPUT / REACT NATIVE</span>
        </div>
      </div>
    ),
    size,
  );
}
