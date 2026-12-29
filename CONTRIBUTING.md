# Contributing to Reactive

Reactive is in beta and there is a lot left to convert. Every kind of help counts, and the most useful one needs no code: a project that converts badly.

## Report a bad conversion

[Open an issue](https://github.com/iborisbelov/reactive/issues/new/choose) with:

- the smallest piece of React code that shows the problem, or a link to a public repository
- what you got: the wrong output, the error, or a screenshot
- what you expected on a phone

## Fix or add a transform

1. Fork the repository, then `npm install`. You need Node.js 22 or newer.
2. Put the failing case into one of the apps in `samples/`, or add a new small one. New samples also go into the `test:native` script in `package.json`.
3. Run `npm run test:native` and see it fail.
4. Fix it. Most transforms are in `lib/converter/index.mjs`; Next.js is in `next.mjs`, replacements for web libraries are in `shims.mjs`, files added to the converted app are in `native.mjs` and `runtime.mjs`.
5. Run `npm test`, then try the sample in the browser preview (`npm run dev` and `npm run worker`).
6. Open a pull request that says what now converts and shows the output before and after.

## Ground rules

- **Never fail silently.** If something can't be converted, add a warning so it shows up in `CONVERSION_REPORT.md`.
- **Keep the output readable.** People continue working on the converted code by hand.
- **Never run uploaded code** on the server. Parse and bundle it only.
- **Keep it deterministic.** The same project must always give the same result.

For a larger change, open an issue first so we can agree on the approach.

## Security

Please don't open a public issue for a vulnerability. Write to support@reactive.to.

By contributing you agree that your work is released under the [MIT license](LICENSE).
