// React (web) -> React Native (Expo) converter built on deterministic AST codemods.
// Input: Map<relativePath, string>. Output: { files: Map, report: {...} }
import { parse } from '@babel/parser';
import _traverse from '@babel/traverse';
import _generate from '@babel/generator';
import * as t from '@babel/types';
import postcss from 'postcss';
import cssToRN from 'css-to-react-native';
import path from 'node:path';
import { ROUTER_SOURCE, runtimeSource, iconsSource, DEXIE_SOURCE, IDB_KEYVAL_SOURCE, NEXT_SHIM_SOURCE } from './runtime.mjs';
import { isNextProject, prepareNext, rewriteProjectAliases, SERVER_PKG } from './next.mjs';
import { MOTION_SOURCE, LEAFLET_SOURCE } from './shims.mjs';
import { IOS_SCENE_PLUGIN, IOS_SCENE_PLUGIN_PATH } from './native.mjs';
import { findFonts, fontImports, fontMap, fontCssUrl } from './fonts.mjs';

const traverse = _traverse.default || _traverse;
const generate = _generate.default || _generate;
const transformCss = cssToRN.default || cssToRN;

const VIEW_TAGS = new Set(['html', 'body', 'div', 'section', 'main', 'header', 'footer', 'nav', 'article', 'aside', 'form', 'ul', 'ol', 'li', 'figure', 'table', 'tbody', 'thead', 'tr', 'td', 'th', 'fieldset', 'dl', 'dt', 'dd']);
// Inline on the web: inside running text they stay on the same line, so they join the surrounding <Text>.
const INLINE_TEXT_TAGS = new Set(['span', 'strong', 'em', 'b', 'i', 'a', 'small', 'code', 'label']);
const TEXT_TAGS = new Set(['span', 'p', 'h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'label', 'strong', 'em', 'b', 'i', 'small', 'code', 'pre', 'blockquote', 'a', 'figcaption', 'legend']);
const HEADING_SIZE = { h1: 32, h2: 26, h3: 22, h4: 18, h5: 16, h6: 14 };
const DROP_ATTRS = new Set(['lang', 'suppressHydrationWarning', 'htmlFor', 'tabIndex', 'role', 'target', 'rel', 'type', 'name', 'id', 'alt', 'loading', 'autoComplete']);
const UNSUPPORTED_STYLE = new Set(['cursor', 'transition', 'boxShadow', 'userSelect', 'outline', 'pointerEvents', 'listStyle', 'textDecoration', 'boxSizing', 'whiteSpace', 'objectFit', 'gridTemplateColumns']);
// Style props that CSS inherits down the tree. RN only inherits them Text → Text, so they are copied onto the Text nodes.
const TEXT_STYLE_PROPS = new Set(['color', 'fontFamily', 'fontSize', 'fontStyle', 'fontWeight', 'fontVariant', 'letterSpacing', 'lineHeight', 'textAlign', 'textTransform', 'textDecorationLine', 'textDecorationColor', 'textDecorationStyle', 'textShadowColor', 'textShadowOffset', 'textShadowRadius', 'writingDirection']);
// String-returning methods: `{price.toFixed(2)}` is text.
const TEXT_METHODS = new Set(['toFixed', 'toString', 'toLocaleString', 'toLocaleDateString', 'toLocaleTimeString', 'toDateString', 'toTimeString', 'toISOString', 'toUpperCase', 'toLowerCase', 'trim', 'trimStart', 'trimEnd', 'join', 'padStart', 'padEnd', 'replace', 'replaceAll', 'repeat', 'charAt', 'substring', 'toPrecision', 'format']);
const UNSUPPORTED_INPUTS = new Set(['checkbox', 'radio', 'range', 'file', 'date', 'datetime-local', 'time', 'color', 'submit', 'reset', 'button', 'hidden']);
// Page furniture with nothing to show on a phone.
// Inline SVG → react-native-svg (same element tree and attributes; Figma exports draw every icon this way).
const SVG_TAGS = { svg: 'Svg', path: 'Path', g: 'G', rect: 'Rect', circle: 'Circle', ellipse: 'Ellipse', line: 'Line', polygon: 'Polygon', polyline: 'Polyline', defs: 'Defs', clipPath: 'ClipPath', linearGradient: 'LinearGradient', radialGradient: 'RadialGradient', stop: 'Stop', mask: 'Mask', pattern: 'Pattern', symbol: 'Symbol', tspan: 'TSpan', textPath: 'TextPath', foreignObject: 'ForeignObject' };
const SVG_ONLY_INSIDE = { text: 'SvgText', image: 'SvgImage', use: 'Use' }; // these names mean something else outside <svg>
const SVG_DROP_ATTRS = new Set(['xmlns', 'xmlnsXlink', 'xmlSpace', 'version', 'focusable', 'className', 'style', 'filter', 'colorInterpolationFilters', 'shapeRendering', 'vectorEffect', 'pointerEvents', 'role', 'tabIndex']);
// Layer names of the iOS UI kits designers use (kept by Figma Make as data-name).
const FAKE_PHONE_UI = /^(status ?bar.*|battery|time ?style|time|wifi|wi-fi|cellular connection|home ?indicator)$/i;
// App.jsx renders everything inside a phone-sized box (w-[375px] h-[812px]): the design is a drawing of a phone.
function findPhoneFrame(files) {
  for (const [file, src] of files) {
    if (!/(^|\/)App\.[jt]sx?$/.test(file) || typeof src !== 'string') continue;
    for (const m of src.matchAll(/className="([^"]*)"/g)) {
      const w = m[1].match(/(?:^|\s)w-\[(\d+)px\](?=\s|$)/), h = m[1].match(/(?:^|\s)h-\[(\d+)px\](?=\s|$)/);
      if (!w || !h || +w[1] < 320 || +w[1] > 440 || +h[1] < 560 || +h[1] > 960) continue;
      const bg = src.slice(0, m.index).match(/(?:^|[\s"])bg-(black|white|\[#[0-9a-fA-F]{3,6}\])(?=[\s"])/g)?.pop();
      const color = bg ? bg.replace(/^[\s"]?bg-/, '').replace(/[[\]]/g, '') : null;
      return { file, cls: m[1], width: +w[1], height: +h[1], bg: color === 'black' ? '#000000' : color === 'white' ? '#ffffff' : color };
    }
  }
  return null;
}
const RN_NAMES = ['View', 'Text', 'Image', 'Pressable', 'TextInput', 'ScrollView', 'StyleSheet', 'Linking', 'Svg', 'Path', 'G', 'Rect', 'Circle', 'Line', 'Defs', 'ClipPath', 'Mask', 'Stop', 'LinearGradient', 'RadialGradient', 'Ellipse', 'Polygon', 'Polyline', 'Pattern', 'TSpan', 'MotionView', 'MotionText', 'MotionPressable', 'LeafletView', 'ExpoImage', 'Form', 'FormInput', 'FormSubmit', 'ScrollBox', 'GridStack', 'PhoneFrame'];
const DROP_TAGS = new Set(['head', 'script', 'style', 'link', 'meta', 'title', 'noscript', 'base']);
const WEB_ONLY_DEPS = new Set(['next', 'server-only', '@tailwindcss/postcss', 'eslint-config-next', '@next/font', 'react-dom', 'react-scripts', 'vite', '@vitejs/plugin-react', 'web-vitals', '@testing-library/react', '@testing-library/jest-dom', '@testing-library/user-event', 'react-router-dom', 'react-router', 'lucide-react', 'dexie', 'dexie-react-hooks', 'idb-keyval', 'localforage', 'motion', 'framer-motion', 'leaflet', '@types/leaflet', 'maplibre-gl', '@maplibre/maplibre-gl-leaflet', 'tailwindcss', 'postcss', 'autoprefixer', 'eslint', 'eslint-config-react-app', 'typescript', '@types/react-dom']);
// Versions bundled with Expo SDK 54 (expo/bundledNativeModules.json).
const EXTRA_DEPS = { 'expo-image': '~3.0.11', 'expo-sqlite': '~16.0.10' };

const CODE_RE = /\.(jsx?|tsx?)$/;
const WEB_STORAGE_MODULE = 'webStorage.js';

export function convertProject(inputFiles) {
  const out = new Map();
  const report = { converted: [], copied: [], skipped: [], warnings: [], notes: [], deps: {}, entry: null };
  let files = normalizeRoot(inputFiles);
  let origPkg = {};
  try { origPkg = JSON.parse(files.get('package.json') || '{}'); } catch {}
  const allDeps = { ...origPkg.dependencies, ...origPkg.devDependencies };
  // Next.js: server code stays on a server (server/), the rest becomes the app.
  let next = null;
  if (isNextProject(files, origPkg)) {
    next = prepareNext(files, origPkg, report);
    const work = new Map();
    for (const [p, src] of files) if (!CODE_RE.test(p)) work.set(p, src);
    for (const [p, src] of next.mobile) work.set(p, src);
    files = work;
  } else files = rewriteProjectAliases(files);
  const flags = {
    webStorage: false, svgImages: false, formsWired: 0,
    tailwind: !!allDeps.tailwindcss || [...files.keys()].some(k => /^tailwind\.config\.[cm]?[jt]s$/.test(k)),
    router: false, icons: new Set(), runtime: false, env: false, dexie: false, keyval: false,
    next: !!next, nextShim: !!next, forms: false, dom: false,
    files: new Set(files.keys()),
    phoneFrame: next ? null : findPhoneFrame(files),
    fonts: findFonts(files),
  };

  // 1. Parse every CSS file into RN style objects keyed by class name.
  const cssModules = new Map();
  for (const [p, src] of files) {
    if (p.endsWith('.css')) cssModules.set(p, cssToStyles(src, p, report));
  }

  // Plain (non-module) CSS is global on the web: its classes apply in every file, imported there or not.
  flags.globalCss = { styles: {}, block: new Set(), compounds: [], descendants: [] };
  for (const [cssPath, m] of cssModules) {
    if (/\.module\.css$/.test(cssPath)) continue;
    Object.assign(flags.globalCss.styles, m.styles);
    m.block.forEach(k => flags.globalCss.block.add(k));
    flags.globalCss.compounds.push(...m.compounds);
    flags.globalCss.descendants.push(...m.descendants);
  }

  // 2. Convert code files.
  let entry = null;
  for (const [p, src] of files) {
    if (p.startsWith('node_modules/') || p.startsWith('build/') || p.startsWith('dist/')) continue;
    if (next && (/\.d\.ts$/.test(p) || p === 'tsconfig.json' || p === 'jsconfig.json')) {
      // Aliases (@/…) were rewritten to relative paths; the app gets Expo's TypeScript settings.
      if (p === 'tsconfig.json') out.set(p, JSON.stringify({ extends: 'expo/tsconfig.base', compilerOptions: { strict: true }, exclude: ['server'] }, null, 2) + '\n');
      continue;
    }
    if (CODE_RE.test(p)) {
      if (/(^|\/)(setupTests|reportWebVitals|vite(\.[\w-]+)?\.config|.*\.test)\.[jt]sx?$/.test(p)) { report.skipped.push(p); continue; }
      try {
        const r = convertFile(src, p, cssModules, report, flags);
        if (r.isEntry) {
          entry = { path: p, app: r.appImport };
          report.skipped.push(p + ' (web entry → replaced by index.js)');
          // Keep what the web entry wraps around <App/> (router, context providers, query clients…).
          if (r.entrySource) {
            const entryPath = path.posix.join(path.posix.dirname(p), /\.tsx?$/.test(p) ? 'AppEntry.tsx' : 'AppEntry.jsx');
            const e = convertFile(r.entrySource, entryPath, cssModules, report, flags);
            out.set(entryPath, e.code);
            report.converted.push(entryPath);
            entry.module = entryPath;
          }
          continue;
        }
        out.set(p, r.code);
        report.converted.push(p);
      } catch (e) {
        report.warnings.push(`${p}: parse failed (${e.message.split('\n')[0]}), copied as-is`);
        out.set(p, src);
      }
    } else if (/^\.env(\.local|\.example|\.development|\.production)?$/.test(p)) {
      // Expo inlines EXPO_PUBLIC_* variables the way Vite does VITE_* (CRA: REACT_APP_*, Next: NEXT_PUBLIC_*).
      const text = typeof src === 'string' ? src : Buffer.from(src).toString('utf8');
      let renamed = text.replace(/^(\s*)(VITE_|REACT_APP_|NEXT_PUBLIC_)/gm, '$1EXPO_PUBLIC_');
      // Next.js: secrets (DATABASE_URL…) stay with the server; the app only gets public values and the server address.
      if (next) renamed = renamed.split('\n').filter(l => !/^\s*[A-Za-z_][A-Za-z0-9_]*\s*=/.test(l) || /^\s*EXPO_PUBLIC_/.test(l)).join('\n');
      const name = p === '.env.example' ? '.env.example' : '.env';
      out.set(name, (out.get(name) ? out.get(name) + '\n' : '') + renamed);
      if (renamed !== text) flags.env = true;
    } else if (p.endsWith('.css') || p === 'package.json' || p.endsWith('.html') || p.startsWith('public/')) {
      report.skipped.push(p);
    } else if (/\.(png|jpe?g|gif|webp|svg|json|md|ttf|otf)$/.test(p)) {
      out.set(p, src); report.copied.push(p);
    }
  }

  // 3. Expo scaffolding.
  if (flags.motion) {
    out.set('motion.js', MOTION_SOURCE);
    report.notes.push('motion/react (framer-motion) → motion.js: <motion.*> elements animate opacity, x, y, scale and rotate with React Native Animated (tween and spring); exit animations, layout animations and gestures other than whileTap are skipped');
  }
  if (flags.leaflet) {
    out.set('leaflet.js', LEAFLET_SOURCE);
    report.deps['react-native-webview'] = '13.15.0';
    report.notes.push('Leaflet → leaflet.js: the same L.map / tileLayer / maplibreGL / circle / marker / polyline / popup API on MapLibre GL in a WebView (pinch-zoom included; runs in Expo Go). Leaflet plugins and controls other than zoom are not carried over');
  }
  if (flags.dexie) {
    out.set('dexie.js', DEXIE_SOURCE);
    flags.webStorage = true;
    report.notes.push('Dexie (IndexedDB) → dexie.js: the same tables, indexes, queries, transactions and useLiveQuery, kept in the device\'s persistent storage (expo-sqlite). Data is held in memory while the app runs, which suits personal-size databases (thousands of rows, not millions)');
  }
  if (flags.keyval) {
    out.set('idbKeyval.js', IDB_KEYVAL_SOURCE);
    flags.webStorage = true;
    report.notes.push('idb-keyval / localforage → idbKeyval.js: the same promise API on the device\'s persistent storage (expo-sqlite)');
  }
  if (flags.webStorage) {
    out.set(WEB_STORAGE_MODULE, WEB_STORAGE_SOURCE);
    report.deps['expo-sqlite'] = EXTRA_DEPS['expo-sqlite'];
    report.notes.push(`localStorage / sessionStorage → ${WEB_STORAGE_MODULE} (persistent storage via expo-sqlite/kv-store, same synchronous API)`);
  }
  if (flags.svgImages) {
    report.deps['expo-image'] = EXTRA_DEPS['expo-image'];
    report.notes.push('SVG images are rendered with expo-image (React Native <Image> cannot draw SVG)');
  }
  if (flags.formsWired) report.notes.push(`${flags.formsWired} <form onSubmit> handler(s) wired to the submit button's onPress and the inputs' onSubmitEditing`);
  if (flags.router) {
    out.set('router.js', ROUTER_SOURCE);
    flags.runtime = true;
    report.notes.push('react-router-dom → router.js: the same Routes / Link / NavLink / useNavigate / useParams API on an in-memory history, with the Android back button');
  }
  if (flags.svg) {
    report.deps['react-native-svg'] = '15.12.1';
    report.notes.push('Inline <svg> drawings → react-native-svg (same shapes, paths and gradients)');
  }
  if (flags.icons.size) {
    out.set('icons.js', iconsSource(flags.icons));
    Object.assign(report.deps, { 'lucide-react-native': '^0.562.0', 'react-native-svg': '15.12.1' });
    report.notes.push(`lucide-react → lucide-react-native via icons.js (${flags.icons.size} icons); icon colors come from their own classes since React Native has no color inheritance`);
  }
  if (flags.nextShim && !next) {
    // next/link or next/navigation in a project that is not a Next.js app router project.
    out.set('nextShim.js', NEXT_SHIM_SOURCE);
    out.set('router.js', ROUTER_SOURCE);
    flags.router = flags.runtime = true;
  }
  if (next) {
    out.set('nextShim.js', NEXT_SHIM_SOURCE);
    out.set('NextApp.jsx', next.appSource);
    report.converted.push('NextApp.jsx');
    flags.router = true;
    out.set('router.js', ROUTER_SOURCE);
    flags.runtime = true;
    for (const [p, content] of next.server) out.set('server/' + p, content);
    // The app reads its server's address from .env (EXPO_PUBLIC_API_URL).
    const apiLine = '# Address of your Next.js server (the server/ folder, deployed), e.g. https://my-app.vercel.app\nEXPO_PUBLIC_API_URL=';
    for (const name of ['.env', '.env.example']) if (!/^\s*EXPO_PUBLIC_API_URL\s*=/m.test(out.get(name) || '')) out.set(name, apiLine + '\n' + (out.get(name) || ''));
    const sm = next.summary;
    report.server = { framework: 'next', folder: 'server', loaders: sm.loaders, actions: sm.actions, screens: sm.screens, apiRoutes: sm.apiRoutes };
    report.notes.push(`Next.js: ${sm.screens} screen(s) from ${next.appDir}/ → NextApp.jsx (folders, [params], layouts, loading / error / not-found), with Link, useRouter, usePathname and useSearchParams`);
    report.notes.push('Server code stays on the server: server/ is your Next.js project plus a few generated files — deploy it (e.g. Vercel) and put its address in EXPO_PUBLIC_API_URL (.env)');
    if (sm.loaders) report.notes.push(`${sm.loaders} file(s) with async Server Components: the data loading (everything before \`return\`) runs on the server at /api/rn/loader/…; the screen renders the result on the phone`);
    if (sm.actions) report.notes.push(`${sm.actions} server action(s) are called through /api/rn/action; screen data reloads after each one (like revalidatePath)`);
    if (sm.apiRoutes.length) report.notes.push(`API routes stay on the server (${sm.apiRoutes.join(', ')}); fetch('/api/…') in the app calls ${'${EXPO_PUBLIC_API_URL}'}/api/…`);
    if (sm.serverOnly.length) report.notes.push(`Server-only modules (database, secrets) kept out of the app: ${sm.serverOnly.join(', ')}`);
    report.notes.push(sm.hasMiddleware ? 'Your middleware/proxy is kept: allow CORS on /api/* in it if you want the web preview to reach the API' : `server/${sm.nextMajor >= 16 ? 'proxy' : 'middleware'}.ts adds CORS headers to /api/* so the web preview can call your server`);
    if (sm.sensitive.length) report.warnings.push(`The app receives these server values in full (a web page sends only the HTML it renders) — make sure none holds private data: ${sm.sensitive.join('; ')}`);
  }
  if (flags.fonts) {
    flags.runtime = true;
    report.deps['expo-font'] = '~14.0.9';
    for (const f of flags.fonts) report.deps[f.pkg] = '^0.4.0';
    report.fontsCss = fontCssUrl(flags.fonts);
    if (out.has('motion.js')) out.set('motion.js', out.get('motion.js').replace("StyleSheet, Text, TextInput, View } from 'react-native';", "StyleSheet, View } from 'react-native';\nimport { FontText as Text, FontInput as TextInput } from './reactiveWeb';"));
    report.notes.push(`Google Fonts → ${flags.fonts.map(f => `${f.family} (${f.weights.join(', ')})`).join(', ')}: loaded with expo-font at start; text picks the file for its weight`);
  }
  if (flags.runtime) {
    const globalStyles = {};
    for (const [cssPath, m] of cssModules) if (!/\.module\.css$/.test(cssPath)) Object.assign(globalStyles, m.styles);
    out.set('reactiveWeb.js', runtimeSource({ fonts: flags.fonts, tailwind: flags.tailwind, globalStyles, compounds: [...cssModules.values()].flatMap(m => m.compounds), forms: flags.forms, dom: flags.dom }));
  }
  if (flags.tailwind) {
    report.deps.twrnc = '^4.6.1';
    report.notes.push('Tailwind classes are turned into React Native styles at runtime with twrnc (hover:, group-*, animations and grid utilities have no effect on a phone)');
  }
  if (flags.env) report.notes.push('Environment variables renamed to EXPO_PUBLIC_* (import.meta.env / process.env.REACT_APP_* → process.env.EXPO_PUBLIC_*); set them in .env');
  const supabase = !!allDeps['@supabase/supabase-js'];
  if (supabase) {
    report.deps['react-native-url-polyfill'] = '^2.0.0';
    report.notes.push('Supabase: react-native-url-polyfill is loaded in Root.js. To keep users signed in between launches, pass auth: { storage: AsyncStorage, persistSession: true, detectSessionInUrl: false } to createClient (@react-native-async-storage/async-storage)');
  }
  // Relative API calls (fetch('/api/…')) reach the dev server's proxy on the web; a phone needs the API's address.
  const proxies = next ? [] : devProxies(files, origPkg);
  const apiFetch = !next && (proxies.length > 0 || flags.relativeFetch);
  if (apiFetch) {
    out.set('apiFetch.js', API_FETCH_SOURCE);
    const target = proxies[0]?.target || '';
    const apiLine = `# Address of the API your app calls with relative URLs (fetch('/api/…'))${proxies.length ? ` — taken from the dev server proxy (${proxies.map(x => x.path + ' → ' + x.target).join(', ')})` : ''}\nEXPO_PUBLIC_API_URL=${target}`;
    for (const name of ['.env', '.env.example']) if (!/^\s*EXPO_PUBLIC_API_URL\s*=/m.test(out.get(name) || '')) out.set(name, apiLine + '\n' + (out.get(name) || ''));
    report.notes.push(proxies.length
      ? `Relative API calls (fetch('/…')) go to EXPO_PUBLIC_API_URL=${target} in .env — the address your dev server proxied ${proxies.map(x => x.path).join(', ')} to`
      : "Relative API calls (fetch('/…')) go to EXPO_PUBLIC_API_URL in .env: set it to your API's address");
    if (/^http:\/\//.test(target) && !/^http:\/\/(localhost|127\.)/.test(target)) report.warnings.push(`The API address ${target} is plain http: release builds on iOS and Android refuse unencrypted connections — serve the API over https (the web preview cannot reach it either)`);
  }
  const appModule = next ? 'NextApp.jsx' : entry?.module || resolveAppModule(entry, out);
  report.entry = appModule;
  const frame = flags.phoneFrame;
  if (frame) report.notes.push(`The design is drawn as a ${frame.width}×${frame.height} phone: on a device it fills the screen (PhoneFrame), and its own status bar and home indicator are left out`);
  const pageBg = frame?.bg || [...cssModules.values()].map(m => m.pageBg).find(Boolean) || '#ffffff';
  out.set('Root.js', rootSource(appModule.replace(CODE_RE, ''), pageBg, { router: flags.router, supabase, tailwind: flags.tailwind, apiFetch, frame: !!frame, fonts: flags.fonts }));
  Object.assign(report.deps, ROOT_DEPS);
  report.root = 'Root.js';
  report.pageBg = pageBg;
  report.notes.push(`Root.js wraps the app: safe areas (notch, status bar), the page background ${pageBg} and page scrolling`);
  out.set('index.js', `import { registerRootComponent } from 'expo';\nimport Root from './Root';\n\nregisterRootComponent(Root);\n`);
  // iOS 27 closes apps built with Xcode 27 that lack the UIScene life cycle; Expo 54's template lacks it.
  out.set(IOS_SCENE_PLUGIN_PATH, IOS_SCENE_PLUGIN);
  report.notes.push(`iOS builds (expo prebuild, expo run:ios, EAS Build) adopt the UIScene life cycle through ${IOS_SCENE_PLUGIN_PATH}: without it iOS 27 closes apps built with Xcode 27 at launch`);
  out.set('app.json', JSON.stringify({ expo: { name: 'converted-app', slug: 'converted-app', version: '1.0.0', orientation: 'portrait', plugins: ['./' + IOS_SCENE_PLUGIN_PATH] } }, null, 2) + '\n');
  out.set('babel.config.js', `module.exports = function (api) {\n  api.cache(true);\n  return { presets: ['babel-preset-expo'] };\n};\n`);
  out.set('package.json', buildPackageJson(files.get('package.json'), report, { next: !!next, used: usedPackages(out) }));
  out.set('CONVERSION_REPORT.md', renderReport(report));
  return { files: out, report };
}

// Dev-server proxies: Vite's server.proxy ('/api': 'http://…' or { target: 'http://…' }) and CRA's "proxy".
function devProxies(files, pkg) {
  const found = [];
  for (const [p, src] of files) {
    if (!/^vite(\.[\w-]+)?\.config\.[cm]?[jt]s$/.test(p) || typeof src !== 'string') continue;
    const block = src.slice(src.search(/proxy\s*:/));
    if (!/proxy\s*:/.test(src)) continue;
    const re = /['"](\/[\w\-/.]*)['"]\s*:\s*(?:\{[^}]*?target\s*:\s*)?['"](https?:\/\/[^'"]+)['"]/g;
    for (let m; (m = re.exec(block));) if (!found.some(f => f.path === m[1])) found.push({ path: m[1], target: m[2].replace(/\/$/, '') });
  }
  if (typeof pkg.proxy === 'string' && /^https?:\/\//.test(pkg.proxy)) found.push({ path: '/', target: pkg.proxy.replace(/\/$/, '') });
  return found;
}

// fetch('/api/…') is relative to the page on the web (and the dev server proxies it); on a phone it needs the
// API's address. Loaded first by Root.js.
const API_FETCH_SOURCE = `// Generated by reactive.to: relative URLs in fetch() go to EXPO_PUBLIC_API_URL (.env).
const API_URL = (process.env.EXPO_PUBLIC_API_URL || '').replace(/\\/$/, '');
const webFetch = global.fetch;
if (API_URL && webFetch) {
  global.fetch = (input, init) => (typeof input === 'string' && input.startsWith('/') && !input.startsWith('//') ? webFetch(API_URL + input, init) : webFetch(input, init));
}
`;

// Versions bundled with Expo SDK 54.
const ROOT_DEPS = { 'react-native-safe-area-context': '~5.6.0', 'expo-status-bar': '~3.0.8' };

// The browser gives a web app a scrolling page, a background and room around the notch for free; on a phone the
// root of the app has to ask for each of them.
function rootSource(appPath, bg, { router = false, supabase = false, tailwind = false, apiFetch = false, frame = false, fonts = null } = {}) {
  const hex = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.test(bg) ? bg.replace(/^#(.)(.)(.)$/, '#$1$1$2$2$3$3') : null;
  const dark = hex ? (() => { const n = parseInt(hex.slice(1), 16); return (0.299 * (n >> 16) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255)) < 140; })() : false;
  return `// Generated by reactive.to: the app shell. A browser gives a web page a scrolling viewport, a background and
// room around the notch for free; on a phone the root of the app has to set them up.
${supabase ? "import 'react-native-url-polyfill/auto';\n" : ''}${apiFetch ? "import './apiFetch';\n" : ''}import { ${frame ? 'View' : 'ScrollView'} } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider${frame ? '' : ', SafeAreaView'} } from 'react-native-safe-area-context';
import App from './${appPath}';
${fonts ? `import { useFonts } from 'expo-font';\n${fontImports(fonts)}\n` : ''}${router ? "import { scrollRoot } from './reactiveWeb';\n" : ''}${tailwind ? "import tw, { useDeviceContext } from 'twrnc';\n" : ''}
const PAGE_BACKGROUND = ${JSON.stringify(bg)};

export default function Root() {
${tailwind ? '  useDeviceContext(tw); // screen size, color scheme and vw/vh units for Tailwind classes\n' : ''}${fonts ? `  const [fontsReady, fontsError] = useFonts(${fontMap(fonts)});\n` : ''}  return (
    <SafeAreaProvider>
${frame ? `      <View style={{ flex: 1, backgroundColor: PAGE_BACKGROUND }}>
        <StatusBar style="${dark ? 'light' : 'dark'}" />
        ${fonts ? '{(fontsReady || fontsError) && <App />}' : '<App />'}
      </View>
` : `      <SafeAreaView style={{ flex: 1, backgroundColor: PAGE_BACKGROUND }}>
        <StatusBar style="${dark ? 'light' : 'dark'}" />
        <ScrollView ${router ? 'ref={r => { scrollRoot.current = r; }} ' : ''}style={{ flex: 1 }} contentContainerStyle={{ flexGrow: 1 }} keyboardShouldPersistTaps="handled">
          ${fonts ? '{(fontsReady || fontsError) && <App />}' : '<App />'}
        </ScrollView>
      </SafeAreaView>
`}    </SafeAreaProvider>
  );
}
`;
}

const WEB_STORAGE_SOURCE = `// Generated by reactive.to: the web Storage API for React Native.
// localStorage persists through expo-sqlite's synchronous key-value store; sessionStorage lives in memory.
import Storage from 'expo-sqlite/kv-store';

export const localStorage = {
  getItem: key => Storage.getItemSync(String(key)),
  setItem: (key, value) => Storage.setItemSync(String(key), String(value)),
  removeItem: key => { Storage.removeItemSync(String(key)); },
  clear: () => { Storage.clearSync(); },
  key: index => Storage.getKeyByIndexSync(index),
  get length() { return Storage.getLengthSync(); },
};

const memory = new Map();
export const sessionStorage = {
  getItem: key => (memory.has(String(key)) ? memory.get(String(key)) : null),
  setItem: (key, value) => { memory.set(String(key), String(value)); },
  removeItem: key => { memory.delete(String(key)); },
  clear: () => { memory.clear(); },
  key: index => [...memory.keys()][index] ?? null,
  get length() { return memory.size; },
};
`;

// Strip a single top-level folder (zip of "my-app/...").
function normalizeRoot(files) {
  const keys = [...files.keys()].filter(k => !k.startsWith('__MACOSX/'));
  const first = keys[0]?.split('/')[0];
  const shared = first && keys.every(k => k.startsWith(first + '/'));
  const res = new Map();
  for (const k of keys) res.set(shared ? k.slice(first.length + 1) : k, files.get(k));
  return res;
}

const PAGE_SELECTOR = /^(html|body|:root|#root|#app|#__next)$/;
const VH_RE = /^(\d+(?:\.\d+)?)d?vh$/;

function cssToStyles(src, file, report) {
  const styles = {};
  let pageBg = null, fullHeightBg = null;
  const names = {}; // style key -> original class name (CSS modules can be read as styles['my-class'])
  const block = new Set(); // classes with display: block/flex/grid (never part of an inline text run)
  const compounds = [], descendants = [];
  let root;
  try { root = postcss.parse(src); } catch (e) { report.warnings.push(`${file}: CSS parse error`); return { styles, block, names, compounds, descendants }; }
  root.walkRules(rule => {
    if (rule.parent?.type === 'atrule') return; // media queries etc.
    const bgDecl = () => { let v = null; rule.walkDecls(/^background(-color)?$/, d => { const c = d.value.trim().split(/\s+/)[0]; if (/^(#|rgb|hsl|[a-z]+$)/i.test(c) && !/^(none|transparent|inherit|initial|url)/i.test(c)) v = c; }); return v; };
    if (rule.selectors.some(sel => PAGE_SELECTOR.test(sel.trim()))) pageBg = bgDecl() || pageBg;
    // Selectors we can map: .a (a class), .a.b (an element with both classes), .a b / .a .b / .a > b (inside an
    // element with class a, by tag or class). Anything else (ids, attributes, pseudo-classes) has no phone meaning.
    const targets = [];
    for (const raw of rule.selectors) {
      const sel = raw.trim();
      let m;
      if ((m = sel.match(/^\.([A-Za-z_][\w-]*)$/))) { const key = toKey(m[1]); names[key] = m[1]; targets.push({ key, label: '.' + m[1] }); }
      else if (/^(\.[A-Za-z_][\w-]*){2,}$/.test(sel)) {
        const classes = sel.slice(1).split('.').map(toKey);
        const key = classes.join('__');
        compounds.push({ classes, key });
        targets.push({ key, label: sel });
      } else if ((m = sel.match(/^\.([A-Za-z_][\w-]*)\s*(?:>\s*|\s+)(?:([a-z][a-z0-9]*)|\.([A-Za-z_][\w-]*))$/))) {
        const anc = toKey(m[1]), tag = m[2] || null, cls = m[3] ? toKey(m[3]) : null;
        const key = anc + '__in__' + (tag || cls);
        if (!descendants.some(d => d.key === key)) descendants.push({ anc, tag, cls, key });
        targets.push({ key, label: sel });
      }
    }
    if (!targets.length) return;
    const decls = [];
    rule.walkDecls(d => { if (!d.prop.startsWith('--')) decls.push([d.prop, d.value.replace(/\s*!important/, '')]); });
    // A unitless line-height multiplies the font size on the web; React Native wants points.
    const fontPx = Number((decls.find(([pr]) => pr === 'font-size')?.[1] || '').match(/^([\d.]+)px$/)?.[1]) || 16;
    for (const d of decls) if (d[0] === 'line-height' && /^[\d.]+$/.test(d[1])) d[1] = Math.round(Number(d[1]) * fontPx) + 'px';
    const st = {};
    for (const [prop, value] of decls) {
      try { Object.assign(st, transformCss([[prop, value]])); }
      catch { /* unsupported property (grid, transitions…) */ }
    }
    for (const k of Object.keys(st)) if (UNSUPPORTED_STYLE.has(k)) delete st[k];
    // A centred block with a max width (margin: 0 auto) is as wide as it may be on the web; in React Native auto
    // margins shrink it to its content.
    if (st.marginLeft === 'auto' && st.marginRight === 'auto' && st.maxWidth !== undefined && st.width === undefined) st.width = '100%';
    // Viewport units: React Native has none. A full-screen min-height/height becomes "fill the screen" (the
    // generated Root gives the app a screen-high scroll container); other vh values are dropped.
    for (const k of ['minHeight', 'height', 'maxHeight']) {
      const vh = typeof st[k] === 'string' && String(st[k]).match(VH_RE);
      if (!vh) continue;
      delete st[k];
      if (Number(vh[1]) >= 90 && k !== 'maxHeight') { st.flexGrow = 1; if (st.backgroundColor) fullHeightBg ||= st.backgroundColor; }
      else report.notes.push(`${file}: ${targets[0].label} ${k} ${vh[0]} dropped (no viewport units in React Native)`);
    }
    if (!Object.keys(st).length) return;
    for (const { key } of targets) Object.assign(styles[key] ||= {}, st);
  });
  for (const [key, s] of Object.entries(styles)) {
    if (s.display && !String(s.display).startsWith('inline')) block.add(key);
    if (s.display === 'inline-flex') s.display = 'flex';
    if (s.display !== undefined && s.display !== 'flex' && s.display !== 'none') delete s.display; // block, inline, grid…
    // A CSS flex container lays out in a row by default; React Native defaults to column.
    if (s.display === 'flex' && !s.flexDirection) s.flexDirection = 'row';
  }
  return { styles, block, names, compounds, descendants, pageBg: pageBg || fullHeightBg };
}

const toKey = cls => cls.replace(/-([a-z0-9])/g, (_, c) => c.toUpperCase()).replace(/[^\w]/g, '_');

function convertFile(src, file, cssModules, report, flags) {
  const ast = parse(src, { sourceType: 'module', plugins: ['jsx', 'typescript', 'classProperties', 'optionalChaining'] });
  const rnImports = new Set();
  const svgImports = new Set(); // react-native-svg components
  const fontAlias = new Map(); // FontText as Text: the project's Google Fonts
  const styles = { ...flags.globalCss?.styles };
  const blockKeys = new Set(flags.globalCss?.block);
  const compounds = [...(flags.globalCss?.compounds || [])], descendants = [...(flags.globalCss?.descendants || [])];
  const textKeys = new Map(); // style key → generated key holding only its text props
  const storageUsed = new Set();
  const warned = new Set();
  let isEntry = false, appImport = null, usesExpoImage = false;
  const fileWarnings = []; // dropped if this turns out to be the web entry (main.jsx), which is replaced anyway
  const warn = msg => fileWarnings.push(`${file}: ${msg}`);
  const warnOnce = (key, msg) => { if (!warned.has(key)) { warned.add(key); warn(msg); } };
  const runtime = new Set(); // helpers this file needs from reactiveWeb.js
  const nextImports = new Set(); // helpers from nextShim.js (imported as __name)
  const moduleIds = new Set(); // local names of CSS-module objects
  const routerLocals = new Set(), iconLocals = new Set();
  const motionLocals = new Set(), motionImports = new Set(); // motion.div → MotionView from motion.js
  const leafletRefs = new Set(); // refs handed to L.map(ref.current): their element becomes <LeafletView>
  let leafletView = false; // components that take className → style here
  let renderTree = null; // web entry: the element passed to root.render(...)
  const dynamic = e => { runtime.add('cx'); return t.callExpression(t.identifier('cx'), [t.identifier('styles'), e]); };
  const clsOpts = { tailwind: flags.tailwind, moduleIds, dynamic, compounds };
  const relTo = target => { let r = path.posix.relative(path.posix.dirname(file), target); if (!r.startsWith('.')) r = './' + r; return r; };

  // Text-only twin of a style key (e.g. styles.submit → styles.submitText = { color, fontWeight }).
  const textKey = key => {
    if (textKeys.has(key)) return textKeys.get(key);
    const subset = Object.fromEntries(Object.entries(styles[key] || {}).filter(([k]) => TEXT_STYLE_PROPS.has(k)));
    let name = null;
    if (Object.keys(subset).length) {
      name = key + 'Text';
      while (name in styles) name += '_';
      styles[name] = subset;
    }
    textKeys.set(key, name);
    return name;
  };
  const textOnly = e => {
    if (!e) return null;
    if (t.isCallExpression(e) && t.isIdentifier(e.callee, { name: 'cx' })) { runtime.add('cxText'); return t.callExpression(t.identifier('cxText'), e.arguments.map(a => t.cloneNode(a, true))); }
    if (t.isMemberExpression(e) && t.isIdentifier(e.object, { name: 'styles' }) && t.isIdentifier(e.property)) {
      const k = textKey(e.property.name);
      return k ? t.memberExpression(t.identifier('styles'), t.identifier(k)) : null;
    }
    if (t.isArrayExpression(e)) {
      const els = e.elements.map(textOnly).filter(Boolean);
      return els.length ? (els.length === 1 ? els[0] : t.arrayExpression(els)) : null;
    }
    if (t.isConditionalExpression(e)) {
      const a = textOnly(e.consequent), b = textOnly(e.alternate);
      return a || b ? t.conditionalExpression(t.cloneNode(e.test, true), a || t.nullLiteral(), b || t.nullLiteral()) : null;
    }
    if (t.isLogicalExpression(e, { operator: '&&' })) {
      const r = textOnly(e.right);
      return r ? t.logicalExpression('&&', t.cloneNode(e.left, true), r) : null;
    }
    if (t.isObjectExpression(e)) {
      const props = e.properties.filter(pr => t.isObjectProperty(pr) && !pr.computed && TEXT_STYLE_PROPS.has(pr.key.name ?? pr.key.value));
      return props.length ? t.objectExpression(props.map(pr => t.cloneNode(pr, true))) : null;
    }
    return null; // props.style etc.: unknown at compile time
  };
  const styleAttr = exprs => t.jsxAttribute(t.jsxIdentifier('style'), t.jsxExpressionContainer(exprs.length === 1 ? exprs[0] : t.arrayExpression(exprs)));
  const makeText = (children, inherit) => {
    rnImports.add('Text');
    const attrs = inherit.length ? [styleAttr(inherit.map(e => t.cloneNode(e, true)))] : [];
    return t.jsxElement(t.jsxOpeningElement(t.jsxIdentifier('Text'), attrs), t.jsxClosingElement(t.jsxIdentifier('Text')), children);
  };

  // A component of the project named like a React Native primitive (Figma exports often have function Text()):
  // the elements the converter writes would render it instead, recursively. Rename the project's one.
  traverse(ast, { Program(p) {
    for (const n of RN_NAMES) {
      const b = p.scope.getBinding(n);
      if (b && !(b.kind === 'module' && b.path.parentPath.node.source?.value === 'react-native')) p.scope.rename(n, p.scope.generateUid(n).replace(/^_/, '') + '_');
    }
    p.stop();
  } });

  traverse(ast, {
    ImportDeclaration(p) {
      const s = p.node.source.value;
      if (s.endsWith('.css')) {
        const cssPath = path.posix.normalize(path.posix.join(path.posix.dirname(file), s));
        const mod = cssModules.get(cssPath);
        if (mod) { Object.assign(styles, mod.styles); mod.block.forEach(k => blockKeys.add(k)); compounds.push(...mod.compounds); descendants.push(...mod.descendants); }
        const def = p.node.specifiers.find(sp => t.isImportDefaultSpecifier(sp) || t.isImportNamespaceSpecifier(sp));
        if (def && /\.module\.css$/.test(s)) {
          // CSS module: its object becomes a map of class names, resolved to the StyleSheet by cx() or statically.
          const local = p.scope.generateUidIdentifier('cssModule').name;
          p.scope.rename(def.local.name, local);
          moduleIds.add(local);
          const map = {};
          for (const [k, orig] of Object.entries(mod?.names || {})) { map[k] = k; map[orig] = k; }
          p.replaceWith(t.variableDeclaration('const', [t.variableDeclarator(t.identifier(local), t.valueToNode(map))]));
          return;
        }
        p.remove();
      } else if (s === 'react-dom/client' || (s === 'react-dom' && p.node.specifiers.some(sp => !t.isImportSpecifier(sp) || /^(render|hydrate|createRoot|hydrateRoot|unmountComponentAtNode|findDOMNode)$/.test(sp.imported.name)))) {
        isEntry = true;
      } else if (s === 'react-dom') {
        // useFormStatus / flushSync / createPortal: React Native versions in reactiveWeb.js.
        for (const sp of p.node.specifiers) {
          const n = sp.imported.name ?? sp.imported.value;
          if (sp.local.name !== n) p.scope.rename(sp.local.name, n);
          runtime.add(n);
          if (n === 'useFormStatus') flags.forms = true; else flags.dom = true;
          if (n === 'createPortal') warn('createPortal renders in place on a phone — wrap the content in a <Modal> to float it above the screen');
        }
        p.remove();
        return;
      } else if (s === 'next/link' || s === 'next/image' || s === 'next/script' || s === 'next/head' || s === 'next/dynamic' || s === 'next/legacy/image') {
        const name = { 'next/link': 'Link', 'next/image': 'Image', 'next/legacy/image': 'Image', 'next/script': 'Script', 'next/head': 'Head', 'next/dynamic': 'dynamic' }[s];
        p.node.specifiers = p.node.specifiers.map(sp => (t.isImportDefaultSpecifier(sp) ? t.importSpecifier(t.identifier(sp.local.name), t.identifier(name)) : sp));
        if (name === 'Link' || name === 'Image') p.node.specifiers.forEach(sp => routerLocals.add(sp.local.name));
        p.node.source = t.stringLiteral(relTo('nextShim'));
        flags.nextShim = true;
      } else if (s === 'next/navigation' || s === 'next/router' || s === 'next/compat/router') {
        p.node.source = t.stringLiteral(relTo('nextShim'));
        flags.nextShim = true;
      } else if (/^next\/font\//.test(s)) {
        p.node.specifiers = p.node.specifiers.map(sp => t.importSpecifier(t.identifier(sp.local.name), t.identifier('font')));
        p.node.source = t.stringLiteral(relTo('nextShim'));
        flags.nextShim = true;
      } else if (flags.next && SERVER_PKG.test(s) && p.node.importKind !== 'type' && !(p.node.specifiers.length && p.node.specifiers.every(sp => sp.importKind === 'type'))) {
        warn(`imports '${s}', which only runs on a server — the phone cannot use it`);
      } else if (s === 'react-router-dom' || s === 'react-router') {
        p.node.source = t.stringLiteral(relTo('router'));
        p.node.specifiers.forEach(sp => routerLocals.add(sp.local.name));
        flags.router = true;
      } else if (s === 'dexie' || s === 'dexie-react-hooks') {
        p.node.source = t.stringLiteral(relTo('dexie'));
        flags.dexie = true;
      } else if (s === 'idb-keyval' || s === 'localforage') {
        p.node.source = t.stringLiteral(relTo('idbKeyval'));
        flags.keyval = true;
      } else if (s === 'idb' || s === 'idb-keyval/dist/index.js') {
        warn(`'${s}' wraps IndexedDB, which React Native does not have — move this data to Dexie (converted automatically) or expo-sqlite`);
      } else if (s === 'motion/react' || s === 'framer-motion' || s === 'motion/react-client' || s === 'motion/react-m') {
        for (const sp of p.node.specifiers) if (t.isImportSpecifier(sp) && /^(motion|m)$/.test(sp.imported.name ?? sp.imported.value)) motionLocals.add(sp.local.name);
        p.node.source = t.stringLiteral(relTo('motion'));
        flags.motion = true;
      } else if (s === '@maplibre/maplibre-gl-leaflet') {
        p.remove(); // adds L.maplibreGL(), which leaflet.js has
      } else if (s === 'leaflet') {
        const def = p.node.specifiers.find(sp => t.isImportDefaultSpecifier(sp) || t.isImportNamespaceSpecifier(sp));
        p.node.source = t.stringLiteral(relTo('leaflet'));
        flags.leaflet = true;
        // L.map(mapRef.current, …): find the refs so their element can draw the map.
        const prog = p.parentPath;
        prog.traverse({ CallExpression(q) {
          const c = q.node.callee, a = q.node.arguments[0];
          const isMapCall = (t.isMemberExpression(c) && def && t.isIdentifier(c.object, { name: def.local.name }) && t.isIdentifier(c.property, { name: 'map' }))
            || p.node.specifiers.some(sp => t.isImportSpecifier(sp) && (sp.imported.name === 'map') && t.isIdentifier(c, { name: sp.local.name }));
          if (isMapCall && t.isMemberExpression(a) && t.isIdentifier(a.object) && t.isIdentifier(a.property, { name: 'current' })) leafletRefs.add(a.object.name);
        } });
      } else if (s.startsWith('figma:asset/')) {
        // Figma Make: images live in assets/ and are imported as figma:asset/<hash>.png.
        const name = s.slice('figma:asset/'.length).replace(/[?#].*$/, '');
        const hit = ['assets/' + name, 'src/assets/' + name].find(f => flags.files.has(f));
        if (hit) p.node.source = t.stringLiteral(relTo(hit));
        else warn(`${s} not found in assets/ — add the image to the project`);
      } else if (s === 'lucide-react') {
        for (const sp of p.node.specifiers) {
          if (t.isImportSpecifier(sp)) { flags.icons.add(sp.imported.name ?? sp.imported.value); iconLocals.add(sp.local.name); }
          else warn('lucide-react imported as a namespace — import icons by name so they can be converted');
        }
        p.node.source = t.stringLiteral(relTo('icons'));
      } else if (/^\.\/(App)(\.[jt]sx?)?$/.test(s)) {
        appImport = s;
      }
    },
    // Web globals that do not exist in React Native.
    // The element handed to root.render() in the web entry (main.jsx / index.js).
    CallExpression(p) {
      const c = p.node.callee;
      if (t.isMemberExpression(c) && t.isIdentifier(c.property, { name: 'render' }) && t.isJSXElement(p.node.arguments[0])) renderTree = p.node.arguments[0];
      // fetch('/api/…') is relative to the page on the web; on a phone it goes to the project's server.
      if (!flags.next && t.isIdentifier(c, { name: 'fetch' }) && !p.scope.hasBinding('fetch')) {
        const a = p.node.arguments[0];
        const head = t.isStringLiteral(a) ? a.value : t.isTemplateLiteral(a) ? a.quasis[0].value.cooked : null;
        if (head && head.startsWith('/') && !head.startsWith('//')) flags.relativeFetch = true;
      }
      if (flags.next && t.isIdentifier(c, { name: 'fetch' }) && !p.scope.hasBinding('fetch')) {
        const a = p.node.arguments[0];
        const head = t.isStringLiteral(a) ? a.value : t.isTemplateLiteral(a) ? a.quasis[0].value.cooked : null;
        if (head && head.startsWith('/') && !head.startsWith('//')) { p.node.arguments[0] = t.callExpression(t.identifier('__apiUrl'), [a]); nextImports.add('apiUrl'); }
      }
    },
    MemberExpression(p) {
      const n = p.node;
      // import.meta.env.VITE_X / process.env.REACT_APP_X → process.env.EXPO_PUBLIC_X (Expo inlines these at build time)
      if (t.isMemberExpression(n.object) && t.isMetaProperty(n.object.object) && t.isIdentifier(n.object.property, { name: 'env' }) && !n.computed && t.isIdentifier(n.property)) {
        const k = n.property.name;
        if (k === 'DEV') p.replaceWith(t.identifier('__DEV__'));
        else if (k === 'PROD') p.replaceWith(t.unaryExpression('!', t.identifier('__DEV__')));
        else if (k === 'MODE') p.replaceWith(t.conditionalExpression(t.identifier('__DEV__'), t.stringLiteral('development'), t.stringLiteral('production')));
        else { p.replaceWith(envRef(k)); flags.env = true; }
        return;
      }
      if (t.isMemberExpression(n.object) && t.isIdentifier(n.object.object, { name: 'process' }) && t.isIdentifier(n.object.property, { name: 'env' })
        && !n.computed && t.isIdentifier(n.property) && /^(REACT_APP_|NEXT_PUBLIC_)/.test(n.property.name)) {
        p.replaceWith(envRef(n.property.name)); flags.env = true;
        return;
      }
      const obj = p.node.object;
      if (!t.isIdentifier(obj) || p.scope.hasBinding(obj.name)) return;
      const prop = !p.node.computed && t.isIdentifier(p.node.property) ? p.node.property.name : null;
      if (obj.name === 'crypto' && prop === 'randomUUID') { runtime.add('randomUUID'); p.replaceWith(t.identifier('__randomUUID')); return; }
      if (obj.name === 'window' && (prop === 'localStorage' || prop === 'sessionStorage')) {
        storageUsed.add(prop);
        p.replaceWith(t.identifier(prop));
      } else if (obj.name === 'document') {
        warnOnce('document', 'uses the DOM (document.*) — not available in React Native, rewrite this part by hand');
      } else if (obj.name === 'window' && prop !== 'setTimeout' && prop !== 'clearTimeout' && prop !== 'setInterval' && prop !== 'clearInterval' && prop !== 'alert') {
        warnOnce('window', `uses window.${prop ?? '[…]'} — browser-only, check it on a device`);
      }
    },
    Identifier(p) {
      const n = p.node.name;
      if ((n === 'localStorage' || n === 'sessionStorage') && p.isReferencedIdentifier() && !p.scope.hasBinding(n)) storageUsed.add(n);
      if ((n === 'indexedDB' || n === 'IDBKeyRange') && p.isReferencedIdentifier() && !p.scope.hasBinding(n)) warnOnce('indexedDB', 'uses IndexedDB directly — React Native has none; move this data to Dexie (converted automatically) or expo-sqlite');
    },
    JSXElement(p) {
      const opening = p.node.openingElement;
      let motionEl = false;
      if (t.isJSXMemberExpression(opening.name) && t.isJSXIdentifier(opening.name.object) && motionLocals.has(opening.name.object.name) && /^[a-z]/.test(opening.name.property.name)) {
        // <motion.div …>: converted like a <div>, then drawn by motion.js's animated twin.
        opening.name = t.jsxIdentifier(opening.name.property.name);
        if (p.node.closingElement) p.node.closingElement.name = t.jsxIdentifier(opening.name.name);
        motionEl = !SVG_TAGS[opening.name.name];
      }
      if (!t.isJSXIdentifier(opening.name)) return;
      const tag = opening.name.name;
      const attrOf = n => opening.attributes.find(a => t.isJSXAttribute(a) && a.name.name === n);
      if (!/^[a-z]/.test(tag)) {
        // Custom components keep className (they pass it down to their own elements, e.g. cn('p-4', className)).
        // Router links and icons are ours: their className becomes a style.
        const cls = attrOf('className');
        if (cls && (routerLocals.has(tag) || iconLocals.has(tag))) {
          const styleA = attrOf('style');
          const all = [...classNameToStyle(cls.value, styles, clsOpts), ...(styleA && t.isJSXExpressionContainer(styleA.value) ? [styleA.value.expression] : [])];
          opening.attributes = opening.attributes.filter(a => a !== cls && a !== styleA);
          if (all.length) opening.attributes.push(styleAttr(all));
        }
        return;
      }

      if (DROP_TAGS.has(tag)) {
        if (p.parentPath.isJSXElement() || p.parentPath.isJSXFragment()) p.remove(); else p.replaceWith(t.nullLiteral());
        return;
      }
      // A design that draws its own phone brings a fake status bar and home indicator; the real ones are on the device.
      const layer = flags.phoneFrame && attrOf('data-name');
      if (layer && t.isStringLiteral(layer.value) && FAKE_PHONE_UI.test(layer.value.value)) {
        if (p.parentPath.isJSXElement() || p.parentPath.isJSXFragment()) p.remove(); else p.replaceWith(t.nullLiteral());
        return;
      }
      const inSvg = tag !== 'svg' && !!p.findParent(q => q.isJSXElement() && q.node._svg);
      if (tag === 'filter' || /^fe[A-Z]/.test(tag)) {
        // SVG filters (Figma's drop shadows and blurs) are not drawn by react-native-svg on every platform.
        warnOnce('svgFilter', 'SVG filters (drop shadows, blurs) dropped — react-native-svg does not draw them on every platform');
        if (p.parentPath.isJSXElement() || p.parentPath.isJSXFragment()) p.remove(); else p.replaceWith(t.nullLiteral());
        return;
      }
      const svgName = SVG_TAGS[tag] || (inSvg && SVG_ONLY_INSIDE[tag]);
      if (svgName) {
        p.node._svg = true; p.node._rn = 'Svg';
        flags.svg = true; svgImports.add(svgName);
        const attrs = [];
        const styleExprs = [];
        for (const a of opening.attributes) {
          if (!t.isJSXAttribute(a)) { attrs.push(a); continue; }
          const name = t.isJSXNamespacedName(a.name) ? `${a.name.namespace.name}:${a.name.name.name}` : a.name.name;
          if (tag === 'svg' && name === 'className') { styleExprs.push(...classNameToStyle(a.value, styles, clsOpts)); continue; }
          if (tag === 'svg' && name === 'style') {
            if (t.isJSXExpressionContainer(a.value) && t.isObjectExpression(a.value.expression)) {
              a.value.expression.properties = a.value.expression.properties.filter(pr => !(t.isObjectProperty(pr) && UNSUPPORTED_STYLE.has(pr.key.name || pr.key.value)));
            }
            if (t.isJSXExpressionContainer(a.value)) styleExprs.push(a.value.expression);
            continue;
          }
          if (SVG_DROP_ATTRS.has(name) || name.startsWith('aria-') || name.startsWith('data-') || name.startsWith('xmlns')) continue;
          if (name === 'onClick') { attrs.push(t.jsxAttribute(t.jsxIdentifier('onPress'), a.value)); continue; }
          if (name === 'xlinkHref' || name === 'xlink:href') { attrs.push(t.jsxAttribute(t.jsxIdentifier('href'), a.value)); continue; }
          // Figma paints with CSS variables: fill="var(--fill-0, white)" → the fallback colour.
          if (t.isStringLiteral(a.value) && a.value.value.startsWith('var(')) {
            const m = a.value.value.match(/^var\(\s*--[\w-]+\s*,\s*(.+)\)$/);
            if (!m) continue;
            attrs.push(t.jsxAttribute(t.jsxIdentifier(name), t.stringLiteral(m[1].trim())));
            continue;
          }
          attrs.push(a);
        }
        if (styleExprs.length) attrs.push(styleAttr(styleExprs));
        opening.name = t.jsxIdentifier(svgName);
        opening.attributes = attrs;
        if (p.node.closingElement) p.node.closingElement.name = t.jsxIdentifier(svgName);
        return;
      }
      const typeAttr = attrOf('type');
      const inputType = typeAttr && t.isStringLiteral(typeAttr.value) ? typeAttr.value.value : null;
      // <form action={fn}>: React 19 form actions (and Next.js server actions) get the form's fields on submit.
      let formName = null;
      const actionAttr = tag === 'form' ? attrOf('action') : null;
      if (actionAttr && t.isJSXExpressionContainer(actionAttr.value)) {
        formName = 'Form';
        p.traverse({ JSXElement(q) { if (t.isJSXIdentifier(q.node.openingElement.name, { name: 'button' })) q.node._inActionForm = true; } });
      } else if (tag === 'form') wireFormSubmit(p, opening, flags, warn);
      if ((tag === 'input' || tag === 'textarea') && attrOf('name')) formName = 'FormInput';
      if (tag === 'button' && !attrOf('onClick') && (inputType === 'submit' || (inputType === null && p.node._inActionForm))) formName = 'FormSubmit';

      let rn = null;
      const clickable = !!attrOf('onClick');
      if (VIEW_TAGS.has(tag)) rn = clickable ? 'Pressable' : 'View';
      else if (TEXT_TAGS.has(tag)) rn = 'Text';
      else if (tag === 'img') rn = 'Image';
      // A button without a handler lets the click reach the element around it; a Pressable would swallow the touch.
      else if (tag === 'button') rn = attrOf('onClick') || attrOf('onPress') || attrOf('onDoubleClick') || attrOf('onContextMenu') || formName || motionEl || opening.attributes.some(a => t.isJSXSpreadAttribute(a)) ? 'Pressable' : 'View';
      else if (tag === 'input' || tag === 'textarea') {
        rn = 'TextInput';
        if (UNSUPPORTED_INPUTS.has(inputType) && !(formName && inputType === 'hidden')) warn(`<input type="${inputType}"> became a TextInput — use Switch / a picker / a Pressable instead`);
      }
      else if (tag === 'br') { p.replaceWith(t.jsxExpressionContainer(t.stringLiteral('\n'))); return; }
      else if (tag === 'hr') rn = 'View';
      else { warn(`<${tag}> has no React Native equivalent; replaced with <View>`); rn = 'View'; }

      let jsxName = rn;
      const refAttr = attrOf('ref');
      if (leafletRefs.size && refAttr && t.isJSXExpressionContainer(refAttr.value) && t.isIdentifier(refAttr.value.expression) && leafletRefs.has(refAttr.value.expression.name)) { jsxName = 'LeafletView'; leafletView = true; }
      else if (motionEl && !formName) { jsxName = 'Motion' + ({ View: 'View', Pressable: 'Pressable', Text: 'Text', Image: 'Image', TextInput: 'TextInput' }[rn] || 'View'); motionImports.add(jsxName); }
      else if (formName) { jsxName = formName; runtime.add(formName); flags.forms = true; }
      else if (rn === 'Image' && isSvgSource(attrOf('src'), p.scope)) { jsxName = 'ExpoImage'; usesExpoImage = true; flags.svgImages = true; }
      else rnImports.add(rn);

      // One word in a box measured for another font: the web lets it stick out, React Native cuts the last letter.
      if (rn === 'Text' && t.isStringLiteral(attrOf('className')?.value) && p.node.children.length === 1) {
        const c = p.node.children[0], word = t.isJSXText(c) ? c.value : t.isJSXExpressionContainer(c) && t.isStringLiteral(c.expression) ? c.expression.value : null;
        const cls = attrOf('className').value;
        if (word && word.trim() && !/\S\s+\S/.test(word)) cls.value = cls.value.replace(/(^|\s)w-(\[[\d.]+px\])/, '$1min-w-$2');
      }

      const attrs = [];
      let styleExprs = [];
      // Classes this element always has: descendant selectors (.card h3) look them up on the ancestors.
      const ownClasses = staticClasses(attrOf('className'));
      p.node._classes = ownClasses;
      for (const a of opening.attributes) {
        if (!t.isJSXAttribute(a)) { attrs.push(a); continue; }
        const name = a.name.name;
        if (formName === 'FormInput' && (name === 'name' || (name === 'type' && inputType === 'hidden'))) { attrs.push(a); continue; }
        if (name === 'className') {
          styleExprs.push(...classNameToStyle(a.value, styles, clsOpts));
        } else if (name === 'style') {
          if (t.isJSXExpressionContainer(a.value)) {
            // { … } as React.CSSProperties: the cast means nothing in React Native.
            while (t.isTSAsExpression(a.value.expression) || t.isTSSatisfiesExpression(a.value.expression)) a.value.expression = a.value.expression.expression;
            const o = a.value.expression;
            if (t.isObjectExpression(o)) {
              // CSS custom properties ("--fill-0") only feed var() in CSS; unsupported web properties are dropped.
              o.properties = o.properties.filter(pr => !(t.isObjectProperty(pr) && (UNSUPPORTED_STYLE.has(pr.key.name || pr.key.value) || String(pr.key.value ?? '').startsWith('--'))));
              if (!o.properties.length) continue;
            }
            styleExprs.push(o);
          }
        } else if (name === 'onClick') {
          attrs.push(t.jsxAttribute(t.jsxIdentifier('onPress'), a.value));
        } else if ((name === 'onDoubleClick' || name === 'onContextMenu') && (rn === 'Pressable' || clickable)) {
          // No double click or right click on a touch screen: the long press is the usual stand-in.
          attrs.push(t.jsxAttribute(t.jsxIdentifier('onLongPress'), a.value));
        } else if (name === 'src' && rn === 'Image') {
          const v = t.isStringLiteral(a.value) ? a.value : a.value.expression;
          const isRequire = t.isIdentifier(v); // imported asset: import logo from './logo.png'
          attrs.push(t.jsxAttribute(t.jsxIdentifier('source'), t.jsxExpressionContainer(isRequire ? v : t.objectExpression([t.objectProperty(t.identifier('uri'), v)]))));
        } else if (name === 'href' && tag === 'a') {
          rnImports.add('Linking');
          const v = t.isStringLiteral(a.value) ? a.value : a.value.expression;
          attrs.push(t.jsxAttribute(t.jsxIdentifier('onPress'), t.jsxExpressionContainer(t.arrowFunctionExpression([], t.callExpression(t.memberExpression(t.identifier('Linking'), t.identifier('openURL')), [v])))));
        } else if (name === 'onChange' && rn === 'TextInput') {
          // keep handler signature: handler(event) with event.target.value
          const h = a.value.expression;
          attrs.push(t.jsxAttribute(t.jsxIdentifier('onChangeText'), t.jsxExpressionContainer(
            t.arrowFunctionExpression([t.identifier('text')], t.callExpression(h, [t.objectExpression([t.objectProperty(t.identifier('target'), t.objectExpression([t.objectProperty(t.identifier('value'), t.identifier('text'))]))])])))));
        } else if (name === 'rows' && tag === 'textarea') {
          attrs.push(t.jsxAttribute(t.jsxIdentifier('numberOfLines'), a.value));
        } else if (name === 'disabled' && rn === 'TextInput') {
          attrs.push(t.jsxAttribute(t.jsxIdentifier('editable'), t.jsxExpressionContainer(a.value ? t.unaryExpression('!', a.value.expression ?? t.booleanLiteral(true)) : t.booleanLiteral(false))));
        } else if (name === 'onSubmit' || name === 'onKeyDown' || name === 'onMouseEnter' || name === 'onMouseLeave') {
          warn(`${name} on <${tag}> dropped — no React Native equivalent`);
        } else if (name === 'type' && tag === 'input' && inputType === 'password') {
          attrs.push(t.jsxAttribute(t.jsxIdentifier('secureTextEntry')));
        } else if (name === 'type' && tag === 'input' && (inputType === 'number' || inputType === 'tel' || inputType === 'email')) {
          attrs.push(t.jsxAttribute(t.jsxIdentifier('keyboardType'), t.stringLiteral({ number: 'decimal-pad', tel: 'phone-pad', email: 'email-address' }[inputType])));
        } else if (DROP_ATTRS.has(name) || name.startsWith('aria-') || name.startsWith('data-')) {
          // dropped silently
        } else {
          attrs.push(a);
        }
      }

      // overflow: auto / scroll (Tailwind class or CSS rule): only a ScrollView scrolls on a phone.
      if (jsxName === 'View' && tag !== 'html' && tag !== 'body') {
        const cls = attrOf('className');
        const code = cls ? generate(cls.value).code : '';
        const own = styleKeysIn(styleExprs).map(k => styles[k] || {});
        const has = (axis, prop) => new RegExp(`(^|[\\s'"\`{])overflow-${axis}(auto|scroll)(?![\\w-])`).test(code) || own.some(st => /^(auto|scroll)$/.test(st[prop]));
        const vertical = has('', 'overflow') || has('y-', 'overflowY');
        const horizontal = !vertical && has('x-', 'overflowX');
        if (vertical || horizontal) {
          jsxName = 'ScrollBox'; runtime.add('ScrollBox');
          if (horizontal) attrs.push(t.jsxAttribute(t.jsxIdentifier('horizontal')));
        }
      }

      if (rn === 'TextInput' && attrOf('placeholder') && !attrOf('placeholderTextColor')) {
        // Browsers grey out placeholders by default; React Native may draw them like typed text.
        const cls = attrOf('className');
        const m = (cls ? generate(cls.value).code : '').match(/(?:^|[\s'"`{])placeholder:text-(?:\[(#[0-9a-fA-F]+|rgba?\([^\]]+\))\]|(white|black))(?![\w/-])/);
        attrs.push(t.jsxAttribute(t.jsxIdentifier('placeholderTextColor'), t.stringLiteral(m ? m[1] || m[2] : '#8a8a8a')));
      }

      const frameCls = attrOf('className');
      if (flags.phoneFrame?.file === file && jsxName === 'View' && frameCls && t.isStringLiteral(frameCls.value) && frameCls.value.value === flags.phoneFrame.cls) {
        jsxName = 'PhoneFrame'; runtime.add('PhoneFrame');
        attrs.push(...['width', 'height'].map(k => t.jsxAttribute(t.jsxIdentifier(k), t.jsxExpressionContainer(t.numericLiteral(flags.phoneFrame[k])))));
      }
      if (jsxName === 'View' && isLayeredGrid(p.node, attrOf('className'))) { jsxName = 'GridStack'; runtime.add('GridStack'); }

      const extraStyle = [];
      if (tag === 'textarea') {
        // A textarea is a multi-line field whose text starts at the top.
        attrs.push(t.jsxAttribute(t.jsxIdentifier('multiline')));
        extraStyle.push(t.objectExpression([t.objectProperty(t.identifier('textAlignVertical'), t.stringLiteral('top'))]));
      }
      // Tailwind's preflight unstyles headings (sizes come from text-* classes).
      if (HEADING_SIZE[tag] && !flags.tailwind) extraStyle.push(t.objectExpression([t.objectProperty(t.identifier('fontSize'), t.numericLiteral(HEADING_SIZE[tag])), t.objectProperty(t.identifier('fontWeight'), t.stringLiteral('700'))]));
      if (tag === 'body' || tag === 'html') extraStyle.push(t.objectExpression([t.objectProperty(t.identifier('flexGrow'), t.numericLiteral(1))]));
      if (tag === 'hr') extraStyle.push(t.objectExpression([t.objectProperty(t.identifier('height'), t.numericLiteral(1)), t.objectProperty(t.identifier('backgroundColor'), t.stringLiteral('#e5e7eb'))]));
      if (tag === 'button') {
        // Browsers centre a button's label; keep that unless the CSS positions it explicitly.
        const own = styleKeysIn(styleExprs).map(k => styles[k] || {});
        // Tailwind / runtime classes: the alignment is in the class string (flex, items-*, justify-*, text-left…).
        const clsAttr = attrOf('className');
        const clsText = clsAttr ? generate(clsAttr.value).code : '';
        const aligned = /\b(flex|inline-flex|grid|items-[a-z]+|justify-[a-z]+|text-(left|right|center|start|end)|self-[a-z]+)\b/.test(clsText);
        if (!aligned && !own.some(s => 'textAlign' in s || 'alignItems' in s || 'justifyContent' in s)) {
          extraStyle.push(t.objectExpression([t.objectProperty(t.identifier('alignItems'), t.stringLiteral('center')), t.objectProperty(t.identifier('justifyContent'), t.stringLiteral('center'))]));
        }
      }

      // CSS text properties inherit through every element; RN only inherits them from Text to Text.
      const parentEl = p.findParent(q => q.isJSXElement())?.node;
      const inherited = parentEl?._rn && parentEl._rn !== 'Text' ? parentEl._inherit || [] : [];
      p.node._rn = rn;
      if (rn === 'Text') styleExprs = [...inherited, ...extraStyle, ...styleExprs];
      else {
        styleExprs = [...extraStyle, ...styleExprs];
        const own = textOnly(styleExprs.length > 1 ? t.arrayExpression(styleExprs) : styleExprs[0]);
        p.node._inherit = own ? [...inherited, own] : inherited;
      }
      if (descendants.length) {
        const ancestors = new Set();
        for (let q = p.parentPath; q; q = q.parentPath) if (q.node?._classes) q.node._classes.forEach(c => ancestors.add(c));
        for (const d of descendants) {
          if (!ancestors.has(d.anc) || !styles[d.key]) continue;
          if (d.tag === tag || (d.cls && ownClasses.includes(d.cls))) styleExprs.push(t.memberExpression(t.identifier('styles'), t.identifier(d.key)));
        }
      }
      if (styleExprs.length) attrs.push(styleAttr(styleExprs));

      opening.name = t.jsxIdentifier(jsxName);
      opening.attributes = attrs;
      if (rn === 'Image' || rn === 'TextInput') { opening.selfClosing = true; p.node.closingElement = null; p.node.children = []; }
      else if (p.node.closingElement) p.node.closingElement.name = t.jsxIdentifier(jsxName);
      else if (tag === 'hr') opening.selfClosing = true;

      // Strings are only legal inside <Text> in RN: group text runs into one <Text> each.
      if (rn !== 'Text' && rn !== 'Image' && rn !== 'TextInput') {
        const isFlex = styleKeysIn(styleExprs).some(k => styles[k]?.display === 'flex');
        const inlineChild = c => !isFlex && isInlineText(c, blockKeys);
        p.node.children = wrapTextChildren(p.node.children, p.scope, p.node._inherit, makeText, inlineChild);
        // Tailwind's list-disc: React Native draws no list markers.
        const listCls = parentEl?._classes || [];
        if (tag === 'li' && listCls.includes('listDisc') && !listCls.includes('listInside')) {
          const marker = t.objectExpression([t.objectProperty(t.identifier('position'), t.stringLiteral('absolute')), t.objectProperty(t.identifier('left'), t.valueToNode(-14))]);
          p.node.children.unshift(makeText([t.jsxText('•')], [...(p.node._inherit || []), marker]));
        }
      }
    },
  });

  if (isEntry) {
    // Rebuild the entry as a component: its imports (minus react-dom and CSS) and the rendered tree.
    let entrySource = null;
    if (renderTree) {
      const keep = ast.program.body.filter(n => t.isImportDeclaration(n) && !/^react-dom(\/|$)/.test(n.source.value));
      entrySource = keep.map(n => generate(n).code).join('\n') + `\n\nexport default function AppEntry() {\n  return (\n    ${generate(renderTree).code}\n  );\n}\n`;
    }
    return { isEntry: true, appImport, entrySource };
  }
  report.warnings.push(...fileWarnings);

  const body = ast.program.body;
  const lastImport = () => body.findLastIndex(n => t.isImportDeclaration(n));
  // Add StyleSheet + react-native imports.
  const styleKeys = Object.keys(styles);
  const used = usedStyles(ast);
  const runtimeSheet = runtime.has('cx') || runtime.has('cxText'); // class names resolved at runtime: keep every class
  if ((styleKeys.length && used.size) || runtimeSheet) {
    rnImports.add('StyleSheet');
    const obj = t.valueToNode(Object.fromEntries(styleKeys.filter(k => runtimeSheet || used.has(k)).map(k => [k, styles[k]])));
    body.push(t.variableDeclaration('const', [t.variableDeclarator(t.identifier('styles'), t.callExpression(t.memberExpression(t.identifier('StyleSheet'), t.identifier('create')), [obj]))]));
  }
  const imports = [];
  if (flags.fonts) for (const [n, own] of [['Text', 'FontText'], ['TextInput', 'FontInput']]) if (rnImports.delete(n)) { runtime.add(own); fontAlias.set(own, n); }
  if (rnImports.size) imports.push(t.importDeclaration([...rnImports].sort().map(n => t.importSpecifier(t.identifier(n), t.identifier(n))), t.stringLiteral('react-native')));
  if (motionImports.size) imports.push(t.importDeclaration([...motionImports].sort().map(n => t.importSpecifier(t.identifier(n), t.identifier(n))), t.stringLiteral(relTo('motion'))));
  if (leafletView) imports.push(t.importDeclaration([t.importSpecifier(t.identifier('LeafletView'), t.identifier('LeafletView'))], t.stringLiteral(relTo('leaflet'))));
  if (svgImports.size) {
    const named = [...svgImports].filter(n => n !== 'Svg').sort().map(n => n === 'SvgText' ? t.importSpecifier(t.identifier('SvgText'), t.identifier('Text')) : n === 'SvgImage' ? t.importSpecifier(t.identifier('SvgImage'), t.identifier('Image')) : t.importSpecifier(t.identifier(n), t.identifier(n)));
    imports.push(t.importDeclaration([...(svgImports.has('Svg') ? [t.importDefaultSpecifier(t.identifier('Svg'))] : []), ...named], t.stringLiteral('react-native-svg')));
  }
  if (usesExpoImage) imports.push(t.importDeclaration([t.importSpecifier(t.identifier('ExpoImage'), t.identifier('Image'))], t.stringLiteral('expo-image')));
  if (storageUsed.size) {
    flags.webStorage = true;
    let rel = path.posix.relative(path.posix.dirname(file), WEB_STORAGE_MODULE.replace(CODE_RE, ''));
    if (!rel.startsWith('.')) rel = './' + rel;
    imports.push(t.importDeclaration([...storageUsed].sort().map(n => t.importSpecifier(t.identifier(n), t.identifier(n))), t.stringLiteral(rel)));
  }
  if (nextImports.size) imports.push(t.importDeclaration([...nextImports].map(n => t.importSpecifier(t.identifier('__' + n), t.identifier(n))), t.stringLiteral(relTo('nextShim'))));
  if (runtime.size) {
    flags.runtime = true;
    imports.push(t.importDeclaration([...runtime].sort().map(n => n === 'randomUUID'
      ? t.importSpecifier(t.identifier('__randomUUID'), t.identifier('randomUUID'))
      : t.importSpecifier(t.identifier(fontAlias.get(n) || n), t.identifier(n))), t.stringLiteral(relTo('reactiveWeb'))));
  }
  body.splice(lastImport() + 1, 0, ...imports);
  return { code: generate(ast, { retainLines: false, jsescOption: { minimal: true } }).code + '\n' };
}

// <form onSubmit={h}>: RN has no forms, so the submit button presses h and Enter in a field submits too.
function wireFormSubmit(p, opening, flags, warn) {
  const attr = opening.attributes.find(a => t.isJSXAttribute(a) && a.name.name === 'onSubmit');
  if (!attr || !t.isJSXExpressionContainer(attr.value)) return;
  const handler = attr.value.expression;
  const submit = () => t.arrowFunctionExpression([], t.callExpression(t.cloneNode(handler, true), [t.objectExpression([
    t.objectMethod('method', t.identifier('preventDefault'), [], t.blockStatement([])),
    t.objectMethod('method', t.identifier('stopPropagation'), [], t.blockStatement([])),
  ])]));
  let buttons = 0;
  p.traverse({
    JSXElement(q) {
      const o = q.node.openingElement;
      if (!t.isJSXIdentifier(o.name)) return;
      const has = n => o.attributes.some(a => t.isJSXAttribute(a) && a.name.name === n);
      const type = o.attributes.find(a => t.isJSXAttribute(a) && a.name.name === 'type');
      const typeVal = type && t.isStringLiteral(type.value) ? type.value.value : null;
      if (o.name.name === 'button' && (typeVal === null || typeVal === 'submit')) {
        if (has('onClick')) warn('submit <button> already has onClick — call the form\'s onSubmit handler from it by hand');
        else { o.attributes.push(t.jsxAttribute(t.jsxIdentifier('onClick'), t.jsxExpressionContainer(submit()))); buttons++; }
      } else if (o.name.name === 'input' && !UNSUPPORTED_INPUTS.has(typeVal) && !has('onSubmitEditing')) {
        o.attributes.push(t.jsxAttribute(t.jsxIdentifier('onSubmitEditing'), t.jsxExpressionContainer(submit())));
      }
    },
  });
  opening.attributes = opening.attributes.filter(a => a !== attr);
  if (buttons) flags.formsWired++;
  else warn('<form onSubmit> has no submit <button> in this component — call the handler from a Pressable by hand');
}

// What a JSX child expression renders: 'text' (string/number), 'node' (elements/nothing),
// 'mixed' (a conditional with both) or 'unknown'. Local variables and functions are followed.
function kindOf(e, scope, depth = 0) {
  if (!e || depth > 6) return 'unknown';
  if (t.isJSXElement(e) || t.isJSXFragment(e) || t.isNullLiteral(e) || t.isBooleanLiteral(e)) return 'node';
  if (t.isIdentifier(e, { name: 'undefined' })) return 'node';
  if (t.isStringLiteral(e) || t.isTemplateLiteral(e) || t.isNumericLiteral(e)) return 'text';
  if (t.isBinaryExpression(e) || (t.isUnaryExpression(e) && e.operator !== 'void')) return 'text';
  if (t.isParenthesizedExpression?.(e) || t.isTSAsExpression(e) || t.isTSNonNullExpression(e)) return kindOf(e.expression, scope, depth + 1);
  if (isChildrenRef(e)) return 'node';
  if (t.isConditionalExpression(e)) return combine(kindOf(e.consequent, scope, depth + 1), kindOf(e.alternate, scope, depth + 1));
  if (t.isLogicalExpression(e)) {
    if (e.operator === '&&') return kindOf(e.right, scope, depth + 1);
    return combine(kindOf(e.left, scope, depth + 1), kindOf(e.right, scope, depth + 1));
  }
  if (t.isCallExpression(e)) {
    const c = e.callee;
    if (t.isMemberExpression(c) && t.isIdentifier(c.property)) {
      const m = c.property.name;
      if (m === 'map' || m === 'flatMap') {
        const fn = e.arguments[0];
        const ret = (t.isArrowFunctionExpression(fn) || t.isFunctionExpression(fn)) ? returnKind(fn, scope, depth) : 'node';
        return ret === 'text' ? 'text' : 'node';
      }
      if (TEXT_METHODS.has(m)) return 'text';
    }
    if (t.isIdentifier(c)) {
      const b = scope.getBinding(c.name);
      const fn = b?.path.isFunctionDeclaration() ? b.path.node : b?.path.isVariableDeclarator() ? b.path.node.init : null;
      if (fn && (t.isFunction(fn))) return returnKind(fn, b.path.scope, depth);
    }
    return 'unknown';
  }
  if (t.isIdentifier(e)) {
    const b = scope.getBinding(e.name);
    if (b?.path.isVariableDeclarator() && b.constant && b.path.node.init && t.isIdentifier(b.path.node.id)) return kindOf(b.path.node.init, b.path.scope, depth + 1);
    return 'unknown';
  }
  return 'unknown';
}

function combine(a, b) {
  if (a === b) return a;
  if (a === 'node' || b === 'node') return 'mixed';
  if (a === 'mixed' || b === 'mixed') return 'mixed';
  return 'text'; // text + unknown: render inside <Text>
}

function returnKind(fn, scope, depth) {
  if (!t.isBlockStatement(fn.body)) return kindOf(fn.body, scope, depth + 1);
  const kinds = [];
  (function visit(stmts) {
    for (const s of stmts) {
      if (t.isReturnStatement(s)) kinds.push(s.argument ? kindOf(s.argument, scope, depth + 1) : 'node');
      else if (t.isIfStatement(s)) { visit([s.consequent]); if (s.alternate) visit([s.alternate]); }
      else if (t.isBlockStatement(s)) visit(s.body);
      else if (t.isSwitchStatement(s)) s.cases.forEach(c => visit(c.consequent));
    }
  })(fn.body.body);
  if (!kinds.length) return 'unknown';
  return kinds.reduce(combine);
}

const isChildrenRef = e => t.isIdentifier(e, { name: 'children' }) || (t.isMemberExpression(e) && t.isIdentifier(e.property, { name: 'children' }));

// Inside a non-Text element: consecutive text pieces (JSX text, string expressions) become one <Text>,
// conditionals mixing strings and elements get their string branches wrapped, stray whitespace is dropped.
function wrapTextChildren(children, scope, inherit = [], makeText, inlineChild = () => false) {
  const out = [];
  let run = [];
  const flush = () => {
    const trailing = [];
    while (run.length && t.isJSXText(run.at(-1)) && !run.at(-1).value.trim()) trailing.unshift(run.pop());
    if (run.length === 1 && t.isJSXElement(run[0])) out.push(run[0]); // a lone inline element needs no wrapper
    else if (run.length) out.push(makeText(run, inherit));
    out.push(...trailing.filter(w => w.value.includes('\n'))); // line breaks only format the code
    run = [];
  };
  const wrapBranches = e => {
    if (t.isConditionalExpression(e)) return t.conditionalExpression(e.test, wrapBranches(e.consequent), wrapBranches(e.alternate));
    if (t.isLogicalExpression(e)) return t.logicalExpression(e.operator, e.operator === '&&' ? e.left : wrapBranches(e.left), wrapBranches(e.right));
    const k = kindOf(e, scope);
    if (k === 'node') return e;
    if (k === 'mixed') return e; // nested too deep; leave as is
    return makeText([t.jsxExpressionContainer(e)], inherit);
  };
  for (const c of children) {
    if (t.isJSXText(c)) {
      if (c.value.trim() || run.length) run.push(c);
      // Whitespace with a line break is stripped by JSX and keeps the output readable; a bare " " would be a
      // string child, which RN rejects outside <Text>.
      else if (c.value.includes('\n')) out.push(c);
      continue;
    }
    if (t.isJSXExpressionContainer(c) && !t.isJSXEmptyExpression(c.expression)) {
      const k = kindOf(c.expression, scope);
      if (k === 'node' || k === 'mixed') guardAnd(c);
      if (k === 'node') { flush(); out.push(c); continue; }
      if (k === 'mixed') { flush(); out.push(t.jsxExpressionContainer(wrapBranches(c.expression))); continue; }
      run.push(c);
      continue;
    }
    if (inlineChild(c)) { run.push(c); continue; }
    flush();
    out.push(c);
  }
  flush();
  return out;
}

// `{error && <X/>}` renders "" (or 0 for `{list.length && …}`) when the left side is falsy: fine in a browser,
// a crash outside <Text> in React Native. Coerce such left sides to a boolean.
function guardAnd(container) {
  const e = container.expression;
  if (t.isLogicalExpression(e, { operator: '&&' }) && !isBooleanish(e.left)) {
    container.expression = t.logicalExpression('&&', t.unaryExpression('!', t.unaryExpression('!', e.left)), e.right);
  }
}

const BOOL_METHODS = new Set(['includes', 'some', 'every', 'has', 'startsWith', 'endsWith', 'test', 'isArray', 'hasOwnProperty']);
function isBooleanish(e) {
  if (t.isBooleanLiteral(e) || t.isUnaryExpression(e, { operator: '!' })) return true;
  if (t.isBinaryExpression(e)) return ['===', '!==', '==', '!=', '<', '>', '<=', '>=', 'instanceof', 'in'].includes(e.operator);
  if (t.isLogicalExpression(e)) return isBooleanish(e.left) && isBooleanish(e.right);
  if (t.isCallExpression(e) && t.isMemberExpression(e.callee) && t.isIdentifier(e.callee.property)) return BOOL_METHODS.has(e.callee.property.name);
  return false;
}

// <span>/<strong>/<a>… that is not made block-level by its class.
function isInlineText(c, blockKeys) {
  if (!t.isJSXElement(c) || !t.isJSXIdentifier(c.openingElement.name) || !INLINE_TEXT_TAGS.has(c.openingElement.name.name)) return false;
  const cls = c.openingElement.attributes.find(a => t.isJSXAttribute(a) && a.name.name === 'className');
  if (!cls) return true;
  const v = t.isStringLiteral(cls.value) ? cls.value.value : t.isJSXExpressionContainer(cls.value) && t.isStringLiteral(cls.value.expression) ? cls.value.expression.value : null;
  if (v === null) return false; // dynamic class: could be block
  return !v.split(/\s+/).filter(Boolean).some(k => blockKeys.has(toKey(k)));
}

function isSvgSource(attr, scope) {
  if (!attr) return false;
  const v = t.isStringLiteral(attr.value) ? attr.value : attr.value?.expression;
  if (t.isStringLiteral(v)) return /\.svg(\?|#|$)/i.test(v.value);
  if (t.isIdentifier(v)) {
    const b = scope.getBinding(v.name);
    const decl = b?.path.parentPath?.node;
    return b?.kind === 'module' && t.isImportDeclaration(decl) && /\.svg$/i.test(decl.source.value);
  }
  return false;
}

function styleKeysIn(exprs) {
  const keys = [];
  const visit = e => {
    if (!e) return;
    if (t.isMemberExpression(e) && t.isIdentifier(e.object, { name: 'styles' }) && t.isIdentifier(e.property)) keys.push(e.property.name);
    else if (t.isArrayExpression(e)) e.elements.forEach(visit);
    else if (t.isConditionalExpression(e)) { visit(e.consequent); visit(e.alternate); }
    else if (t.isLogicalExpression(e)) visit(e.right);
  };
  exprs.forEach(visit);
  return keys;
}

function usedStyles(ast) {
  const used = new Set();
  traverse(ast, { MemberExpression(p) { if (t.isIdentifier(p.node.object, { name: 'styles' }) && t.isIdentifier(p.node.property)) used.add(p.node.property.name); } });
  return used;
}

// className → style expressions. Static class strings map to styles.<key> at conversion time; anything that
// cannot be resolved here (variables, function calls like cn(), NavLink functions, Tailwind classes) is
// resolved at runtime by cx() from reactiveWeb.js.
function classNameToStyle(value, styles, opts) {
  const ref = cls => { const k = toKey(cls); return styles[k] ? t.memberExpression(t.identifier('styles'), t.identifier(k)) : null; };
  const fromString = str => {
    const parts = str.split(/\s+/).filter(Boolean);
    const out = parts.map(ref).filter(Boolean);
    // .a.b rules apply when the element has every one of their classes.
    const keys = parts.map(toKey);
    for (const c of opts.compounds || []) if (c.classes.every(k => keys.includes(k)) && styles[c.key]) out.push(t.memberExpression(t.identifier('styles'), t.identifier(c.key)));
    const rest = parts.filter(c => !styles[toKey(c)] && !(opts.compounds || []).some(cm => cm.classes.includes(toKey(c))));
    if (opts.tailwind && rest.length) out.push(opts.dynamic(t.stringLiteral(rest.join(' '))));
    return out;
  };
  const one = r => (r.length ? (r.length === 1 ? r[0] : t.arrayExpression(r)) : t.nullLiteral());
  const stat = e => {
    if (t.isStringLiteral(e)) return fromString(e.value);
    if (t.isMemberExpression(e) && t.isIdentifier(e.object) && opts.moduleIds.has(e.object.name)) {
      const k = e.computed ? (t.isStringLiteral(e.property) ? e.property.value : null) : e.property.name;
      if (k == null) return null;
      const r = ref(k);
      return r ? [r] : [];
    }
    if (t.isConditionalExpression(e)) {
      const a = stat(e.consequent), b = stat(e.alternate);
      return a && b ? [t.conditionalExpression(e.test, one(a), one(b))] : null;
    }
    if (t.isLogicalExpression(e, { operator: '&&' })) {
      const r = stat(e.right);
      return r ? (r.length ? [t.logicalExpression('&&', e.left, one(r))] : []) : null;
    }
    if (t.isTemplateLiteral(e)) {
      // `bg-${color}-500` builds a class name out of pieces: only whole words separated by spaces are static.
      for (let i = 0; i < e.expressions.length; i++) {
        const before = e.quasis[i].value.cooked, after = e.quasis[i + 1].value.cooked;
        if ((before && !/\s$/.test(before)) || (after && !/^\s/.test(after))) return null;
      }
      const out = [];
      for (const q of e.quasis) out.push(...fromString(q.value.cooked));
      for (const x of e.expressions) { const r = stat(x); if (!r) return null; out.push(...r); }
      return out;
    }
    return null;
  };
  if (t.isStringLiteral(value)) return fromString(value.value);
  if (t.isJSXExpressionContainer(value)) return stat(value.expression) ?? [opts.dynamic(value.expression)];
  return [];
}

// <div class="inline-grid"> whose elements are all placed in the first cell: a stack of layers, not a grid.
function isLayeredGrid(node, clsAttr) {
  const classes = a => (a && t.isStringLiteral(a.value) ? a.value.value.split(/\s+/) : []);
  const own = classes(clsAttr);
  if (!own.includes('inline-grid') && !own.includes('grid')) return false;
  const kids = node.children.filter(c => t.isJSXElement(c));
  const placed = kids.map(c => classes(c.openingElement.attributes.find(a => t.isJSXAttribute(a) && a.name.name === 'className')))
    .filter((_, i) => /^[a-z]/.test(kids[i].openingElement.name.name || ''));
  return placed.length > 1 && placed.every(c => (c.includes('col-1') && c.includes('row-1')) || c.includes('[grid-area:1_/_1]'));
}

function staticClasses(attr) {
  if (!attr) return [];
  const v = t.isJSXExpressionContainer(attr.value) ? attr.value.expression : attr.value;
  if (t.isStringLiteral(v)) return v.value.split(/\s+/).filter(Boolean).map(toKey);
  if (t.isTemplateLiteral(v)) return v.quasis.map(q => q.value.cooked).join(' ').split(/\s+/).filter(c => /^[A-Za-z_][\w-]*$/.test(c)).map(toKey);
  return [];
}

const envRef = name => t.memberExpression(t.memberExpression(t.identifier('process'), t.identifier('env')), t.identifier('EXPO_PUBLIC_' + name.replace(/^(VITE_|REACT_APP_|NEXT_PUBLIC_)/, '')));

function resolveAppModule(entry, out) {
  if (entry?.app) {
    const base = path.posix.join(path.posix.dirname(entry.path), entry.app);
    const hit = [...out.keys()].find(k => k.replace(CODE_RE, '') === base.replace(CODE_RE, ''));
    if (hit) return hit;
  }
  return [...out.keys()].find(k => /(^|\/)App\.[jt]sx?$/.test(k)) || [...out.keys()].find(k => CODE_RE.test(k) && k !== WEB_STORAGE_MODULE) || 'App.js';
}

// Packages imported by code the app can reach from index.js. A web project's package.json often lists far more
// (UI kits copied in and never used), and web-only packages stop `npm install` with React version conflicts.
function usedPackages(out) {
  const used = new Set(), seen = new Set(), queue = ['index.js'];
  const find = base => ['', '.tsx', '.ts', '.jsx', '.js', '.mjs', '.json', '/index.tsx', '/index.ts', '/index.jsx', '/index.js'].map(e => path.posix.normalize(base) + e).find(f => out.has(f));
  while (queue.length) {
    const file = queue.pop();
    if (seen.has(file)) continue;
    seen.add(file);
    const src = out.get(file);
    if (typeof src !== 'string' || !CODE_RE.test(file)) continue;
    for (const m of src.matchAll(/(?:\bfrom\s*|\bimport\s*\(?\s*|\brequire\(\s*)['"]([^'"\n]+)['"]/g)) {
      const s = m[1];
      const hit = s.startsWith('.') ? find(path.posix.join(path.posix.dirname(file), s)) : null;
      if (hit) queue.push(hit);
      else if (!s.startsWith('.')) used.add(s.startsWith('@') ? s.split('/').slice(0, 2).join('/') : s.split('/')[0]);
    }
  }
  return used;
}

function buildPackageJson(orig, report, { next = false, used = null } = {}) {
  let pkg = {};
  try { pkg = orig ? JSON.parse(orig) : {}; } catch { report.warnings.push('package.json: invalid JSON'); }
  const deps = {}, unused = [];
  for (const [k, v] of Object.entries(pkg.dependencies || {})) {
    if (WEB_ONLY_DEPS.has(k) || (next && (SERVER_PKG.test(k) || k.startsWith('@types/') || k.startsWith('@next/')))) continue;
    if (used && !used.has(k)) { unused.push(k); continue; }
    deps[k] = v;
  }
  if (unused.length) report.notes.push(`Packages no screen of the app imports were left out of package.json: ${unused.join(', ')}`);
  Object.assign(deps, { expo: '~54.0.0', react: '19.1.0', 'react-native': '0.81.4' }, report.deps);
  return JSON.stringify({
    name: pkg.name || 'converted-app', version: pkg.version || '1.0.0', main: 'index.js',
    scripts: { start: 'expo start', android: 'expo run:android', ios: 'expo run:ios', web: 'expo start --web' },
    dependencies: deps,
    devDependencies: { 'babel-preset-expo': '~54.0.0' },
  }, null, 2) + '\n';
}

function renderReport(r) {
  const list = (items, empty) => items.map(w => `- ${w}`).join('\n') || empty;
  const server = r.server ? `\n## Your server\n\nThis is a Next.js app: its server code (database queries, server actions, API routes) cannot run on a phone, so it stays on a server and the app calls it.\n\n1. Deploy the \`server/\` folder: it is your Next.js project plus a few generated files (\`app/api/rn/…\`, \`rn/\`${r.server.apiRoutes ? '' : ''}). On Vercel, set the project's root directory to \`server\`. Set the same environment variables as before (DATABASE_URL…).\n2. Put its address in this app's \`.env\`: \`EXPO_PUBLIC_API_URL=https://your-app.vercel.app\`\n3. Re-deploy \`server/\` after you change server code, and convert again after you change a page's data loading.\n\n- Screens that load data on the server: ${r.server.loaders}\n- Server actions: ${r.server.actions}\n- API routes: ${r.server.apiRoutes.join(', ') || 'none'}\n` : '';
  return `# Conversion report\n\nGenerated by reactive.to\n\n- Converted files: ${r.converted.length}\n- Copied assets: ${r.copied.length}\n- Skipped: ${r.skipped.length}\n- Warnings: ${r.warnings.length}\n- App entry: \`${r.entry}\`\n${server}\n## Warnings\n\n${list(r.warnings, '_None_')}\n\n## Adapted automatically\n\n${list(r.notes, '_Nothing beyond the standard mappings_')}\n\n## Next steps\n\n\`\`\`bash\nnpm install\nnpx expo start\n\`\`\`\n`;
}
