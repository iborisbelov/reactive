// Animated circuit shared by the hero and the sign-in screen: signals along wires, travelling pixels, blinking junctions.
const WIRES = [
  ['w1', 'M0 20 H600'],
  ['w2', 'M60 20 V180 H300 V560'],
  ['w3', 'M200 140 H260 V230 H340'],
  ['w4', 'M120 440 H600'],
  ['w5', 'M240 360 H420 V620 H480 V720'],
  ['w6', 'M500 120 H600'],
  ['w7', 'M460 0 V720'],
];
// [wire, duration s, delay s, colour, size]
const RUNNERS = [
  ['w7', 6, 0, '#8b43f5', 10], ['w7', 6, 3, '#b47cff', 8],
  ['w2', 7, 1, '#b47cff', 8], ['w5', 8, 2, '#8b43f5', 8],
  ['w4', 5, 0.5, '#cfd1cc', 8], ['w3', 4, 1.5, '#b47cff', 6],
  ['w1', 9, 4, '#cfd1cc', 6],
];

// lite: fewer wires and runners (sign-in screen).
const LITE = new Set(['w2', 'w4', 'w7']);

export default function Circuit({ className = 'circuit', lite = false }) {
  const wires = lite ? WIRES.filter(([id]) => LITE.has(id)) : WIRES;
  const runners = lite ? RUNNERS.filter(([id], i) => LITE.has(id) && i % 2 === 0) : RUNNERS;
  return (
      <svg className={className} viewBox="0 0 600 720" preserveAspectRatio="xMaxYMin slice" aria-hidden="true">
      <defs>{WIRES.map(([id, d]) => <path key={id} id={id} d={d} pathLength="1000" />)}</defs>
      <g fill="none" stroke="#dadbd8" strokeWidth="1" shapeRendering="crispEdges">
        {wires.filter(([id]) => id !== 'w7').map(([id]) => <use key={id} href={`#${id}`} />)}
      </g>
      <use href="#w7" stroke="#b47cff" strokeWidth="1" opacity=".55" fill="none" />
      {/* signals sweeping along the wires */}
      <g fill="none" stroke="#8b43f5" strokeWidth="1.5" className="signals">
        {['w2', 'w4', 'w5', 'w3'].filter(id => !lite || LITE.has(id)).map((id, i) => <use key={id} href={`#${id}`} className={`sig sig-${i}`} />)}
      </g>
      {!lite && <rect className="scan-box" x="200" y="120" width="80" height="80" fill="none" stroke="#cfd1cc" strokeDasharray="3 3" />}
      {/* junction pixels */}
      <rect className="blink b0" x="455" y="95" width="10" height="10" fill="#b47cff" />
      {!lite && <rect className="blink b1" x="455" y="285" width="10" height="10" fill="#cfd1cc" />}
      <rect className="blink b2" x="455" y="640" width="10" height="10" fill="#b47cff" />
      {!lite && <rect className="blink b3" x="140" y="135" width="10" height="10" fill="#b47cff" />}
      {!lite && <rect className="blink b1" x="525" y="280" width="10" height="10" fill="#b47cff" />}
      {!lite && <circle className="blink b2" cx="270" cy="440" r="3" fill="#cfd1cc" />}
      {/* pixels travelling the wires */}
      {runners.map(([id, dur, begin, fill, s], i) => (
        <rect key={i} x={-s / 2} y={-s / 2} width={s} height={s} fill={fill} className="runner">
          <animateMotion dur={`${dur}s`} begin={`${begin}s`} repeatCount="indefinite" calcMode="linear"><mpath href={`#${id}`} /></animateMotion>
        </rect>
      ))}
    </svg>
  );
}
