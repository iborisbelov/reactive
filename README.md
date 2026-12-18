# reactive.to

React (web) → React Native (Expo) converter. Upload a .zip, preview the converted app in the browser (react-native-web), pay with Stripe to download.

## Run locally

```bash
npm install
cp .env.example .env.local   # fill STRIPE_SECRET_KEY, STRIPE_WEBHOOK_SECRET
npm run dev -- -p 3210       # web
npm run worker               # conversion worker (separate terminal)
stripe listen --forward-to localhost:3210/api/stripe/webhook
```

## Layout
- `lib/converter` — AST codemods (JSX tags, events, className+CSS → StyleSheet, entry → Expo)
- `scripts/check-native.mjs` — `npm run test:native`: converts `samples/*` and renders the result against a strict `react-native` stand-in that throws where a device would crash (text outside `<Text>`, invalid `display`)
- `lib/pipeline.mjs` — unzip → convert → result.zip → preview bundle (esbuild + react-native-web)
- `worker/` — polls the jobs queue
- `app/` — Next.js UI + API (upload, status, sandboxed preview, paywalled code/download, Stripe checkout & webhook)
- Storage: SQLite (`node:sqlite`) + local disk in `data/`. Swap for Postgres + S3/R2 in production.

Pricing: $19 one-off per project, $49/mo Pro (all downloads unlocked).
