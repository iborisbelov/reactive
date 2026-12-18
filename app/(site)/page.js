import Uploader from '@/app/uploader';
import ProPlan from './pro-plan';
import DemoWindow from './demo-window';
import Hero from './hero';
import { PRICES } from '@/lib/web/stripe.mjs';
import { SITE, NAME, DESCRIPTION, ORG, FAQ } from '@/lib/web/seo.mjs';

const MAPPINGS = [
  ['<div>, <section>, <li>…', '<View>'],
  ['<p>, <span>, <h1>…', '<Text>'],
  ['<button>, onClick', '<Pressable>, onPress'],
  ['<input onChange>', '<TextInput onChangeText>'],
  ['<img src>', '<Image source>'],
  ['className + .css', 'StyleSheet.create()'],
  ['ReactDOM.createRoot', 'registerRootComponent (Expo)'],
];

// Structured data for search and answer engines: organization, the product with its prices, FAQ and how-to.
const JSON_LD = {
  '@context': 'https://schema.org',
  '@graph': [
    { '@type': 'Organization', '@id': `${SITE}#org`, name: NAME, legalName: ORG.name, url: SITE, logo: `${SITE}/icon.svg`, email: ORG.email,
      address: { '@type': 'PostalAddress', streetAddress: ORG.street, addressLocality: ORG.city, addressRegion: ORG.region, addressCountry: ORG.country } },
    { '@type': 'WebSite', '@id': `${SITE}#site`, url: SITE, name: NAME, publisher: { '@id': `${SITE}#org` } },
    { '@type': 'SoftwareApplication', name: `${NAME} — React to React Native converter`, applicationCategory: 'DeveloperApplication', operatingSystem: 'Web',
      url: SITE, description: DESCRIPTION, publisher: { '@id': `${SITE}#org` },
      offers: [
        { '@type': 'Offer', name: 'Preview', price: '0', priceCurrency: 'USD' },
        { '@type': 'Offer', name: 'Single project', price: '49', priceCurrency: 'USD' },
        { '@type': 'Offer', name: 'Pro monthly', price: '36', priceCurrency: 'USD', priceSpecification: { '@type': 'UnitPriceSpecification', price: '36', priceCurrency: 'USD', unitCode: 'MON' } },
        { '@type': 'Offer', name: 'Pro yearly', price: '297', priceCurrency: 'USD', priceSpecification: { '@type': 'UnitPriceSpecification', price: '297', priceCurrency: 'USD', unitCode: 'ANN' } },
      ] },
    { '@type': 'FAQPage', mainEntity: FAQ.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })) },
    { '@type': 'HowTo', name: 'How to convert a React app to React Native', totalTime: 'PT1M',
      step: [
        { '@type': 'HowToStep', name: 'Upload', text: 'Upload a .zip of your React project or paste a public GitHub link.' },
        { '@type': 'HowToStep', name: 'Convert', text: 'Reactive rewrites JSX, events and CSS into React Native components and StyleSheet.' },
        { '@type': 'HowToStep', name: 'Preview and edit', text: 'Try the converted app in the browser and change it with the AI editor.' },
        { '@type': 'HowToStep', name: 'Download', text: 'Download the Expo project and run npx expo start, or build it for the stores with EAS.' },
      ] },
  ],
};

const STEPS = [
  ['Upload', 'Drop a .zip of a Create React App or Vite project. Leave node_modules out.',
    <div className="ui ui-upload">
      <div className="ui-drop"><span className="ui-ic">↑</span>Drop your project</div>
      <div className="ui-file"><span className="ui-zip">ZIP</span><span>my-app.zip<small>48 KB · 23 files</small></span></div>
      <div className="ui-bar"><i style={{ width: '72%' }} /></div>
    </div>],
  ['Convert', 'AST codemods rewrite JSX, events and CSS into React Native primitives.',
    <div className="ui ui-code">
      <div><span className="ui-k">&lt;div&gt;</span><span className="ui-a">→</span><span className="ui-v">&lt;View&gt;</span></div>
      <div><span className="ui-k">&lt;p&gt;</span><span className="ui-a">→</span><span className="ui-v">&lt;Text&gt;</span></div>
      <div><span className="ui-k">onClick</span><span className="ui-a">→</span><span className="ui-v">onPress</span></div>
      <div><span className="ui-k">&lt;input&gt;</span><span className="ui-a">→</span><span className="ui-v">&lt;TextInput&gt;</span></div>
      <div><span className="ui-k">.css</span><span className="ui-a">→</span><span className="ui-v">StyleSheet</span></div>
    </div>],
  ['Preview', 'Click through the converted app on a phone, right in your browser.',
    <div className="ui ui-preview">
      <div className="ui-phone">
        <b>My todos</b>
        <div className="ui-row"><span /><em>Add</em></div>
        <div className="ui-item">Try reactive.to</div>
        <div className="ui-item done">Ship the app</div>
      </div>
    </div>],
  ['Download', 'Pay once and get the full Expo project, ready for npx expo start.',
    <div className="ui ui-tree">
      <div>▾ converted-app</div>
      <div className="in">app.json</div>
      <div className="in">index.js</div>
      <div className="in">package.json</div>
      <div className="in">▸ src</div>
      <div className="ui-dl">↓ converted-app.zip</div>
    </div>],
];

export default async function Home({ searchParams }) {
  const { subscribed } = await searchParams;
  return (
    <main className="home">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(JSON_LD).replace(/</g, "\\u003c") }} />
      <Hero />

      <section className="container section" id="demo">
        <div className="section-split">
          <div className="section-head">
            <div className="eyebrow">Live conversion</div>
            <h2 className="h2">Your components.<br />Native output.</h2>
          </div>
          <p className="aside-lead">Same state, same logic, rewritten for React Native.</p>
        </div>
        <div className="demo-wrap">
          <div className="demo-meta"><span className="label">reactive.to / samples / todo-app</span><span className="label">Two-way preview</span></div>
          <DemoWindow />
        </div>
      </section>

      <section className="container section" id="upload">
        <div className="upload-grid">
          <div className="section-head">
            <div className="eyebrow">Try it now</div>
            <h2 className="h2">Drop a project.<br />Preview in seconds.</h2>
            <p className="section-lead">A .zip of your source is enough. Conversion takes about ten seconds, and the preview is free.</p>
          </div>
          <div>
            {subscribed && <div className="toast">You're on Pro: every download is unlocked.</div>}
            <Uploader />
          </div>
        </div>
      </section>

      <section className="container section" id="how">
        <div className="section-split">
          <h2 className="h2">A clear path to<br />your first build.</h2>
          <p className="aside-lead">Upload. Convert. Preview. Ship it to the App Store.</p>
        </div>
        <div className="steps">
          {STEPS.map(([title, text, art]) => (
            <div className="step" key={title}>
              <div className="step-art" aria-hidden="true">{art}</div>
              <h3>{title}</h3>
              <p>{text}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="container section">
        <div className="section-split">
          <div className="section-head">
            <div className="eyebrow">What gets converted</div>
            <h2 className="h2">Web primitives in,<br />native primitives out.</h2>
          </div>
          <p className="aside-lead">Every change is listed in CONVERSION_REPORT.md.</p>
        </div>
        <div className="card map-card">
          <table className="map-table"><tbody>
            {MAPPINGS.map(([a, b]) => <tr key={a}><td><code>{a}</code></td><td className="arrow">→</td><td><code>{b}</code></td></tr>)}
          </tbody></table>
        </div>
      </section>

      <section className="container section" id="pricing">
        <div className="section-split">
          <div className="section-head">
            <div className="eyebrow">Pricing</div>
            <h2 className="h2">Preview is free.<br />Pay when it works.</h2>
          </div>
          <p className="aside-lead">No sign-up. No subscription needed for a single project.</p>
        </div>
        <div className="pricing">
          <div className="plan">
            <div className="plan-name">Preview</div>
            <div className="plan-price">$0</div>
            <div className="muted small">Try any project</div>
            <ul><li>Unlimited uploads</li><li>Live in-browser preview</li><li>Conversion report</li><li>First lines of every file</li></ul>
            <a href="#upload" className="btn btn-secondary btn-block">Upload project</a>
          </div>
          <div className="plan">
            <div className="plan-name">{PRICES.oneOff.label}</div>
            <div className="plan-price">{PRICES.oneOff.display}</div>
            <div className="muted small">One-time, per project</div>
            <div className="plan-hint">Or Pro: $36 for every project, cancel anytime</div>
            <ul><li>Full source code</li><li>Expo project .zip</li><li>Yours forever</li></ul>
            <a href="#upload" className="btn btn-primary btn-block">Upload, then unlock</a>
          </div>
          <ProPlan />
        </div>
      </section>

      <section className="container section" id="faq">
        <div className="section-split">
          <div className="section-head">
            <div className="eyebrow">FAQ</div>
            <h2 className="h2">Questions, answered.</h2>
          </div>
        </div>
        <div className="faq">
          {FAQ.map(([q, a]) => <details key={q}><summary>{q}</summary><p>{a}</p></details>)}
        </div>
      </section>

      <section className="band">
        <div className="container band-inner">
          <div>
            <h2 className="h2">Ship the mobile app you already built.</h2>
            <p>Upload a React project and see it running as React Native in seconds.</p>
          </div>
          <a href="#upload" className="btn btn-primary btn-lg">Convert your project</a>
        </div>
      </section>
    </main>
  );
}
