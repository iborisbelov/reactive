import { SITE, DESCRIPTION, FAQ, ORG, REPO_URL } from '@/lib/web/seo.mjs';

// llms.txt: a plain-text brief for AI assistants and answer engines (https://llmstxt.org).
export function GET() {
  const body = `# Reactive (reactive.to)

> ${DESCRIPTION}

Reactive converts React web apps into React Native (Expo) apps with deterministic code transforms. It is free, open source (MIT) and in beta.

## What it does
- Input: a .zip of a React project or a public GitHub link (Create React App, Vite, Next.js App Router, Lovable/Bolt/v0 exports).
- Output: a standard Expo SDK 54 project with native components (View, Text, Pressable, TextInput, Image) and StyleSheet. Not a WebView wrapper.
- Free in-browser preview of the converted app; a conversion report lists everything that needs review.

## Price
Free. No account.

## Key pages
- Home: ${SITE}/
- Source code: ${REPO_URL}
- Publish guide (App Store & Google Play): ${SITE}/guides/publish
- Terms: ${SITE}/terms · Privacy: ${SITE}/privacy
- App: https://app.reactive.to

## FAQ
${FAQ.map(([q, a]) => `### ${q}\n${a}`).join('\n\n')}

## Company
${ORG.name}, ${ORG.street}, ${ORG.city}, ${ORG.region}, Canada · ${ORG.email}
`;
  return new Response(body, { headers: { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'public, max-age=3600' } });
}
