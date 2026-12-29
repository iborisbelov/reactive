// Job pipeline: unzip upload -> convert -> zip result -> bundle web preview.
// User code is never executed on the server: esbuild only parses/bundles it.
import AdmZip from 'adm-zip';
import * as esbuild from 'esbuild';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { convertProject } from './converter/index.mjs';
import { confine, NO_TSCONFIG } from './confine.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const MAX_FILES = 2000;
const MAX_UNPACKED = 50 * 1024 * 1024;
const TEXT_RE = /\.(jsx?|tsx?|css|json|md|html|svg|txt)$/;

export function readUpload(zipPath) {
  const zip = new AdmZip(zipPath);
  const files = new Map();
  let total = 0;
  for (const e of zip.getEntries()) {
    if (e.isDirectory) continue;
    const name = path.posix.normalize(e.entryName.replace(/\\/g, '/'));
    if (name.startsWith('..') || path.posix.isAbsolute(name) || /(^|\/)node_modules\//.test(name) || name.includes('/.git/') || name.startsWith('.git/')) continue;
    total += e.header.size;
    if (files.size >= MAX_FILES || total > MAX_UNPACKED) throw new Error('Archive is too large (limit: 2000 files / 50 MB unpacked, node_modules excluded)');
    const buf = e.getData();
    files.set(name, TEXT_RE.test(name) ? buf.toString('utf8') : buf);
  }
  if (!files.size) throw new Error('Archive is empty');
  return files;
}

export async function processJob(dir) {
  const files = readUpload(path.join(dir, 'upload.zip'));
  const { files: out, report } = convertProject(files);
  if (!report.converted.length) throw new Error('No React source files (.js/.jsx/.ts/.tsx) found in archive');

  // Write project + zip.
  const projDir = path.join(dir, 'output');
  fs.rmSync(projDir, { recursive: true, force: true });
  const zip = new AdmZip();
  for (const [p, content] of out) {
    const abs = path.join(projDir, p);
    fs.mkdirSync(path.dirname(abs), { recursive: true });
    fs.writeFileSync(abs, content);
    zip.addFile(`converted-app/${p}`, Buffer.isBuffer(content) ? content : Buffer.from(content));
  }
  zip.writeZip(path.join(dir, 'result.zip'));

  // Source tree for the in-browser code viewer.
  const tree = [...out.keys()].filter(p => typeof out.get(p) === 'string').sort();
  fs.writeFileSync(path.join(dir, 'tree.json'), JSON.stringify(tree));

  const preview = await buildPreview(projDir, report);
  fs.writeFileSync(path.join(dir, 'preview.html'), preview);
  return report;
}

// After a change (the server address): rebuild result.zip, the file tree and the preview from what is on disk in output/.
export async function rebuildFromOutput(dir, report) {
  const projDir = path.join(dir, 'output');
  const files = [];
  (function walk(d) {
    for (const f of fs.readdirSync(d, { withFileTypes: true })) {
      const abs = path.join(d, f.name);
      if (f.isDirectory()) walk(abs);
      else if (!f.name.startsWith('__preview')) files.push(path.relative(projDir, abs).split(path.sep).join('/'));
    }
  })(projDir);
  const preview = await buildPreview(projDir, report); // throws if the edited code no longer bundles
  const zip = new AdmZip();
  for (const p of files) zip.addFile(`converted-app/${p}`, fs.readFileSync(path.join(projDir, p)));
  zip.writeZip(path.join(dir, 'result.zip'));
  fs.writeFileSync(path.join(dir, 'tree.json'), JSON.stringify(files.filter(p => TEXT_RE.test(p)).sort()));
  fs.writeFileSync(path.join(dir, 'preview.html'), preview);
  fs.rmSync(path.join(dir, 'snack.json'), { force: true }); // the phone preview is rebuilt on next request
}

// EXPO_PUBLIC_* values from the converted project's .env (Expo inlines them at build time; so does the preview).
export function publicEnv(projDir) {
  const env = { NODE_ENV: 'production' };
  try {
    for (const line of fs.readFileSync(path.join(projDir, '.env'), 'utf8').split('\n')) {
      const m = line.match(/^\s*(EXPO_PUBLIC_[A-Z0-9_]+)\s*=\s*(.*?)\s*$/i);
      if (m) env[m[1]] = m[2].replace(/^(['"])(.*)\1$/, '$2');
    }
  } catch {}
  return env;
}

async function buildPreview(projDir, report) {
  const appRel = './' + report.entry;
  const entry = path.join(projDir, '__preview_entry.js');
  fs.writeFileSync(entry, `import { AppRegistry } from 'react-native';\nimport App from ${JSON.stringify(appRel)};\nAppRegistry.registerComponent('App', () => App);\nAppRegistry.runApplication('App', { rootTag: document.getElementById('root') });\n`);

  const stubbed = new Set();
  const result = await esbuild.build({
    entryPoints: [entry],
    bundle: true, minify: true, write: false, format: 'iife', target: 'es2020',
    absWorkingDir: projDir,
    nodePaths: [path.join(ROOT, 'node_modules')],
    alias: { 'react-native': 'react-native-web' },
    resolveExtensions: ['.web.tsx', '.web.ts', '.web.js', '.tsx', '.ts', '.jsx', '.js', '.json'],
    loader: { '.js': 'jsx', '.png': 'dataurl', '.jpg': 'dataurl', '.jpeg': 'dataurl', '.gif': 'dataurl', '.webp': 'dataurl', '.ttf': 'empty', '.otf': 'empty' },
    jsx: 'automatic',
    define: { 'process.env': JSON.stringify(publicEnv(projDir)), __DEV__: 'false', global: 'window' },
    logLevel: 'silent', tsconfigRaw: NO_TSCONFIG,
    plugins: [confine(projDir, path.join(ROOT, 'node_modules')), {
      // Expo modules the converter itself adds, mapped to browser equivalents.
      name: 'expo-web-shims',
      setup(b) {
        b.onResolve({ filter: /^(expo-image|expo-font|react-native-webview|expo-sqlite\/kv-store)$/ }, a => ({ path: a.path, namespace: 'expo-shim' }));
        // Google Fonts come from their stylesheet in the browser (see fontsCss below), not from the npm packages.
        b.onResolve({ filter: /^@expo-google-fonts\// }, a => ({ path: a.path, namespace: 'google-font' }));
        b.onLoad({ filter: /.*/, namespace: 'google-font' }, () => ({ loader: 'js', contents: 'module.exports = new Proxy({}, { get: (_, k) => k === "__esModule" ? false : 1 });' }));
        b.onLoad({ filter: /.*/, namespace: 'expo-shim' }, a => ({ resolveDir: ROOT, loader: 'js', contents: EXPO_SHIMS[a.path] }));
        // react-native-svg's index also pulls native-only TurboModules; react-native-web has no TurboModuleRegistry.
        b.onResolve({ filter: /fabric\/Native[A-Za-z]*Module(\.js)?$/ }, a => (/react-native-svg/.test(a.importer) ? { path: a.path, namespace: 'native-null' } : undefined));
        b.onLoad({ filter: /.*/, namespace: 'native-null' }, () => ({ loader: 'js', contents: 'export default null;' }));
        // SVG as a base64 data URL: the raw-text form breaks inside the CSS url() react-native-web renders images with.
        b.onLoad({ filter: /\.svg$/ }, a => ({ loader: 'js', contents: `export default ${JSON.stringify('data:image/svg+xml;base64,' + fs.readFileSync(a.path).toString('base64'))};` }));
      },
    }, {
      // Third-party packages of the user's project are not installed on our side: stub them so the preview still renders.
      name: 'stub-unknown',
      setup(b) {
        b.onResolve({ filter: /^[^./]/ }, async args => {
          if (args.pluginData === 'stub-check') return;
          const r = await b.resolve(args.path, { kind: args.kind, resolveDir: args.resolveDir, pluginData: 'stub-check' });
          if (r.errors.length) { stubbed.add(args.path); return { path: args.path, namespace: 'stub' }; }
          return r;
        });
        b.onLoad({ filter: /.*/, namespace: 'stub' }, () => ({
          contents: `const S = new Proxy(function Stub(){ return null; }, { get: (t, k) => k === '__esModule' ? true : k === 'default' ? S : S }); module.exports = S;`,
          loader: 'js',
        }));
      },
    }],
  });
  fs.rmSync(entry);
  if (stubbed.size) report.warnings.push(`Preview: packages stubbed (not available in browser preview): ${[...stubbed].join(', ')}`);

  const js = result.outputFiles[0].text.replace(/<\/script/gi, '<\\/script');
  return `<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">${report.fontsCss ? `<link rel="stylesheet" href="${report.fontsCss.replace(/&/g, '&amp;')}"><script>globalThis.__cssFonts = true</script>` : ''}
<style>html,body,#root{height:100%;margin:0}body{font-family:-apple-system,system-ui,sans-serif;display:flex}#root{flex:1;display:flex}
*{scrollbar-width:none}*::-webkit-scrollbar{display:none}
.wm{position:fixed;bottom:8px;right:8px;font:600 11px system-ui;color:#fff;background:#111;padding:4px 8px;border-radius:6px;opacity:.75;pointer-events:none;z-index:99999}</style>
</head><body><div id="root"></div><div class="wm">Preview · reactive.to</div><script>${STORAGE_SHIM}</script><script>${js}</script></body></html>`;
}

const EXPO_SHIMS = {
  'react-native-webview': `export const WebView = () => null;`, // maps use an iframe in the browser
  'expo-font': `export const useFonts = () => [true, null]; export const loadAsync = async () => {}; export const isLoaded = () => true;`,
  'expo-image': `export { Image } from 'react-native';`,
  // Backed by window.localStorage (the in-memory STORAGE_SHIM inside the sandboxed preview).
  'expo-sqlite/kv-store': `const s = window.localStorage; export default { getItemSync: k => s.getItem(k), setItemSync: (k, v) => s.setItem(k, v), removeItemSync: k => (s.removeItem(k), true), clearSync: () => (s.clear(), true), getKeyByIndexSync: i => s.key(i), getLengthSync: () => s.length, getAllKeysSync: () => Array.from({ length: s.length }, (_, i) => s.key(i)) };`,
};

// The preview runs in a sandbox with an opaque origin, where touching localStorage/sessionStorage throws a
// SecurityError and blanks the whole app. Swap in an in-memory Storage only when the real one is unavailable.
const STORAGE_SHIM = `(function(){function mem(){var d=Object.create(null);return{getItem:function(k){k=String(k);return k in d?d[k]:null},setItem:function(k,v){d[String(k)]=String(v)},removeItem:function(k){delete d[String(k)]},clear:function(){d=Object.create(null)},key:function(i){var ks=Object.keys(d);return i<ks.length?ks[i]:null},get length(){return Object.keys(d).length}}}["localStorage","sessionStorage"].forEach(function(n){try{window[n].length}catch(e){try{Object.defineProperty(window,n,{value:mem(),configurable:true})}catch(_){}}})})();`;

