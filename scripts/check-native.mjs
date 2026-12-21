// Converts sample projects and renders each result in Node against a strict `react-native` stand-in
// (scripts/rn-strict.mjs) that throws where a real device would crash. Exit code 1 if any sample fails.
//   node scripts/check-native.mjs samples/todo-app samples/expense-tracker
//   node scripts/check-native.mjs --converted data/jobs/<id>/output   (check an existing conversion)
import * as esbuild from 'esbuild';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
import { convertProject } from '../lib/converter/index.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const args = process.argv.slice(2);
const converted = args[0] === '--converted';
const dirs = (converted ? args.slice(1) : args);
if (!dirs.length) dirs.push('samples/todo-app', 'samples/expense-tracker');

function readDir(dir) {
  const files = new Map();
  (function walk(d) {
    for (const f of fs.readdirSync(d, { withFileTypes: true })) {
      if (f.name === 'node_modules') continue;
      const p = path.join(d, f.name);
      f.isDirectory() ? walk(p) : files.set(path.relative(dir, p), fs.readFileSync(p, 'utf8'));
    }
  })(dir);
  return files;
}

async function check(dir) {
  let projDir = path.resolve(dir), entry, warnings = [];
  if (!converted) {
    const { files, report } = convertProject(readDir(dir));
    projDir = fs.mkdtempSync(path.join(os.tmpdir(), 'reactive-check-'));
    for (const [p, c] of files) { fs.mkdirSync(path.dirname(path.join(projDir, p)), { recursive: true }); fs.writeFileSync(path.join(projDir, p), c); }
    entry = report.entry;
    warnings = report.warnings;
  } else {
    projDir = fs.mkdtempSync(path.join(os.tmpdir(), 'reactive-check-'));
    fs.cpSync(path.resolve(dir), projDir, { recursive: true });
    const idx = fs.readFileSync(path.join(projDir, 'index.js'), 'utf8');
    const shell = fs.existsSync(path.join(projDir, 'Root.js')) ? fs.readFileSync(path.join(projDir, 'Root.js'), 'utf8') : idx;
    entry = shell.match(/import App from '\.\/(.+?)'/)[1];
  }
  const entryFile = path.join(projDir, '__check_entry.jsx');
  fs.writeFileSync(entryFile, `import React from 'react';\nimport { renderToString } from 'react-dom/server';\nimport App from './${entry}';\nexport default () => renderToString(<App />);\n`);
  const outFile = path.join(projDir, '__check_bundle.cjs');
  await esbuild.build({
    entryPoints: [entryFile], outfile: outFile, bundle: true, format: 'cjs', platform: 'node', jsx: 'automatic',
    absWorkingDir: projDir, nodePaths: [path.join(ROOT, 'node_modules')], logLevel: 'silent',
    loader: { '.js': 'jsx', '.png': 'file', '.jpg': 'file', '.jpeg': 'file', '.gif': 'file', '.webp': 'file', '.svg': 'file', '.ttf': 'empty', '.otf': 'empty' },
    define: { 'process.env.NODE_ENV': '"production"', __DEV__: 'false' },
    plugins: [{
      name: 'native-env',
      setup(b) {
        b.onResolve({ filter: /^react-native$/ }, () => ({ path: path.join(ROOT, 'scripts/rn-strict.mjs') }));
        b.onResolve({ filter: /^expo-image$/ }, () => ({ path: 'expo-image', namespace: 'virtual' }));
        b.onResolve({ filter: /^expo-sqlite\/kv-store$/ }, () => ({ path: 'kv-store', namespace: 'virtual' }));
        b.onResolve({ filter: /^react-native-webview$/ }, () => ({ path: 'webview', namespace: 'virtual' }));
        b.onResolve({ filter: /^expo-font$/ }, () => ({ path: 'expo-font', namespace: 'font' }));
        b.onResolve({ filter: /^@expo-google-fonts\// }, a => ({ path: a.path, namespace: 'font' }));
        b.onLoad({ filter: /.*/, namespace: 'font' }, a => ({ loader: 'js', contents: a.path === 'expo-font' ? 'export const useFonts = () => [true, null];' : 'module.exports = new Proxy({}, { get: (_, k) => k === "__esModule" ? false : 1 });' }));
        b.onResolve({ filter: /^react-native-svg$/ }, () => ({ path: 'svg', namespace: 'virtual' }));
        b.onLoad({ filter: /.*/, namespace: 'virtual' }, a => ({
          resolveDir: ROOT, loader: 'js',
          contents: a.path === 'svg'
            ? `import { View } from ${JSON.stringify(path.join(ROOT, 'scripts/rn-strict.mjs'))}; const S = View; export default S; export const Svg = S, Path = S, Circle = S, Rect = S, Line = S, Polyline = S, Polygon = S, Ellipse = S, G = S, Defs = S, ClipPath = S, Mask = S, LinearGradient = S, Stop = S, Text = S, TSpan = S, Use = S;`
            : a.path === 'webview'
            ? `export { View as WebView } from ${JSON.stringify(path.join(ROOT, 'scripts/rn-strict.mjs'))};`
            : a.path === 'expo-image'
            ? `export { Image } from ${JSON.stringify(path.join(ROOT, 'scripts/rn-strict.mjs'))};`
            : `const m = new Map(); export default { getItemSync: k => m.get(k) ?? null, setItemSync: (k, v) => m.set(k, v), removeItemSync: k => m.delete(k), clearSync: () => m.clear(), getKeyByIndexSync: i => [...m.keys()][i] ?? null, getLengthSync: () => m.size };`,
        }));
      },
    }],
  });
  // No localStorage in Node either: a converted app must not need it.
  const render = createRequire(import.meta.url)(outFile).default;
  const html = render();
  return { html, warnings };
}

let failed = 0;
for (const dir of dirs) {
  try {
    const { html, warnings } = await check(dir);
    console.log(`✓ ${dir}: rendered ${html.length} chars of native tree${warnings.length ? `, ${warnings.length} warning(s)` : ''}`);
    warnings.forEach(w => console.log(`    ! ${w}`));
  } catch (e) {
    failed++;
    console.log(`✗ ${dir}: ${e.message.split("\n").slice(0,8).join(" | ")}`);
  }
}
process.exit(failed ? 1 : 0);
