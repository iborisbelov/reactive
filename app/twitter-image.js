import { ImageResponse } from 'next/og';

export const alt = 'Reactive — convert React apps to React Native';
export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';

const PAIRS = [['<div>', '<View>'], ['<p>', '<Text>'], ['onClick', 'onPress'], ['.css', 'StyleSheet']];

// Share card in the site's style: dark background, React blue, the conversion itself as the picture.
export default function Image() {
  return new ImageResponse(
    (
      <div style={{ width: '100%', height: '100%', display: 'flex', flexDirection: 'column', justifyContent: 'space-between', background: '#0b1015', color: '#eef4f8', padding: '64px 72px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 18, fontSize: 40 }}>
          <svg width="60" height="48" viewBox="0 0 30 24" fill="none"><path d="M14 19H5a3 3 0 0 1-3-3V6a3 3 0 0 1 3-3h16a3 3 0 0 1 3 3M2 8.5h13" stroke="#eef4f8" strokeWidth="2.4" strokeLinecap="round" /><rect x="17.5" y="8" width="11" height="15" rx="2.8" fill="#61dafb" /></svg>
          Reactive
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', fontSize: 100, lineHeight: 1.05, letterSpacing: -3 }}>
          <div>Convert React</div>
          <div style={{ display: 'flex' }}>to<span style={{ color: '#61dafb', marginLeft: 26 }}>React Native</span></div>
          <div style={{ fontSize: 32, letterSpacing: 0, color: '#a3b3c0', marginTop: 24 }}>Free and open source. Exports an Expo project.</div>
        </div>
        <div style={{ display: 'flex', gap: 16, fontSize: 26 }}>
          {PAIRS.map(([a, b]) => (
            <div key={a} style={{ display: 'flex', gap: 12, background: '#172029', border: '1px solid #25313c', borderRadius: 12, padding: '12px 20px' }}>
              <span style={{ color: '#a3b3c0' }}>{a}</span><span style={{ color: '#7c8d9b' }}>→</span><span style={{ color: '#61dafb' }}>{b}</span>
            </div>
          ))}
        </div>
      </div>
    ),
    size,
  );
}
