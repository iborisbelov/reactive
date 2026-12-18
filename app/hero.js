// Hero in the Mind Wave style: centred statement, dotted fields, a thin "circuit" running from INPUT to OUTPUT.
export default function Hero() {
  return (
    <section className="hero">
      <div className="dots dots-l" aria-hidden="true" />
      <div className="dots dots-b" aria-hidden="true" />
      <div className="pix" style={{ left: '6%', bottom: 120, width: 56, height: 40 }} aria-hidden="true" />
      <div className="pix" style={{ left: '14%', bottom: 64, width: 40, height: 32 }} aria-hidden="true" />
      <div className="pix" style={{ right: '9%', bottom: 150, width: 48, height: 32 }} aria-hidden="true" />
      <div className="pix" style={{ right: '4%', bottom: 72, width: 64, height: 40 }} aria-hidden="true" />
      <svg className="circuit" viewBox="0 0 600 720" preserveAspectRatio="xMaxYMin slice" aria-hidden="true" shapeRendering="crispEdges">
        <g fill="none" stroke="#dadbd8" strokeWidth="1">
          <path d="M0 20 H600" />
          <path d="M60 20 V180 H300 V560" />
          <path d="M200 140 H260 V230 H340" />
          <path d="M120 440 H600" />
          <path d="M240 360 H420 V620 H480 V720" />
          <path d="M500 120 H600" />
        </g>
        <rect x="200" y="120" width="80" height="80" fill="none" stroke="#dadbd8" strokeDasharray="3 3" />
        <path d="M460 0 V720" stroke="#b47cff" strokeWidth="1" opacity=".7" />
        <rect x="455" y="95" width="10" height="10" fill="#b47cff" />
        <rect x="455" y="285" width="10" height="10" fill="#cfd1cc" />
        <rect x="455" y="640" width="10" height="10" fill="#b47cff" />
        <rect x="140" y="135" width="10" height="10" fill="#b47cff" />
        <rect x="525" y="280" width="10" height="10" fill="#b47cff" />
        <rect x="445" y="95" width="10" height="10" fill="#eceeea" />
        <circle cx="270" cy="440" r="3" fill="#cfd1cc" />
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
