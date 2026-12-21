// Next.js (App Router) → an Expo app plus the project's own Next.js server.
//
// A Next.js app runs in two places: React components on the client, and server code (async Server Components
// that query a database, server actions, API routes) on a Node server. A phone app can only take the first
// half. So the project is split:
//   • server/  — the original Next.js project, unchanged, plus a few generated files: one API route per page that
//                loads data on the server (the code that ran before the page's `return`), one route that runs
//                server actions, and CORS for the API. It is deployed like any Next.js app (e.g. Vercel).
//   • the app  — every page and component, converted to React Native. Async Server Components become client
//                components that fetch their data from those routes; server action modules become stubs that call
//                the server; the app/ folder becomes the app's screens and navigation.
import { parse } from '@babel/parser';
import _traverse from '@babel/traverse';
import _generate from '@babel/generator';
import * as t from '@babel/types';
import path from 'node:path';

const traverse = _traverse.default || _traverse;
const generate = _generate.default || _generate;
const P = path.posix;
const CODE_RE = /\.(jsx?|tsx?)$/;
const PARSE = { sourceType: 'module', plugins: ['jsx', 'typescript'] };
const SPECIAL = new Set(['page', 'layout', 'loading', 'error', 'not-found', 'template', 'route', 'default', 'global-error']);
// Packages that only run on a server: a module that imports them (directly or through other modules) stays there.
export const SERVER_PKG = /^(pg|pg-pool|postgres|@vercel\/postgres|@vercel\/kv|@vercel\/blob|@neondatabase\/serverless|@planetscale\/database|mysql2?(\/.*)?|mongodb|mongoose|@prisma\/client|prisma|drizzle-orm(\/.*)?|better-sqlite3|@libsql\/client|server-only|next\/headers|next\/cache|next\/server|fs|fs\/promises|path|os|child_process|crypto|node:.*|bcrypt(js)?|jsonwebtoken|jose|firebase-admin(\/.*)?|ioredis|redis|@upstash\/.*|nodemailer|resend|stripe|openai|@anthropic-ai\/sdk|@aws-sdk\/.*|next-auth(\/.*)?|@auth\/.*)$/;
const NOT_APP = /^(node_modules|\.next|out|build|dist|public|\.vercel|\.git)\//;

export function isNextProject(files, pkg) {
  const deps = { ...pkg.dependencies, ...pkg.devDependencies };
  return !!deps.next && [...files.keys()].some(k => /^(src\/)?app\/(.*\/)?page\.[jt]sx?$/.test(k));
}

const isText = v => typeof v === 'string';
const stripExt = p => p.replace(CODE_RE, '');
const rel = (fromFile, toFile) => { let r = P.relative(P.dirname(fromFile), stripExt(toFile)); if (!r.startsWith('.')) r = './' + r; return r; };
const directiveOf = ast => ast.program.directives.map(d => d.value.value).find(v => v === 'use client' || v === 'use server') || null;
const safeId = s => stripExt(s).replace(/[^A-Za-z0-9]+/g, '-').replace(/^-|-$/g, '').toLowerCase();

function readTsconfigPaths(files) {
  for (const name of ['tsconfig.json', 'jsconfig.json']) {
    const src = files.get(name);
    if (!isText(src)) continue;
    try {
      const json = JSON.parse(src.replace(/("(?:\\.|[^"\\])*")|\/\*[\s\S]*?\*\/|\/\/[^\n]*/g, '$1').replace(/,(\s*[}\]])/g, '$1'));
      const base = json.compilerOptions?.baseUrl || '.';
      return Object.entries(json.compilerOptions?.paths || {}).map(([pattern, targets]) => ({ pattern, targets: targets.map(x => P.normalize(P.join(base, x))) }));
    } catch {}
  }
  return [{ pattern: '@/*', targets: ['./*'] }];
}

// Vite / CRA projects: '@/x' and other aliases (tsconfig paths and baseUrl, vite.config resolve.alias) → relative
// paths. Metro only learns about aliases from extra configuration, so the app would not start without this.
export function rewriteProjectAliases(files) {
  const aliases = [];
  for (const name of ['tsconfig.json', 'tsconfig.app.json', 'jsconfig.json']) if (files.has(name)) {
    const one = readTsconfigPaths(new Map([['tsconfig.json', files.get(name)]]));
    aliases.push(...one);
  }
  for (const [p, src] of files) {
    if (!/^vite(\.[\w-]+)?\.config\.[cm]?[jt]s$/.test(p) || !isText(src)) continue;
    // '@': path.resolve(__dirname, './src')  |  '@': fileURLToPath(new URL('./src', import.meta.url))  |  '@': '/src'
    for (const m of src.matchAll(/['"]?([@~#$][\w@/-]*|~)['"]?\s*:\s*(?:path\.)?(?:resolve|join|fileURLToPath)?\s*\(?\s*(?:new URL\()?\s*(?:(?:import\.meta\.dirname|__dirname)\s*,\s*)?['"](\.{0,2}\/?[\w./-]+)['"]/g)) {
      const target = P.normalize(m[2].replace(/^\//, ''));
      if (!target.startsWith('..')) aliases.push({ pattern: m[1].replace(/\/$/, '') + '/*', targets: [target + '/*'] });
    }
  }
  if (!aliases.some(a => a.pattern === '@/*' && a.targets[0] !== '*')) aliases.push({ pattern: '@/*', targets: ['src/*', '*'] });
  let baseUrl = null;
  for (const name of ['tsconfig.json', 'jsconfig.json']) { const m = isText(files.get(name)) && files.get(name).match(/"baseUrl"\s*:\s*"([^"]+)"/); if (m) baseUrl = P.normalize(m[1]); }
  const EXT = ['', '.tsx', '.ts', '.jsx', '.js', '/index.tsx', '/index.ts', '/index.jsx', '/index.js'];
  const find = base => { base = P.normalize(base).replace(/^\.\//, ''); return EXT.map(e => base + e).find(c => files.has(c)) || null; };
  const resolve = (from, s) => {
    for (const { pattern, targets } of aliases) {
      if (!(pattern.endsWith('/*') ? s.startsWith(pattern.slice(0, -1)) : s === pattern)) continue;
      const rest = pattern.endsWith('/*') ? s.slice(pattern.length - 1) : '';
      for (const target of targets) { const hit = find(target.replace('*', rest)); if (hit) return hit; }
    }
    return baseUrl && baseUrl !== '.' ? find(P.join(baseUrl, s)) : null;
  };
  return new Map([...files].map(([p, src]) => [p, CODE_RE.test(p) && isText(src) && !NOT_APP.test(p) ? rewriteAliases(src, p, resolve) : src]));
}

export function prepareNext(files, pkg, report) {
  const deps = { ...pkg.dependencies, ...pkg.devDependencies };
  const appDir = [...files.keys()].some(k => /^src\/app\/(.*\/)?page\.[jt]sx?$/.test(k)) ? 'src/app' : 'app';
  const aliases = readTsconfigPaths(files);
  const exists = p => files.has(p);
  const tryFile = base => {
    base = P.normalize(base).replace(/^\.\//, '');
    for (const c of [base, ...['.tsx', '.ts', '.jsx', '.js'].map(e => base + e), ...['.tsx', '.ts', '.jsx', '.js'].map(e => base + '/index' + e)]) if (exists(c) && CODE_RE.test(c)) return c;
    return null;
  };
  const resolve = (from, s) => {
    if (s.startsWith('.')) return tryFile(P.join(P.dirname(from), s));
    for (const { pattern, targets } of aliases) {
      if (pattern.endsWith('/*') ? s.startsWith(pattern.slice(0, -1)) : s === pattern) {
        const rest = pattern.endsWith('/*') ? s.slice(pattern.length - 1) : '';
        for (const target of targets) { const hit = tryFile(target.replace('*', rest)); if (hit) return hit; }
      }
    }
    return null;
  };

  // 1. Read every module of the project.
  const mods = new Map();
  for (const [file, src] of files) {
    if (!CODE_RE.test(file) || !isText(src) || NOT_APP.test(file) || /\.d\.ts$/.test(file)) continue;
    let ast;
    try { ast = parse(src, PARSE); } catch (e) { report.warnings.push(`${file}: parse failed (${e.message.split('\n')[0]})`); continue; }
    let hasJSX = false;
    const imports = [];
    traverse(ast, {
      JSXElement() { hasJSX = true; }, JSXFragment() { hasJSX = true; },
      'ImportDeclaration|ExportNamedDeclaration|ExportAllDeclaration'(p) {
        if (!p.node.source) return;
        const s = p.node.source.value;
        imports.push({ source: s, resolved: resolve(file, s), typeOnly: p.node.importKind === 'type' || p.node.exportKind === 'type' });
      },
    });
    const inApp = file.startsWith(appDir + '/');
    const base = P.basename(stripExt(file));
    mods.set(file, { file, src, ast, hasJSX, imports, directive: directiveOf(ast), special: inApp && SPECIAL.has(base) ? base : null });
  }

  // 2. What stays on the server: route handlers, middleware, config, and plain modules that reach server-only packages.
  const serverOnly = new Set();
  const isConfig = f => /^(src\/)?(middleware|proxy|instrumentation)\.[jt]s$/.test(f) || /(^|\/)(next|tailwind|postcss|eslint|vitest|jest|playwright|drizzle)\.config\.[cm]?[jt]s$/.test(f) || /^(src\/)?pages\/api\//.test(f);
  for (const m of mods.values()) if (m.special === 'route' || isConfig(m.file)) serverOnly.add(m.file);
  for (let changed = true; changed;) {
    changed = false;
    for (const m of mods.values()) {
      if (serverOnly.has(m.file) || m.directive || m.hasJSX || m.special) continue;
      if (m.imports.some(i => !i.typeOnly && (SERVER_PKG.test(i.source) || (i.resolved && serverOnly.has(i.resolved))))) { serverOnly.add(m.file); changed = true; }
    }
  }
  if ([...files.keys()].some(k => /^(src\/)?pages\/(?!api\/).+\.[jt]sx?$/.test(k))) report.warnings.push('pages/ (Pages Router) screens are not converted yet — only the App Router (app/) is');

  const mobile = new Map(); // path -> source for the regular converter
  const server = new Map(); // path inside server/ -> content
  const actions = []; // { id, file, names }
  const loaders = []; // { id, file, comps: [{ name, vars }] }
  const nextShimRel = f => rel(f, 'nextShim.js');

  // 3. Server action modules ('use server'): the app gets a stub per action that calls the server.
  for (const m of mods.values()) {
    if (m.directive !== 'use server' || serverOnly.has(m.file)) continue;
    const id = stripExt(m.file);
    const names = exportedNames(m.ast);
    actions.push({ id, file: m.file, names });
    mobile.set(m.file, `// Generated by reactive.to: the server actions of ${m.file} run on your Next.js server.\n// Each call goes to /api/rn/action (see server/${appDir}/api/rn/action/route.ts).\nimport { callAction } from '${nextShimRel(m.file)}';\n\n` +
      names.map(n => n === 'default'
        ? `export default (...args) => callAction(${JSON.stringify(id)}, 'default', args);`
        : `export const ${n} = (...args) => callAction(${JSON.stringify(id)}, ${JSON.stringify(n)}, args);`).join('\n') + '\n');
  }

  // 4. Components: async Server Components are split into a server loader and a client screen.
  const sensitive = [];
  for (const m of mods.values()) {
    if (serverOnly.has(m.file) || m.directive === 'use server') continue;
    if (m.special && m.special !== 'page' && m.special !== 'layout' && m.special !== 'template' && m.special !== 'not-found' && m.special !== 'loading' && m.special !== 'error' && m.special !== 'default') continue;
    let src = m.src;
    if (m.directive !== 'use client') {
      const id = safeId(m.file);
      const serverImport = b => {
        const decl = b.path.parentPath;
        if (!decl?.isImportDeclaration() || decl.node.importKind === 'type' || b.path.node.importKind === 'type') return false;
        const source = decl.node.source.value;
        const target = resolve(m.file, source);
        return SERVER_PKG.test(source) || (target && serverOnly.has(target));
      };
      const split = splitAsyncComponents(m, id, nextShimRel(m.file), serverImport);
      if (split) {
        src = split.client;
        const loaderPath = `rn/loaders/${id}.tsx`;
        server.set(loaderPath, rebaseImports(split.server, m.file, loaderPath));
        server.set(`${appDir}/api/rn/loader/${id}/route.ts`, loaderRoute(`${appDir}/api/rn/loader/${id}/route.ts`, loaderPath, m.file));
        loaders.push({ id, file: m.file, comps: split.comps });
        split.comps.forEach(c => { if (c.vars.length) sensitive.push(`${m.file} (${c.name}): ${c.vars.join(', ')}`); });
      }
      if (m.special) src = stripRouteConfig(src);
      if (/(['"])use server\1/.test(src)) report.warnings.push(`${m.file}: inline 'use server' function — move it into an actions file ('use server' at the top) so the app can call it`);
    }
    mobile.set(m.file, rewriteAliases(src, m.file, resolve));
  }
  // Plain modules shared by both sides (utils, types, constants…).
  for (const m of mods.values()) if (!mobile.has(m.file) && !serverOnly.has(m.file)) mobile.set(m.file, rewriteAliases(m.src, m.file, resolve));

  // A module the app still imports but that only works on the server (e.g. it reads the database).
  for (const [file, src] of mobile) {
    const m = mods.get(file);
    if (!m) continue;
    let ast;
    try { ast = parse(src, PARSE); } catch { continue; }
    for (const n of ast.program.body) {
      if (!t.isImportDeclaration(n) || n.importKind === 'type' || n.specifiers.length && n.specifiers.every(s => s.importKind === 'type')) continue;
      const target = n.source.value.startsWith('.') ? tryFile(P.join(P.dirname(file), n.source.value)) : null;
      if (target && serverOnly.has(target)) report.warnings.push(`${file}: imports ${target}, which runs only on the server (database, secrets…) — fetch this data from an API route instead`);
    }
  }

  // 5. Screens and navigation from the app/ folder.
  const app = routeTable(mods, appDir, report);

  // 6. The server: the original project plus the generated routes.
  for (const [p, content] of files) {
    if (NOT_APP.test(p) && !p.startsWith('public/')) continue;
    server.has(p) || server.set(p, content);
  }
  try {
    const sp = JSON.parse(files.get('package.json'));
    sp.name = (sp.name || 'app') + '-server';
    server.set('package.json', JSON.stringify(sp, null, 2) + '\n');
  } catch {}
  server.set('rn/runtime.ts', SERVER_RUNTIME);
  if (actions.length) server.set(`${appDir}/api/rn/action/route.ts`, actionRoute(`${appDir}/api/rn/action/route.ts`, actions));
  const nextMajor = Number(String(deps.next || '').match(/(\d+)/)?.[1] || 0);
  const srcPrefix = appDir.startsWith('src/') ? 'src/' : '';
  const hasMiddleware = [...files.keys()].some(k => new RegExp(`^${srcPrefix}(middleware|proxy)\\.[jt]s$`).test(k));
  if (!hasMiddleware) server.set(`${srcPrefix}${nextMajor >= 16 ? 'proxy' : 'middleware'}.ts`, corsProxy(nextMajor >= 16 ? 'proxy' : 'middleware'));

  const apiRoutes = [...mods.values()].filter(m => m.special === 'route').map(m => '/' + P.dirname(m.file).slice(appDir.length + 1).replace(/\\/g, '/'));
  return {
    mobile, server, appSource: app.source, appDir,
    summary: { loaders: loaders.length, screens: app.screens, actions: actions.reduce((n, a) => n + a.names.length, 0), apiRoutes, serverOnly: [...serverOnly].filter(f => !isConfig(f) && mods.get(f)?.special !== 'route'), hasMiddleware, sensitive, nextMajor },
  };
}

function exportedNames(ast) {
  const names = [];
  for (const n of ast.program.body) {
    if (t.isExportDefaultDeclaration(n)) names.push('default');
    else if (t.isExportNamedDeclaration(n) && n.exportKind !== 'type') {
      const d = n.declaration;
      if (t.isFunctionDeclaration(d)) names.push(d.id.name);
      else if (t.isVariableDeclaration(d)) d.declarations.forEach(x => t.isIdentifier(x.id) && names.push(x.id.name));
      for (const s of n.specifiers || []) if (s.exportKind !== 'type') names.push(t.isIdentifier(s.exported) ? s.exported.name : s.exported.value);
    }
  }
  return [...new Set(names)];
}

// '@/lib/x' → '../lib/x': aliases from tsconfig become relative paths, so every bundler resolves them.
function rewriteAliases(src, file, resolve) {
  if (!/from\s*['"][^.'"]|import\s*\(?\s*['"][^.'"]/.test(src)) return src;
  let ast;
  try { ast = parse(src, PARSE); } catch { return src; }
  let changed = false;
  const fix = node => {
    const s = node?.value;
    if (!s || s.startsWith('.')) return;
    const hit = resolve(file, s);
    if (hit) { node.value = rel(file, hit); changed = true; }
  };
  traverse(ast, {
    'ImportDeclaration|ExportNamedDeclaration|ExportAllDeclaration'(p) { fix(p.node.source); },
    CallExpression(p) { if (t.isImport(p.node.callee) && t.isStringLiteral(p.node.arguments[0])) fix(p.node.arguments[0]); },
  });
  return changed ? generate(ast, { jsescOption: { minimal: true } }).code + '\n' : src;
}

// Relative imports of a module that moves to another folder of the server project.
function rebaseImports(src, fromFile, toFile) {
  const ast = parse(src, PARSE);
  traverse(ast, {
    'ImportDeclaration|ExportNamedDeclaration|ExportAllDeclaration'(p) {
      const s = p.node.source?.value;
      if (s && s.startsWith('.')) { let r = P.relative(P.dirname(toFile), P.join(P.dirname(fromFile), s)); if (!r.startsWith('.')) r = './' + r; p.node.source = t.stringLiteral(r); }
    },
  });
  return '// @ts-nocheck\n/* eslint-disable */\n' + `// Generated by reactive.to from ${fromFile}: the data loading of its async Server Components, run by\n// app/api/rn/loader/… for the mobile app. Changes to ${fromFile} are not picked up: convert again.\n` + generate(ast, { jsescOption: { minimal: true } }).code + '\n';
}

const containsJSX = node => { let found = false; traverse(t.file(t.program([t.expressionStatement(t.isExpression(node) ? node : t.nullLiteral())])), { noScope: true, JSXElement(p) { found = true; p.stop(); }, JSXFragment(p) { found = true; p.stop(); } }); return found; };

// Top-level async components (default export or a capitalised name) whose body ends in `return <jsx>`.
function asyncComponents(ast) {
  const out = [];
  traverse(ast, {
    Function(p) {
      const fn = p.node;
      if (!fn.async || !t.isBlockStatement(fn.body)) return;
      let name = null, top = false, isDefault = false;
      if (p.isFunctionDeclaration()) {
        const parent = p.parentPath;
        top = parent.isProgram() || parent.isExportNamedDeclaration() || parent.isExportDefaultDeclaration();
        isDefault = parent.isExportDefaultDeclaration();
        name = fn.id?.name || (isDefault ? 'default' : null);
      } else if (p.parentPath.isVariableDeclarator() && t.isIdentifier(p.parentPath.node.id)) {
        const decl = p.parentPath.parentPath;
        top = decl.parentPath.isProgram() || decl.parentPath.isExportNamedDeclaration();
        name = p.parentPath.node.id.name;
      } else if (p.parentPath.isExportDefaultDeclaration()) {
        top = true; isDefault = true; name = 'default';
      }
      if (!top || !name || !(isDefault || /^[A-Z]/.test(name))) return;
      const last = fn.body.body.findLastIndex(s => t.isReturnStatement(s));
      if (last < 0 || !fn.body.body[last].argument || !containsJSX(fn.body.body[last].argument)) return;
      out.push({ path: p, name, isDefault });
      p.skip();
    },
  });
  return out;
}

// Identifiers referenced inside `nodePaths` whose binding is declared inside the function `fnPath` (not its params).
function localRefs(fnPath, nodePaths, exclude = new Set(), roots = null, serverImport = () => false) {
  const names = new Set();
  const params = new Set(fnPath.get('params').flatMap(q => Object.keys(q.getBindingIdentifiers())));
  for (const np of nodePaths) {
    const visit = q => {
      if (!q.isReferencedIdentifier() && !q.isJSXIdentifier()) return;
      const name = q.node.name;
      if (exclude.has(name) || params.has(name)) return;
      const b = q.scope.getBinding(name);
      if (!b) return;
      // Values imported from server-only modules (constants next to the database code) come from the server too.
      if (b.kind === 'module') { if (serverImport(b)) names.add(name); return; }
      if (b.kind === 'param' && b.scope === fnPath.scope) return;
      if (roots ? !roots.some(r => b.path === r || b.path.findParent(x => x === r)) : !b.path.findParent(x => x === fnPath)) return;
      names.add(name);
    };
    if (np.isIdentifier()) visit(np);
    np.traverse({ Identifier: visit, JSXIdentifier: q => { if (q.parentPath.isJSXOpeningElement() || q.parentPath.isJSXClosingElement()) { if (/^[a-z]/.test(q.node.name)) return; visit(q); } } });
  }
  return [...names];
}

function splitAsyncComponents(m, id, shimPath, serverImport) {
  const clientAst = parse(m.src, PARSE);
  const serverAst = parse(m.src, PARSE);
  const clientComps = asyncComponents(clientAst);
  if (!clientComps.length) return null;
  const serverComps = asyncComponents(serverAst);
  const comps = [];

  clientComps.forEach((c, i) => {
    const s = serverComps[i];
    const fnPath = c.path, fn = fnPath.node;
    const body = fn.body.body;
    const last = body.findLastIndex(x => t.isReturnStatement(x));
    const bodyPaths = fnPath.get('body.body');
    const pre = bodyPaths.slice(0, last);
    const post = bodyPaths.slice(last);
    // Helper functions declared in the component stay on the phone too (they cannot be sent as data).
    const isFnDecl = q => q.isFunctionDeclaration() || (q.isVariableDeclaration() && q.node.declarations.every(d => t.isArrowFunctionExpression(d.init) || t.isFunctionExpression(d.init)));
    const clientFns = pre.filter(isFnDecl);
    const fnNames = new Set(clientFns.flatMap(q => Object.keys(q.getBindingIdentifiers())));
    const roots = pre.filter(q => !clientFns.includes(q)); // where the server-computed values are declared
    // Early returns (`if (!x) return <Empty />`) become numbered branches the server picks.
    const branches = [];
    pre.forEach(q => q.traverse({
      Function(x) { x.skip(); },
      ReturnStatement(r) { branches.push({ path: r, vars: r.node.argument ? localRefs(fnPath, [r.get('argument')], fnNames, roots, serverImport) : [] }); },
    }));
    const vars = localRefs(fnPath, [...post, ...clientFns], fnNames, roots, serverImport);
    comps.push({ name: c.name, vars });

    // Server: the same statements, returning the values the JSX needs.
    const sfn = s.path.node;
    const sBody = sfn.body.body;
    const sPre = s.path.get('body.body').slice(0, last);
    let bi = 0;
    sPre.forEach(q => q.traverse({
      Function(x) { x.skip(); },
      ReturnStatement(r) { const b = branches[bi++]; r.replaceWith(t.returnStatement(t.objectExpression([t.objectProperty(t.identifier('$branch'), t.numericLiteral(bi - 1)), ...b.vars.map(v => t.objectProperty(t.identifier(v), t.identifier(v), false, true))]))); r.skip(); },
    }));
    const sParam = sfn.params[0];
    const serverFn = t.functionDeclaration(t.identifier('__rn_' + c.name), [t.identifier('__props')], t.blockStatement([
      ...(sParam ? [t.variableDeclaration('const', [t.variableDeclarator(stripTypes(t.cloneNode(sParam.type === 'AssignmentPattern' ? sParam.left : sParam, true)), t.identifier('__props'))])] : []),
      ...sBody.slice(0, last),
      t.returnStatement(t.objectExpression(vars.map(v => t.objectProperty(t.identifier(v), t.identifier(v), false, true)))),
    ]), false, true);
    const sTop = s.path.isFunctionDeclaration() ? s.path : s.path.parentPath.isVariableDeclarator() ? s.path.parentPath.parentPath : s.path;
    const sExportWrap = sTop.parentPath.isExportNamedDeclaration() || sTop.parentPath.isExportDefaultDeclaration() ? sTop.parentPath : null;
    (sExportWrap || sTop).replaceWith(t.exportNamedDeclaration(serverFn, []));

    // Client: a regular component that asks the server for those values.
    const param = fn.params[0];
    const propsId = t.isIdentifier(param) ? param.name : '__props';
    const head = [];
    if (param && !t.isIdentifier(param)) head.push(t.variableDeclaration('const', [t.variableDeclarator(stripTypes(t.cloneNode(param.type === 'AssignmentPattern' ? param.left : param, true)), t.identifier('__props'))]));
    const loaderCall = t.variableDeclaration('const', [t.variableDeclarator(t.identifier('__loader'), t.callExpression(t.identifier('__useLoader'), [t.stringLiteral(id), t.stringLiteral(c.name), param ? t.identifier(propsId) : t.objectExpression([])]))]);
    const gate = t.ifStatement(t.binaryExpression('!==', t.memberExpression(t.identifier('__loader'), t.identifier('status')), t.stringLiteral('ready')),
      t.returnStatement(t.jsxElement(t.jsxOpeningElement(t.jsxIdentifier('__LoaderFallback'), [t.jsxAttribute(t.jsxIdentifier('state'), t.jsxExpressionContainer(t.identifier('__loader')))], true), null, [], true)));
    const data = t.variableDeclaration('const', [t.variableDeclarator(t.identifier('__d'), t.memberExpression(t.identifier('__loader'), t.identifier('data')))]);
    const pick = names => names.length ? [t.variableDeclaration('const', [t.variableDeclarator(t.objectPattern(names.map(v => t.objectProperty(t.identifier(v), t.identifier(v), false, true))), t.identifier('__d'))])] : [];
    const branchIfs = branches.map((b, k) => t.ifStatement(t.binaryExpression('===', t.memberExpression(t.identifier('__d'), t.identifier('$branch')), t.numericLiteral(k)),
      t.blockStatement([...pick(b.vars), ...clientFns.map(q => t.cloneNode(q.node, true)), t.returnStatement(b.path.node.argument ? t.cloneNode(b.path.node.argument, true) : null)])));
    fn.async = false;
    if (param && !t.isIdentifier(param)) fn.params = [t.identifier('__props')];
    fn.body = t.blockStatement([...head, loaderCall, gate, data, ...branchIfs, ...pick(vars), ...clientFns.map(q => q.node), ...post.map(q => q.node)]);
  });

  // Imports only the server part used (the database, server-only helpers) leave the app; CSS leaves the server.
  pruneImports(clientAst, false);
  clientAst.program.body.unshift(t.importDeclaration([
    t.importSpecifier(t.identifier('__useLoader'), t.identifier('useLoader')),
    t.importSpecifier(t.identifier('__LoaderFallback'), t.identifier('LoaderFallback')),
  ], t.stringLiteral(shimPath)));
  pruneImports(serverAst, true);
  return { client: generate(clientAst, { jsescOption: { minimal: true } }).code + '\n', server: generate(serverAst, { jsescOption: { minimal: true } }).code + '\n', comps };
}

// Route segment config and metadata (generateMetadata, revalidate, dynamic…) only mean something to the server.
const ROUTE_CONFIG = new Set(['metadata', 'generateMetadata', 'viewport', 'generateViewport', 'generateStaticParams', 'generateImageMetadata', 'generateSitemaps', 'revalidate', 'dynamic', 'dynamicParams', 'fetchCache', 'runtime', 'preferredRegion', 'maxDuration', 'experimental_ppr']);
function stripRouteConfig(src) {
  const ast = parse(src, PARSE);
  const before = ast.program.body.length;
  ast.program.body = ast.program.body.filter(n => {
    if (!t.isExportNamedDeclaration(n) || !n.declaration) return true;
    const d = n.declaration;
    if (t.isFunctionDeclaration(d)) return !ROUTE_CONFIG.has(d.id?.name);
    if (t.isVariableDeclaration(d)) { d.declarations = d.declarations.filter(x => !(t.isIdentifier(x.id) && ROUTE_CONFIG.has(x.id.name))); return d.declarations.length > 0; }
    return true;
  });
  if (ast.program.body.length === before && !ast.program.body.some(n => t.isExportNamedDeclaration(n) && t.isVariableDeclaration(n.declaration) && !n.declaration.declarations.length)) return src;
  pruneImports(ast, false);
  return generate(ast, { jsescOption: { minimal: true } }).code + '\n';
}

function stripTypes(node) {
  traverse(t.file(t.program([t.expressionStatement(t.arrowFunctionExpression([node], t.nullLiteral()))])), {
    noScope: true,
    enter(p) { if (p.node.typeAnnotation) p.node.typeAnnotation = null; },
  });
  return node;
}

function pruneImports(ast, server) {
  // Regenerate to get fresh scope information after the rewrite.
  const fresh = parse(generate(ast).code, PARSE);
  const used = new Set();
  traverse(fresh, {
    Program(p) {
      for (const [name, b] of Object.entries(p.scope.bindings)) {
        if (b.kind !== 'module') continue;
        // References from type positions only do not keep an import alive at runtime.
        if (b.referencePaths.some(r => !r.findParent(x => x.isTSType() || x.isTSTypeAnnotation() || x.isTSInterfaceDeclaration() || x.isTSTypeAliasDeclaration()))) used.add(name);
      }
    },
  });
  ast.program.body = ast.program.body.filter(n => {
    if (!t.isImportDeclaration(n)) return true;
    if (/\.(css|scss|sass|less)$/.test(n.source.value)) return !server && true;
    if (!n.specifiers.length) return !(server && false);
    if (n.importKind === 'type') return !server;
    n.specifiers = n.specifiers.filter(s => used.has(s.local.name) || (!server && s.importKind === 'type'));
    return n.specifiers.length > 0;
  });
}

// app/ folder → nested routes: folders are path segments, layouts wrap their subtree, [id] is a parameter,
// [...slug] a catch-all, (group) adds no segment. loading / error / not-found apply to their subtree.
function routeTable(mods, appDir, report) {
  const dirs = new Map(); // dir (relative to appDir, '' = root) -> { page, layout, loading, error, notFound }
  for (const m of mods.values()) {
    if (!m.special || !m.file.startsWith(appDir + '/')) continue;
    const dir = P.dirname(m.file.slice(appDir.length + 1)).replace(/^\.$/, '');
    const kind = { page: 'page', layout: 'layout', template: 'layout', loading: 'loading', error: 'error', 'not-found': 'notFound' }[m.special];
    if (!kind) continue;
    if (dir.split('/').some(s => s.startsWith('_'))) continue;
    if (dir.split('/').some(s => s.startsWith('@') || /^\(\.+\)/.test(s))) { report.warnings.push(`${m.file}: parallel / intercepting routes are not converted`); continue; }
    const d = dirs.get(dir) || {};
    if (!d[kind] || m.special !== 'template') d[kind] = m.file;
    dirs.set(dir, d);
  }
  const imports = [];
  const ident = file => { const name = 'R' + imports.length; imports.push(`import ${name} from '${rel('NextApp.jsx', file)}';`); return name; };
  const hasPage = dir => [...dirs.entries()].some(([k, v]) => v.page && (k === dir || dir === '' || k.startsWith(dir + '/')));
  const children = dir => [...new Set([...dirs.keys()].filter(k => k !== dir && (dir === '' ? true : k.startsWith(dir + '/'))).map(k => (dir ? k.slice(dir.length + 1) : k).split('/')[0]))].map(n => (dir ? dir + '/' : '') + n);
  let screens = 0;
  const pad = n => '  '.repeat(n);
  const seg = (dir, depth) => {
    if (!hasPage(dir)) return '';
    const d = dirs.get(dir) || {};
    const name = dir.split('/').pop() || '';
    let pathAttr = '', catchAll = null;
    if (dir === '') pathAttr = ' path="/"';
    else if (/^\(.*\)$/.test(name)) pathAttr = '';
    else if (/^\[\[?\.\.\.(.+?)\]\]?$/.test(name)) { catchAll = name.match(/^\[\[?\.\.\.(.+?)\]\]?$/)[1]; pathAttr = ' path="*"'; }
    else if (/^\[(.+)\]$/.test(name)) pathAttr = ` path=":${name.slice(1, -1)}"`;
    else pathAttr = ` path=${JSON.stringify(name)}`;
    const props = ['layout', 'loading', 'error', 'notFound'].filter(k => d[k]).map(k => ` ${k}={${ident(d[k])}}`).join('');
    const lines = [`${pad(depth)}<Route${pathAttr} element={<NextSegment${props} />}>`];
    if (d.page) { screens++; lines.push(`${pad(depth + 1)}<Route index element={<NextPage page={${ident(d.page)}}${catchAll ? ` catchAll=${JSON.stringify(catchAll)}` : ''} />} />`); }
    for (const c of children(dir).sort((a, b) => routeRank(a) - routeRank(b))) { const s = seg(c, depth + 1); if (s) lines.push(s); }
    if (dir === '') lines.push(`${pad(depth + 1)}<Route path="*" element={<NextNotFound />} />`);
    lines.push(`${pad(depth)}</Route>`);
    return lines.join('\n');
  };
  const tree = seg('', 4);
  const source = `// Generated by reactive.to: the screens of the Next.js app/ folder and how they nest.
// Each folder is a route segment; layouts wrap the screens below them; loading / error / not-found
// apply to their subtree. Navigation (Link, useRouter, the Android back button) works as on the web.
import { MemoryRouter, Routes, Route } from './router';
import { NextSegment, NextPage, NextNotFound } from './nextShim';
${imports.join('\n')}

export default function NextApp() {
  return (
    <MemoryRouter>
      <Routes>
${tree}
      </Routes>
    </MemoryRouter>
  );
}
`;
  return { source, screens };
}
// Static segments are tried before [params] and catch-alls, as Next.js does.
const routeRank = dir => { const n = dir.split('/').pop(); return /^\[\[?\.\.\./.test(n) ? 3 : /^\[/.test(n) ? 2 : /^\(/.test(n) ? 1 : 0; };

function loaderRoute(routeFile, loaderPath, origFile) {
  return `// @ts-nocheck
/* eslint-disable */
// Generated by reactive.to: the mobile app loads the data of ${origFile} from here.
// It runs the same server code the page runs before rendering, and returns the values the screen shows.
import * as loaders from '${rel(routeFile, loaderPath)}';
import { options, pageProps, respond } from '${rel(routeFile, 'rn/runtime.ts')}';

export const dynamic = 'force-dynamic';

export function POST(req: Request) {
  return respond(req, ({ fn, props }) => {
    const load = loaders['__rn_' + fn];
    if (typeof load !== 'function') throw new Error('Unknown loader ' + fn);
    return load(pageProps(props));
  });
}

export const OPTIONS = options;
`;
}

function actionRoute(routeFile, actions) {
  return `// @ts-nocheck
/* eslint-disable */
// Generated by reactive.to: the mobile app calls your server actions through this route. It exposes exactly the
// functions Next.js already exposes as server actions (${actions.map(a => a.file).join(', ')}).
${actions.map((a, i) => `import * as m${i} from '${rel(routeFile, a.file)}';`).join('\n')}
import { options, respond } from '${rel(routeFile, 'rn/runtime.ts')}';

const MODULES = { ${actions.map((a, i) => `${JSON.stringify(a.id)}: m${i}`).join(', ')} };

export const dynamic = 'force-dynamic';

export function POST(req: Request) {
  return respond(req, ({ module, name, args }) => {
    const fn = MODULES[module]?.[name];
    if (typeof fn !== 'function') throw new Error('Unknown action ' + module + '#' + name);
    return fn(...(args || []));
  });
}

export const OPTIONS = options;
`;
}

const corsProxy = kind => `// Generated by reactive.to: lets the mobile app's web preview call this server's API from the browser.
// Phones do not need CORS; you can narrow the allowed origin to your own domains.
import { NextResponse, type NextRequest } from 'next/server';

const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, POST, PUT, PATCH, DELETE, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, Authorization',
};

export function ${kind}(req: NextRequest) {
  if (req.method === 'OPTIONS') return new NextResponse(null, { status: 204, headers: CORS });
  const res = NextResponse.next();
  for (const [k, v] of Object.entries(CORS)) res.headers.set(k, v);
  return res;
}

export const config = { matcher: '/api/:path*' };
`;

const SERVER_RUNTIME = `// @ts-nocheck
/* eslint-disable */
// Generated by reactive.to: shared code of the routes the mobile app calls (app/api/rn/…).
// Values travel as JSON; dates, big integers and form data keep their type both ways.
import { NextResponse } from 'next/server';

export const CORS = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Methods': 'POST, OPTIONS', 'Access-Control-Allow-Headers': 'Content-Type, Authorization' };

export function encode(value) {
  return JSON.stringify(value, function (key, x) {
    const raw = this[key];
    if (raw instanceof Date) return { $date: raw.toISOString() };
    if (typeof raw === 'bigint') return { $bigint: raw.toString() };
    if (raw instanceof Map) return Object.fromEntries(raw);
    if (raw instanceof Set) return [...raw];
    return x;
  });
}

export function decode(text) {
  return JSON.parse(text || 'null', (key, x) => {
    if (x && typeof x === 'object' && !Array.isArray(x)) {
      if ('$date' in x && Object.keys(x).length === 1) return new Date(x.$date);
      if ('$bigint' in x && Object.keys(x).length === 1) return BigInt(x.$bigint);
      if ('$formData' in x) { const fd = new FormData(); for (const [k, v] of x.$formData) fd.append(k, v); return fd; }
    }
    return x;
  });
}

// Next.js 15+ passes params / searchParams as promises; older code reads them directly. These work both ways.
const both = obj => Object.assign(Promise.resolve(obj), obj);
export const pageProps = (props = {}) => ({
  ...props,
  ...(props.params ? { params: both(props.params) } : {}),
  ...(props.searchParams ? { searchParams: both(props.searchParams) } : {}),
});

const reply = (body, status = 200) => new NextResponse(encode(body), { status, headers: { 'Content-Type': 'application/json', ...CORS } });

export async function respond(req, handler) {
  try {
    return reply({ data: await handler(decode(await req.text())) });
  } catch (e) {
    const digest = String(e?.digest ?? '');
    if (digest.startsWith('NEXT_REDIRECT')) return reply({ $redirect: digest.split(';')[2] });
    if (digest === 'NEXT_NOT_FOUND' || digest.startsWith('NEXT_HTTP_ERROR_FALLBACK;404')) return reply({ $notFound: true });
    console.error(e);
    return reply({ error: process.env.NODE_ENV === 'production' ? 'Server error' : String(e?.message ?? e) }, 500);
  }
}

export const options = () => new NextResponse(null, { status: 204, headers: CORS });
`;
