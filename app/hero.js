import HeroDots from './hero-dots';

// Hero in the Mind Wave style. Everything moves: signals run along the circuit, pixels travel the wires and
// blink at the junctions, pixel clusters drift, and the dot fields react to the cursor (HeroDots).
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

export default function Hero() {
  return (
    <section className="hero">
      <HeroDots />
      <div className="pix drift-a" style={{ left: '6%', bottom: 120, width: 56, height: 40 }} aria-hidden="true" />
      <div className="pix drift-b" style={{ left: '14%', bottom: 64, width: 40, height: 32 }} aria-hidden="true" />
      <div className="pix drift-b" style={{ right: '9%', bottom: 150, width: 48, height: 32 }} aria-hidden="true" />
      <div className="pix drift-a" style={{ right: '4%', bottom: 72, width: 64, height: 40 }} aria-hidden="true" />
      <svg className="circuit" viewBox="0 0 600 720" preserveAspectRatio="xMaxYMin slice" aria-hidden="true">
        <defs>{WIRES.map(([id, d]) => <path key={id} id={id} d={d} pathLength="1000" />)}</defs>
        <g fill="none" stroke="#dadbd8" strokeWidth="1" shapeRendering="crispEdges">
          {WIRES.slice(0, 6).map(([id]) => <use key={id} href={`#${id}`} />)}
        </g>
        <use href="#w7" stroke="#b47cff" strokeWidth="1" opacity=".55" fill="none" />
        {/* signals sweeping along the wires */}
        <g fill="none" stroke="#8b43f5" strokeWidth="1.5" className="signals">
          {['w2', 'w4', 'w5', 'w3'].map((id, i) => <use key={id} href={`#${id}`} className={`sig sig-${i}`} />)}
        </g>
        <rect className="scan-box" x="200" y="120" width="80" height="80" fill="none" stroke="#cfd1cc" strokeDasharray="3 3" />
        {/* junction pixels */}
        <rect className="blink b0" x="455" y="95" width="10" height="10" fill="#b47cff" />
        <rect className="blink b1" x="455" y="285" width="10" height="10" fill="#cfd1cc" />
        <rect className="blink b2" x="455" y="640" width="10" height="10" fill="#b47cff" />
        <rect className="blink b3" x="140" y="135" width="10" height="10" fill="#b47cff" />
        <rect className="blink b1" x="525" y="280" width="10" height="10" fill="#b47cff" />
        <circle className="blink b2" cx="270" cy="440" r="3" fill="#cfd1cc" />
        {/* pixels travelling the wires */}
        {RUNNERS.map(([id, dur, begin, fill, s], i) => (
          <rect key={i} x={-s / 2} y={-s / 2} width={s} height={s} fill={fill} className="runner">
            <animateMotion dur={`${dur}s`} begin={`${begin}s`} repeatCount="indefinite" calcMode="linear"><mpath href={`#${id}`} /></animateMotion>
          </rect>
        ))}
      </svg>

      <div className="container hero-inner">
        <h1 className="display">#1 AI Converter<br />React apps to React Native</h1>
        <p className="lead">Upload your React web project and get a ready-to-run Expo app: components, events and CSS rewritten into native primitives. Preview it in the browser, pay only to download.</p>
        <div className="hero-cta">
          <a href="#upload" className="btn btn-primary btn-lg">Convert your project</a>
          <a href="#how" className="btn-link">How it works</a>
        </div>
      </div>
      <div className="container hero-io" aria-hidden="true">
        <span className="label">Input / React</span>
        <span className="label">Output / React Native</span>
      </div>
    </section>
  );
}
