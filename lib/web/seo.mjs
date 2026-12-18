// Shared SEO facts, used by metadata, structured data and llms.txt so they never drift apart.
export const SITE = 'https://reactive.to';
export const NAME = 'Reactive';
export const TAGLINE = 'Convert React apps to React Native';
export const DESCRIPTION = 'Convert a React web app (Create React App, Vite, Lovable, Bolt, v0) into a ready-to-run React Native Expo app. Preview it free in the browser, edit it with AI, then download the source for $29 or go Pro.';
export const ORG = { name: '612 Agency Inc.', street: '108 Waterfront Ct SW', city: 'Calgary', region: 'AB', country: 'CA', email: 'support@reactive.to' };

export const FAQ = [
  ['How do I convert a React app to React Native?', 'Upload a .zip of your React project or paste a public GitHub link on reactive.to. In about ten seconds it rewrites JSX, events and CSS into React Native components and StyleSheet, and builds an Expo project you can preview in the browser and download.'],
  ['Which projects are supported?', 'Function and class components in JavaScript or TypeScript with plain CSS: Create React App, Vite and apps exported from Lovable, Bolt or v0 through GitHub. React Router, CSS-in-JS and UI kits are flagged in the conversion report for manual migration.'],
  ['How much does it cost?', 'Converting and previewing is free. Downloading one project costs $29 once. Pro costs $36 per month or $297 per year and unlocks every project plus 150 AI edit credits a month.'],
  ['Is the output a WebView wrapper?', 'No. The result uses native React Native primitives (View, Text, Pressable, TextInput, Image) and StyleSheet, packaged as a standard Expo SDK 54 project that builds for iOS and Android.'],
  ['Can I change the converted app with AI?', 'Yes. Describe a change in plain words, such as “make buttons green” or “add a settings screen”. The AI editor rewrites the code, rebuilds the preview, and every edit can be undone. A typical edit costs 1 credit.'],
  ['Is my code executed on your servers?', 'No. Code is only parsed and bundled. The preview runs in your browser inside a sandboxed frame with no access to your account.'],
  ['Do I own the converted code?', 'Yes. You own the uploaded code and the converted output. We do not use your code to train models.'],
  ['How do I publish the converted app to the App Store and Google Play?', 'Build it with Expo EAS (eas build) and submit with eas submit. You need an Apple Developer account ($99/year) and a Google Play Console account ($25 once). Our step-by-step guide is at reactive.to/guides/publish.'],
];
