'use client';
import { useEffect, useRef, useState } from 'react';
import { DEVICES, DEFAULT_DEVICE, deviceById } from './devices';

const GROUPS = [...new Set(DEVICES.map(d => d.group))];
const BEZEL = 10;

// Live preview inside a chosen device: the app renders at that device's real viewport (points/dp), with its
// cutout, corner radius and system bars, and the whole device is scaled to fit the column.
export default function DevicePreview({ html, background = '#ffffff' }) {
  const [id, setId] = useState(DEFAULT_DEVICE);
  const [landscape, setLandscape] = useState(false);
  const [box, setBox] = useState({ w: 0 });
  const stage = useRef(null);

  useEffect(() => { // remembered across projects
    const saved = localStorage.getItem('reactive.device');
    if (saved) setId(deviceById(saved).id);
    if (localStorage.getItem('reactive.landscape') === '1') setLandscape(true);
  }, []);
  useEffect(() => {
    const ro = new ResizeObserver(([e]) => setBox({ w: e.contentRect.width }));
    if (stage.current) ro.observe(stage.current);
    return () => ro.disconnect();
  }, []);

  const d = deviceById(id);
  const rotate = d.tablet && landscape;
  const sw = rotate ? d.h : d.w, sh = rotate ? d.w : d.h;
  const fw = sw + BEZEL * 2, fh = sh + BEZEL * 2;
  const maxH = d.tablet ? 860 : 780;
  const scale = box.w ? Math.min(1, (box.w - 32) / fw, maxH / fh) : 0;
  const top = rotate ? d.bottom : d.top, bottom = d.bottom;

  const pick = v => { setId(v); localStorage.setItem('reactive.device', v); };
  const turn = () => { const v = !landscape; setLandscape(v); localStorage.setItem('reactive.landscape', v ? '1' : '0'); };

  return (
    <>
      <div className="device-bar">
        <label className="sr-only" htmlFor="device-pick">Device</label>
        <select id="device-pick" value={d.id} onChange={e => pick(e.target.value)}>
          {GROUPS.map(g => <optgroup key={g} label={g}>{DEVICES.filter(x => x.group === g).map(x => <option key={x.id} value={x.id}>{x.name}</option>)}</optgroup>)}
        </select>
        <span className="label">{sw} × {sh}</span>
        {d.tablet && <button type="button" className="icon-btn" onClick={turn} aria-label={landscape ? 'Portrait' : 'Landscape'} title={landscape ? 'Portrait' : 'Landscape'}>
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><path d="M3 12a9 9 0 0 1 15.5-6.2L21 8M21 3v5h-5M21 12a9 9 0 0 1-15.5 6.2L3 16M3 21v-5h5" /></svg>
        </button>}
      </div>
      <div className="phone-stage" ref={stage} style={{ height: scale ? Math.ceil(fh * scale) + 56 : 780 }}>
        {scale > 0 && (
          <div className={`device device-${d.cut}`} style={{ width: fw, height: fh, borderRadius: d.radius + BEZEL, transform: `scale(${scale})` }}>
            <div className="device-screen" style={{ borderRadius: d.radius, background }}>
              <div className="device-status" style={{ height: top }}>
                <span className="device-time">9:41</span>
                {d.cut === 'island' && <i className="cut-island" />}
                {d.cut === 'notch' && <i className="cut-notch" />}
                {d.cut === 'punch' && <i className="cut-punch" />}
                <span className="device-icons" aria-hidden="true"><b /><b /><b /><em /></span>
              </div>
              <iframe srcDoc={html ?? undefined} sandbox="allow-scripts" title={`App preview on ${d.name}`}
                style={{ top, height: sh - top - bottom, width: sw }} />
              <div className="device-home" style={{ height: bottom }}><i /></div>
            </div>
          </div>
        )}
      </div>
    </>
  );
}
