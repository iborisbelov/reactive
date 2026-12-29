import DemoWindow from './demo-window';

// The hero shows the product itself: the same component as React and as React Native, next to the running app.
export default function Hero() {
  return (
    <section className="container hero">
      <div className="hero-head">
        <h1 className="display">Convert React to <span className="accent-text">React Native</span></h1>
        <div>
          <p className="lead">Upload your React web project and get an Expo app: components, events and CSS rewritten into native primitives. Free, open source and in beta.</p>
          <div className="hero-cta">
            <a href="#upload" className="btn btn-primary btn-lg">Convert your project</a>
            <a href="#how" className="btn-link">How it works</a>
          </div>
        </div>
      </div>
      <div id="demo">
        <DemoWindow />
        <p className="hero-note">Same state, same logic, rewritten for React Native. Switch the tabs to compare.</p>
      </div>
    </section>
  );
}
