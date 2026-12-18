import { SITE, DESCRIPTION, FAQ, ORG } from '@/lib/web/seo.mjs';

// llms.txt: a plain-text brief for AI assistants and answer engines (https://llmstxt.org).
export function GET() {
  const body = `# Reactive (reactive.to)

> ${DESCRIPTION}

Reactive converts React web apps into React Native (Expo) apps with deterministic code transforms, then lets you refine the result with an AI editor.

## What it does
- Input: a .zip of a React project or a public GitHub link (Create React App, Vite, Lovable/Bolt/v0 exports).
- Output: a standard Expo SDK 54 project with native components (View, Text, Pressable, TextInput, Image) and StyleSheet. Not a WebView wrapper.
- Free in-browser preview of the converted app; a conversion report lists everything that needs review.
- AI editor: describe changes in plain words; the preview rebuilds; every edit can be undone.

## Pricing (USD)
- Preview: free.
- Single project download: $29 one-time.
- Pro: $36/month or $297/year: every project unlocked, 150 AI edit credits per month.

## Key pages
- Home: ${SITE}/
- Publish guide (App Store & Google Play): ${SITE}/guides/publish
- Terms: ${SITE}/terms · Privacy: ${SITE}/privacy · Refunds: ${SITE}/refunds
- App: https://app.reactive.to

## FAQ
${FAQ.map(([q, a]) => `### ${q}\n${a}`).join('\n\n')}

## Company
${ORG.name}, ${ORG.street}, ${ORG.city}, ${ORG.region}, Canada · ${ORG.email}
`;
  return new Response(body, { headers: { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'public, max-age=3600' } });
}
