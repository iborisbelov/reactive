<a href="https://reactive.to"><img src=".github/banner.png" alt="Reactive: convert React to React Native. Free, open source, exports an Expo project." width="100%"></a>

# Reactive

Turns a React web app into a React Native (Expo) app. Upload a `.zip` or paste a GitHub link, try the result in the browser, download the Expo project.

**[reactive.to](https://reactive.to)** · free, no account · MIT

```jsx
// in                                          // out
<div className="row">                          <View style={styles.row}>
  <button onClick={add}>Add</button>             <Pressable onPress={add}><Text>Add</Text></Pressable>
</div>                                         </View>
```

The conversion is a set of deterministic AST and CSS transforms. There is no AI in it and no WebView wrapper: the output is a normal Expo project you can keep working on.

## Status: beta, looking for contributors

Reactive converts all the apps in [`samples/`](samples), and many small and medium projects run right away. Larger apps usually need manual fixes. If you want to help close the gap, start with [CONTRIBUTING.md](CONTRIBUTING.md).

| Converted | Not yet |
| --- | --- |
| Create React App, Vite, Next.js App Router | Next.js Pages Router, parallel and intercepting routes |
| JavaScript and TypeScript | CSS-in-JS (styled-components, Emotion) |
| Plain CSS, CSS modules, Tailwind (through twrnc) | `hover:`, `group-*`, CSS animations, most of CSS grid |
| React Router, lucide icons, inline SVG, Google Fonts | Most UI kits |
| localStorage, Dexie, idb-keyval, localforage | Exit and layout animations from motion |
| motion / framer-motion basics, Leaflet maps | Leaflet plugins |

Every converted project includes `CONVERSION_REPORT.md` with what changed and what to check.

## Run it locally

You need Node.js 22 or newer.

```bash
npm install
cp .env.example .env.local
npm run dev -- -p 3210    # web app on http://localhost:3210
npm run worker            # converts uploads, in a second terminal
```

Nothing in `.env.local` is required. Data goes to `./data` (SQLite and files).

To run only the converter on a folder and print the result:

```bash
npm run test:convert samples/todo-app
```

## How it works

| Path | What it does |
| --- | --- |
| `lib/converter/` | The transforms: JSX tags, events, `className` + CSS → `StyleSheet`, routers, Next.js, Expo entry |
| `lib/pipeline.mjs` | Unzip → convert → `result.zip` → browser preview (esbuild + react-native-web) |
| `worker/` | Takes projects from the queue and runs the pipeline |
| `app/` | Next.js site, dashboard and API |
| `samples/` | Small apps the converter is tested on |
| `scripts/check-native.mjs` | Renders converted samples against a strict `react-native` stand-in that throws where a device would crash |

Uploaded code is parsed and bundled, never executed on the server. Previews run in a sandboxed frame.

## Tests

```bash
npm test
```

## License

[MIT](LICENSE)
