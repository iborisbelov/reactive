export const metadata = { title: 'Publish a converted React Native app to the App Store and Google Play', description: 'Step-by-step: accounts, app.json, EAS Build, store listing, ASO and submission for your converted Expo app.', alternates: { canonical: '/guides/publish' }, openGraph: { title: 'Publish a converted React Native app to the App Store and Google Play', description: 'Step-by-step: accounts, app.json, EAS Build, store listing, ASO and submission for your converted Expo app.', url: '/guides/publish' } };

const Step = ({ n, title, children }) => (
  <section className="guide-step"><div className="guide-n">{String(n).padStart(2, '0')}</div><div><h2>{title}</h2>{children}</div></section>
);

export default function PublishGuide() {
  return (
    <main className="container legal guide">
      <div className="eyebrow">Guide</div>
      <h1 className="h2">From converted project to the App Store and Google Play.</h1>
      <p className="label legal-date">About 1–2 hours of work, plus store review</p>
      <div className="legal-body">
        <p>Your download is a standard Expo project. Expo's EAS services build the signed iOS and Android apps in the cloud and upload them to the stores, so you don't need Xcode or Android Studio.</p>

        <Step n={1} title="Accounts you need">
          <ul>
            <li><b>Apple Developer Program</b>: $99 per year, enrol at developer.apple.com. Organisations need a D-U-N-S number, which can take a few days.</li>
            <li><b>Google Play Console</b>: one-time $25 at play.google.com/console. New personal accounts must run a closed test with testers before going to production.</li>
            <li><b>Expo account</b>: free at expo.dev. Free builds queue a bit longer; that's fine for releases.</li>
          </ul>
        </Step>

        <Step n={2} title="Run the project locally">
          <pre><code>{`unzip converted-app.zip && cd converted-app
npm install
npx expo install --fix   # aligns package versions with the Expo SDK
npx expo start           # scan the QR code with Expo Go`}</code></pre>
          <p>Fix anything listed under <b>Warnings</b> in CONVERSION_REPORT.md first, then click through every screen on a real phone.</p>
        </Step>

        <Step n={3} title="Name, icon and bundle IDs in app.json">
          <pre><code>{`{
  "expo": {
    "name": "Expenses",
    "slug": "expenses",
    "version": "1.0.0",
    "icon": "./assets/icon.png",            // 1024×1024 PNG, no transparency
    "splash": { "image": "./assets/splash.png", "backgroundColor": "#ffffff" },
    "ios": { "bundleIdentifier": "com.yourcompany.expenses", "buildNumber": "1" },
    "android": { "package": "com.yourcompany.expenses", "versionCode": 1 }
  }
}`}</code></pre>
          <p>The bundle ID and package name are permanent once the app is published. Use your own domain reversed.</p>
        </Step>

        <Step n={4} title="Build with EAS">
          <pre><code>{`npm install -g eas-cli
eas login
eas build:configure
eas build --platform all --profile production`}</code></pre>
          <p>EAS creates and stores the signing certificates for you. Builds take about 10–20 minutes.</p>
        </Step>

        <Step n={5} title="Store listing">
          <ul>
            <li><b>Screenshots</b>: iPhone 6.9″ (1320×2868) is required. Google Play needs at least 2 phone screenshots and a 1024×500 feature graphic.</li>
            <li><b>Privacy policy URL</b>: required by both stores.</li>
            <li><b>Data safety (Google) and privacy labels (Apple)</b>: say what data the app collects. A converted app that only stores data on the device usually collects nothing.</li>
            <li><b>Account deletion</b>: if users can create an account in the app, Apple requires a way to delete it in the app.</li>
          </ul>
        </Step>

        <Step n={6} title="ASO: get found in the stores">
          <ul>
            <li><b>Title</b> (App Store 30 characters, Google Play 30): brand plus the main keyword, e.g. “Spendly: Expense Tracker”.</li>
            <li><b>Subtitle</b> (App Store, 30) and <b>short description</b> (Google Play, 80): the benefit in plain words.</li>
            <li><b>Keywords field</b> (App Store, 100 characters): comma-separated, no spaces, no words already in the title, singular forms.</li>
            <li><b>Long description</b> (Google Play indexes it): repeat the 3–5 main keywords naturally in the first lines.</li>
            <li><b>Screenshots</b>: the first two decide most installs; put a short caption on each that states a benefit.</li>
            <li><b>Ratings</b>: ask for a review after a successful moment in the app (expo-store-review), never on first launch.</li>
            <li><b>Localise</b> the listing for your top markets; each language gets its own keyword field.</li>
          </ul>
        </Step>

        <Step n={7} title="Submit">
          <pre><code>{`eas submit --platform ios       # uploads to App Store Connect / TestFlight
eas submit --platform android   # uploads to Google Play (internal track first)`}</code></pre>
          <p>Test through TestFlight and Play internal testing, then send the release for review. Apple usually reviews within 1–3 days. Google's first review can take up to a week.</p>
        </Step>

        <Step n={8} title="Avoid the common rejections">
          <ul>
            <li><b>Apple 4.2 Minimum functionality</b>: an app that is just a website in a wrapper gets rejected. Converted apps are native, but make sure every screen works offline-first and nothing opens a browser for core features.</li>
            <li><b>Broken links or placeholder content</b>: remove sample data and “Built with React” footers.</li>
            <li><b>Sign-in for reviewers</b>: if the app needs an account, give test credentials in the review notes.</li>
          </ul>
        </Step>

        <p>Want us to do the store work for you? Write to <a href="mailto:support@reactive.to">support@reactive.to</a> with your project link.</p>
      </div>
    </main>
  );
}
