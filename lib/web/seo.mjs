// Shared SEO facts, used by metadata, structured data and llms.txt so they never drift apart.
export const SITE = 'https://reactive.to';
export const NAME = 'Reactive';
export const REPO = 'iborisbelov/reactive';
export const REPO_URL = `https://github.com/${REPO}`;
export const DESCRIPTION = 'Free, open-source converter from React to React Native. Upload a web app (Create React App, Vite, Next.js, Lovable, Bolt, v0), preview it in the browser and download a ready-to-run Expo project.';
export const ORG = { name: '612 Agency Inc.', street: '108 Waterfront Ct SW', city: 'Calgary', region: 'AB', country: 'CA', email: 'support@reactive.to' };

export const FAQ = [
  ['How do I convert a React app to React Native?', 'Upload a .zip of your React project or paste a public GitHub link on reactive.to. In about ten seconds it rewrites JSX, events and CSS into React Native components and StyleSheet, and builds an Expo project you can preview in the browser and download.'],
  ['Which projects are supported?', 'JavaScript or TypeScript apps made with Create React App, Vite or the Next.js App Router, including exports from Lovable, Bolt and v0 through GitHub. Plain CSS, CSS modules, Tailwind and React Router are converted. CSS-in-JS and most UI kits are not yet.'],
  ['How finished is it?', 'Reactive is in beta. Small and medium apps often run right away; larger ones usually need manual fixes. Every download includes CONVERSION_REPORT.md, which lists what changed and what to check.'],
  ['How much does it cost?', 'Nothing. Converting, previewing and downloading are free, without an account. The code is open source under the MIT license, so you can also run it yourself.'],
  ['Is the output a WebView wrapper?', 'No. The result uses native React Native primitives (View, Text, Pressable, TextInput, Image) and StyleSheet, packaged as a standard Expo SDK 54 project that builds for iOS and Android. Only Leaflet maps are drawn in a WebView.'],
  ['Does it use AI?', 'No. The conversion is a set of deterministic code transforms: the same input always gives the same output, and your code is not sent to any AI model.'],
  ['Is my code executed on your servers?', 'No. Code is only parsed and bundled. The preview runs in your browser inside a sandboxed frame.'],
  ['Do I own the converted code?', 'Yes. You own the uploaded code and the converted output.'],
  ['How can I help?', 'Star the repository, open an issue with a project that converts badly, or send a pull request. The contributing guide on GitHub shows where to start.'],
  ['How do I publish the converted app to the App Store and Google Play?', 'Build it with Expo EAS (eas build) and submit with eas submit. You need an Apple Developer account ($99/year) and a Google Play Console account ($25 once). Our step-by-step guide is at reactive.to/guides/publish.'],
];
