// Phone preview: publishes a converted project to Expo Snack so Expo Go can open it from a QR code.
// Snack links are public and Snack offers a "download zip", so we never upload the readable source: the app is
// bundled and minified with esbuild into one App.js (user code is only parsed, never run here). Images go up as
// Snack assets. The clean source is only in result.zip, for the project's owner.
import fs from 'node:fs';
import path from 'node:path';
import * as esbuild from 'esbuild';
import { createRequire } from 'node:module';
import { Snack, getSupportedSDKVersions } from 'snack-sdk';
import { publicEnv } from './pipeline.mjs';
import { confine, assertInside, NO_TSCONFIG } from './confine.mjs';

const ASSET_RE = /\.(png|jpe?g|gif|webp|svg|ttf|otf)$/i;
const MIME = { svg: 'image/svg+xml', png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg', gif: 'image/gif', webp: 'image/webp', ttf: 'font/ttf', otf: 'font/otf' };
// Native modules Snack provides; expo-sqlite's kv-store subpath does not resolve there, so web storage is swapped
// for an in-memory version in the phone preview.
const MEMORY_STORAGE = `const make = () => { const m = new Map(); return {
  getItem: k => (m.has(String(k)) ? m.get(String(k)) : null), setItem: (k, v) => { m.set(String(k), String(v)); },
  removeItem: k => { m.delete(String(k)); }, clear: () => { m.clear(); }, key: i => [...m.keys()][i] ?? null, get length() { return m.size; } }; };
export const localStorage = make();
export const sessionStorage = make();
`;

// Bundles a converted project into one App.js. Returns the code, its images and the packages Snack has to add.
export async function bundleForSnack(projDir, entry) {
  const pkg = JSON.parse(fs.readFileSync(path.join(projDir, 'package.json'), 'utf8'));
  // Pure-JS packages we have installed are bundled into App.js (Snack's own resolver struggles with subpath
  // imports and with react-native-svg on the newest SDK). Native modules stay external: they ship inside Expo Go.
  const NATIVE = /^(react|react-native|expo|expo-.*|@expo\/.*|react-native-safe-area-context|react-native-screens|react-native-gesture-handler|react-native-reanimated|@react-native-async-storage\/.*|@react-native-community\/.*)$/;
  const req = createRequire(path.join(process.cwd(), 'package.json'));
  const local = d => { try { req.resolve(d + '/package.json'); return true; } catch { try { req.resolve(d); return true; } catch { return false; } } };
  const deps = Object.keys(pkg.dependencies || {}).filter(d => NATIVE.test(d) || !local(d));
  const external = ['react', 'react/*', 'react-native', 'react-native/*', 'expo', 'expo-*', '@expo/*', 'react-native-safe-area-context', ...deps, ...deps.map(d => d + '/*')];

  const assets = new Map(); // project-relative path -> Snack asset key
  const result = await esbuild.build({
    entryPoints: [path.join(projDir, fs.existsSync(path.join(projDir, 'Root.js')) ? 'Root.js' : entry)],
    bundle: true, minify: true, write: false, format: 'esm', platform: 'neutral', target: 'es2020',
    nodePaths: [path.join(process.cwd(), 'node_modules')], resolveExtensions: ['.tsx', '.ts', '.jsx', '.js', '.json'],
    jsx: 'automatic', loader: { '.js': 'jsx' }, mainFields: ['react-native', 'module', 'main'],
    external, logLevel: 'silent', tsconfigRaw: NO_TSCONFIG,
    define: { 'process.env': JSON.stringify(publicEnv(projDir)) },
    plugins: [confine(projDir, path.join(process.cwd(), 'node_modules')), {
      name: 'snack',
      setup(b) {
        b.onResolve({ filter: /webStorage(\.js)?$/ }, () => ({ path: 'webStorage', namespace: 'mem' }));
        b.onLoad({ filter: /.*/, namespace: 'mem' }, () => ({ contents: MEMORY_STORAGE, loader: 'js' }));
        b.onResolve({ filter: ASSET_RE }, a => {
          const abs = path.resolve(a.resolveDir, a.path);
          try { assertInside([projDir], abs); } catch (e) { return { errors: [{ text: e.message }] }; }
          const rel = path.relative(projDir, abs).split(path.sep).join('/');
          assets.set(rel, rel);
          return { path: `./${rel}`, external: true };
        });
      },
    }],
  });
  return { code: result.outputFiles[0].text, assets: [...assets.keys()], deps };
}

export async function publishSnack(jobDirPath, { name, entry }) {
  const cache = path.join(jobDirPath, 'snack.json');
  try { return JSON.parse(fs.readFileSync(cache, 'utf8')); } catch {}
  const projDir = path.join(jobDirPath, 'output');
  const { code, assets, deps } = await bundleForSnack(projDir, entry);
  const files = { 'App.js': { type: 'CODE', contents: code } };
  for (const rel of assets) {
    const ext = rel.split('.').pop().toLowerCase();
    files[rel] = { type: 'ASSET', contents: new Blob([fs.readFileSync(path.join(projDir, rel))], { type: MIME[ext] || 'application/octet-stream' }) };
  }
  const dependencies = {};
  for (const dep of deps) if (!['react', 'react-native', 'expo', 'expo-sqlite'].includes(dep)) dependencies[dep] = { version: '*' };

  const sdkVersion = getSupportedSDKVersions().slice(-1)[0]; // Expo Go from the stores runs the newest SDK
  const snack = new Snack({ name: (name || 'Reactive app').slice(0, 60), description: 'Phone preview from reactive.to', sdkVersion, files, dependencies });
  const saved = await snack.saveAsync({ ignoreUser: true });
  const out = { id: saved.id, url: saved.url, sdkVersion, createdAt: Date.now() };
  fs.writeFileSync(cache, JSON.stringify(out));
  return out;
}

export const clearSnack = jobDirPath => fs.rmSync(path.join(jobDirPath, 'snack.json'), { force: true });
