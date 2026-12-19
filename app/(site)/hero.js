import HeroDots from './hero-dots';
import Circuit from './circuit';

// Hero in the Mind Wave style. Everything moves: signals run along the circuit, pixels travel the wires and
// blink at the junctions, pixel clusters drift, and the dot fields react to the cursor (HeroDots).
export default function Hero() {
  return (
    <section className="hero">
      <HeroDots full />
      <div className="pix drift-a" style={{ left: '6%', bottom: 120, width: 56, height: 40 }} aria-hidden="true" />
      <div className="pix drift-b" style={{ left: '14%', bottom: 64, width: 40, height: 32 }} aria-hidden="true" />
      <div className="pix drift-b" style={{ right: '9%', bottom: 150, width: 48, height: 32 }} aria-hidden="true" />
      <div className="pix drift-a" style={{ right: '4%', bottom: 72, width: 64, height: 40 }} aria-hidden="true" />
      <Circuit className="circuit hero-circuit" lite />
      <Circuit className="circuit hero-circuit hero-circuit-left" lite />

      <div className="container hero-inner">
        <h1 className="display">AI Converter React<br />to <span className="accent-text">React Native</span></h1>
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
